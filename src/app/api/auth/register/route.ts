import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { verifyCaptchaChallenge, verifyGoogleRecaptcha } from '@/lib/captcha';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName || '').trim();
    const phone = String(body.phone || '').replace(/\s+/g, '').trim();
    const dob = String(body.dob || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const recaptchaToken = String(body.recaptchaToken || '');
    const captchaToken = String(body.captchaToken || '');
    const captchaAnswer = String(body.captchaAnswer || '');

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng nhập họ tên đầy đủ (tối thiểu 2 ký tự).' },
        { status: 400 }
      );
    }

    if (!/^(0[3|5|7|8|9])[0-9]{8}$/.test(phone)) {
      return NextResponse.json(
        { success: false, message: 'Số điện thoại không hợp lệ (cần 10 chữ số bắt đầu bằng 03, 05, 07, 08, 09).' },
        { status: 400 }
      );
    }

    if (!dob || Number.isNaN(Date.parse(dob)) || new Date(dob) > new Date()) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng chọn ngày sinh hợp lệ.' },
        { status: 400 }
      );
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, message: 'Email không đúng định dạng.' },
        { status: 400 }
      );
    }

    if (!password || password.length < 8) {
      return NextResponse.json(
        { success: false, message: 'Mật khẩu phải có tối thiểu 8 ký tự.' },
        { status: 400 }
      );
    }

    // Security Captcha verification
    const hasGoogleKey = Boolean(
      process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY && process.env.RECAPTCHA_SECRET_KEY
    );
    if (hasGoogleKey) {
      const ok = await verifyGoogleRecaptcha(recaptchaToken);
      if (!ok) {
        return NextResponse.json(
          { success: false, message: 'Xác minh reCAPTCHA không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.' },
          { status: 400 }
        );
      }
    } else {
      const ok = verifyCaptchaChallenge(captchaToken, captchaAnswer);
      if (!ok) {
        return NextResponse.json(
          { success: false, message: 'Mã xác minh bảo mật (Captcha) không chính xác. Vui lòng kiểm tra lại.' },
          { status: 400 }
        );
      }
    }

    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        phone,
        dob,
      },
    });

    if (error) {
      const msg = error.message?.toLowerCase() || '';
      if (msg.includes('already') || msg.includes('exists') || msg.includes('registered')) {
        return NextResponse.json(
          { success: false, message: 'Email này đã được đăng ký. Vui lòng đăng nhập.' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { success: false, message: error.message || 'Không thể tạo tài khoản.' },
        { status: 400 }
      );
    }

    if (data.user) {
      await admin.from('profiles').upsert(
        {
          id: data.user.id,
          email,
          full_name: fullName,
          phone,
          role: 'customer',
        },
        { onConflict: 'id' }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: data.user?.id,
        email,
        name: fullName,
        phone,
        dob,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Lỗi máy chủ khi đăng ký tài khoản.' },
      { status: 500 }
    );
  }
}
