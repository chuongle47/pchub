import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const orderCode = String(body.orderCode || '').trim();
    const action = body.action === 'cancel' ? 'cancel' : 'pay';
    const channel = String(body.channel || 'VNPAYQR').trim();
    const bankCode = String(body.bankCode || 'NCB').trim();

    if (!orderCode) {
      return NextResponse.json({ success: false, message: 'Thiếu mã đơn hàng.' }, { status: 400 });
    }

    const txnNo = `VNP${Date.now().toString().slice(-8)}`;
    const isPaid = action === 'pay';

    try {
      const admin = createAdminClient();
      const { data: order } = await admin
        .from('orders')
        .select('id, code, status')
        .or(UUID_REGEX.test(orderCode) ? `id.eq.${orderCode},code.eq.${orderCode}` : `code.eq.${orderCode}`)
        .maybeSingle();

      if (order) {
        await admin
          .from('orders')
          .update({
            payment_method: 'vnpay',
            payment_status: isPaid ? 'paid' : 'cancelled',
            status: isPaid && order.status === 'pending' ? 'confirmed' : order.status,
            updated_at: new Date().toISOString(),
          })
          .eq('id', order.id);

        await admin.from('order_status_history').insert({
          order_id: order.id,
          status: isPaid && order.status === 'pending' ? 'confirmed' : order.status,
          note: isPaid
            ? `Thanh toán qua VNPAY (${channel}${bankCode ? ` - ${bankCode}` : ''}, Mã GD: ${txnNo})`
            : 'Khách hàng hủy giao dịch thanh toán VNPAY',
        });
      }
    } catch (dbErr) {
      console.warn('VNPAY confirm DB update warning:', dbErr);
    }

    const redirectParams = new URLSearchParams({
      orderId: orderCode,
      payment: 'vnpay',
      status: isPaid ? 'paid' : 'cancelled',
      code: isPaid ? '00' : '24',
      txn: txnNo,
    });

    return NextResponse.json({
      success: true,
      paid: isPaid,
      txn: txnNo,
      redirectUrl: `/dat-hang-thanh-cong?${redirectParams.toString()}`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Lỗi xác nhận giao dịch VNPAY.' },
      { status: 500 }
    );
  }
}
