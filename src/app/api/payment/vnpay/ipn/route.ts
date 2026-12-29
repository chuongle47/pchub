import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { verifyVnpayParams } from '@/lib/vnpay';
import { getRuntimeApiKeys } from '@/lib/runtime-settings';

export const dynamic = 'force-dynamic';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const runtimeKeys = await getRuntimeApiKeys();
    const { isValid, params } = verifyVnpayParams(searchParams, { hashSecret: runtimeKeys.vnp_hash_secret });

    if (!isValid) {
      return NextResponse.json({ RspCode: '97', Message: 'Checksum failed' });
    }

    const orderRef = params.vnp_TxnRef || '';
    const vnpAmount = Number(params.vnp_Amount || 0);
    const responseCode = params.vnp_ResponseCode || '99';
    const transactionNo = params.vnp_TransactionNo || '';
    const bankCode = params.vnp_BankCode || '';

    const admin = createAdminClient();
    const { data: order } = await admin
      .from('orders')
      .select('id, code, total, status, payment_status')
      .or(UUID_REGEX.test(orderRef) ? `id.eq.${orderRef},code.eq.${orderRef}` : `code.eq.${orderRef}`)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ RspCode: '01', Message: 'Order not found' });
    }

    if (Math.round(Number(order.total || 0) * 100) !== vnpAmount) {
      return NextResponse.json({ RspCode: '04', Message: 'Amount invalid' });
    }

    if (order.payment_status === 'paid') {
      return NextResponse.json({ RspCode: '02', Message: 'Order already confirmed' });
    }

    if (responseCode === '00') {
      await admin
        .from('orders')
        .update({
          payment_method: 'vnpay',
          payment_status: 'paid',
          status: order.status === 'pending' ? 'confirmed' : order.status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id);

      await admin.from('order_status_history').insert({
        order_id: order.id,
        status: order.status === 'pending' ? 'confirmed' : order.status,
        note: `VNPAY IPN xác nhận thanh toán thành công (Mã GD: ${transactionNo}, Ngân hàng: ${bankCode})`,
      });
    } else {
      await admin
        .from('orders')
        .update({
          payment_method: 'vnpay',
          payment_status: 'failed',
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id);
    }

    return NextResponse.json({ RspCode: '00', Message: 'Confirm Success' });
  } catch (err) {
    console.error('VNPAY IPN error:', err);
    return NextResponse.json({ RspCode: '99', Message: 'Unknown error' });
  }
}
