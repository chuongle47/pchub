import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { createVnpayPaymentUrl, isVnpayConfigured } from '@/lib/vnpay';
import { getRuntimeApiKeys } from '@/lib/runtime-settings';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    let isAuthenticated = false;
    try {
      const supabase = await createClient();
      const { data } = await supabase.auth.getUser();
      if (data?.user?.id) isAuthenticated = true;
    } catch {}
    if (!isAuthenticated) {
      try {
        const cookieStore = await cookies();
        if (
          cookieStore.get('pchub-token')?.value ||
          cookieStore.get('nks_token')?.value ||
          cookieStore.get('pchub-user')?.value
        ) {
          isAuthenticated = true;
        }
      } catch {}
    }
    if (!isAuthenticated) {
      return NextResponse.json(
        { success: false, code: 'AUTH_REQUIRED', message: 'Vui lòng đăng nhập để thanh toán.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const orderCode = String(body.orderCode || body.orderId || `ORD-${Date.now()}`).trim();
    const amount = Number(body.amount || 0);
    const orderInfo = String(body.orderInfo || `Thanh toan don hang ${orderCode}`).trim();
    const bankCode = body.bankCode ? String(body.bankCode).trim() : undefined;

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { success: false, message: 'Số tiền thanh toán VNPAY không hợp lệ.' },
        { status: 400 }
      );
    }

    const urlObj = new URL(request.url);
    const forwardedProto = request.headers.get('x-forwarded-proto');
    const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
    const origin = forwardedHost
      ? `${forwardedProto || 'https'}://${forwardedHost}`
      : urlObj.origin;

    const runtimeKeys = await getRuntimeApiKeys();
    const vnpConfig = {
      tmnCode: runtimeKeys.vnp_tmn_code,
      hashSecret: runtimeKeys.vnp_hash_secret,
      vnpUrl: runtimeKeys.vnp_url,
    };

    if (isVnpayConfigured(vnpConfig)) {
      const forwardedFor = request.headers.get('x-forwarded-for');
      const ipAddr = forwardedFor ? forwardedFor.split(',')[0].trim() : '127.0.0.1';
      const returnUrl = `${origin}/api/payment/vnpay/return`;

      const paymentUrl = createVnpayPaymentUrl({
        orderRef: orderCode,
        amount,
        orderInfo,
        ipAddr,
        returnUrl,
        bankCode,
        config: vnpConfig,
      });

      return NextResponse.json({
        success: true,
        mode: 'gateway',
        paymentUrl,
      });
    }

    // Fallback to PCHub's interactive VNPAY Checkout Portal when VNP_TMN_CODE / VNP_HASH_SECRET are not set
    const portalParams = new URLSearchParams({
      orderId: orderCode,
      amount: String(Math.round(amount)),
      orderInfo,
    });
    if (bankCode) portalParams.set('bankCode', bankCode);

    return NextResponse.json({
      success: true,
      mode: 'sandbox_portal',
      paymentUrl: `/thanh-toan/vnpay?${portalParams.toString()}`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Không thể khởi tạo giao dịch VNPAY.' },
      { status: 500 }
    );
  }
}
