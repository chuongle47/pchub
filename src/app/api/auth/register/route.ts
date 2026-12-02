import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng nhập họ tên đầy đủ (tối thiểu 2 ký tự).' },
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

    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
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
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Lỗi máy chủ khi đăng ký tài khoản.' },
      { status: 500 }
    );
  }
}
