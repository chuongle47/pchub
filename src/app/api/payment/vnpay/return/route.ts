import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getVnpayResponseMessage, verifyVnpayParams } from '@/lib/vnpay';
import { getRuntimeApiKeys } from '@/lib/runtime-settings';

export const dynamic = 'force-dynamic';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const runtimeKeys = await getRuntimeApiKeys();
  const { isValid, params } = verifyVnpayParams(searchParams, { hashSecret: runtimeKeys.vnp_hash_secret });

  const orderRef = params.vnp_TxnRef || '';
  const responseCode = params.vnp_ResponseCode || '99';
  const transactionNo = params.vnp_TransactionNo || '';
  const bankCode = params.vnp_BankCode || '';

  const isSuccess = isValid && responseCode === '00';

  if (orderRef) {
    try {
      const admin = createAdminClient();
      const { data: order } = await admin
        .from('orders')
        .select('id, code, status, payment_status')
        .or(UUID_REGEX.test(orderRef) ? `id.eq.${orderRef},code.eq.${orderRef}` : `code.eq.${orderRef}`)
        .maybeSingle();

      if (order) {
        if (isSuccess) {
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
            note: `Thanh toán VNPAY thành công (Mã GD: ${transactionNo || 'N/A'}, Ngân hàng: ${bankCode || 'VNPAY'})`,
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
      }
    } catch (err) {
      console.error('VNPAY return update order warning:', err);
    }
  }

  const dest = new URL('/dat-hang-thanh-cong', origin);
  dest.searchParams.set('orderId', orderRef || 'ORD-PCHUB');
  dest.searchParams.set('payment', 'vnpay');
  dest.searchParams.set('status', isSuccess ? 'paid' : responseCode === '24' ? 'cancelled' : 'failed');
  dest.searchParams.set('code', responseCode);
  if (transactionNo) dest.searchParams.set('txn', transactionNo);
  if (!isSuccess) {
    dest.searchParams.set('message', isValid ? getVnpayResponseMessage(responseCode) : 'Chữ ký VNPAY không hợp lệ.');
  }

  return NextResponse.redirect(dest.toString());
}
