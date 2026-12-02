import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;

    const supabase = await createClient();
    const admin = createAdminClient();

    const { data: authData } = await supabase.auth.getUser();
    let userId = authData?.user?.id || null;
    let userEmail = authData?.user?.email || null;
    let existingMeta = authData?.user?.user_metadata || {};

    if (!userId) {
      const cookieStore = await cookies();
      const pchubUserCookie = cookieStore.get('pchub-user')?.value;
      if (pchubUserCookie) {
        try {
          const parsed = JSON.parse(decodeURIComponent(pchubUserCookie));
          userId = parsed?.id || null;
          userEmail = parsed?.email || null;
        } catch {}
      }
    }

    if (!userId && !userEmail) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng đăng nhập lại để thực hiện thao tác này.' },
        { status: 401 }
      );
    }

    // Resolve userId by email if needed
    if (!userId && userEmail) {
      const { data: prof } = await admin
        .from('profiles')
        .select('id')
        .eq('email', userEmail)
        .maybeSingle();
      userId = prof?.id || null;
    }

    if (action === 'updateAvatar') {
      const avatar = String(body.avatar || '').trim();
      if (!avatar) {
        return NextResponse.json(
          { success: false, message: 'Vui lòng chọn ảnh đại diện.' },
          { status: 400 }
        );
      }

      if (userId) {
        await admin.from('profiles').update({ avatar_url: avatar }).eq('id', userId);
        try {
          await admin.auth.admin.updateUserById(userId, {
            user_metadata: { ...existingMeta, avatar_url: avatar },
          });
        } catch {}
      }

      return NextResponse.json({
        success: true,
        avatar,
        message: 'Cập nhật ảnh đại diện thành công!',
      });
    }

    if (action === 'updateInfo') {
      const fullName = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const dob = body.dob || null;
      const gender = body.gender;

      if (userId) {
        await admin
          .from('profiles')
          .update({
            full_name: fullName,
            phone,
          })
          .eq('id', userId);

        try {
          await admin.auth.admin.updateUserById(userId, {
            user_metadata: {
              ...existingMeta,
              full_name: fullName,
              phone,
              dob,
              gender,
            },
          });
        } catch {}
      }

      return NextResponse.json({
        success: true,
        message: 'Cập nhật thông tin tài khoản thành công!',
      });
    }

    if (action === 'updatePass') {
      const oldPassword = String(body.old_password || '');
      const newPassword = String(body.password || '');

      if (!newPassword || newPassword.length < 6) {
        return NextResponse.json(
          { success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' },
          { status: 400 }
        );
      }

      if (userEmail && oldPassword) {
        const { error: verifyErr } = await supabase.auth.signInWithPassword({
          email: userEmail,
          password: oldPassword,
        });
        if (verifyErr) {
          return NextResponse.json(
            { success: false, message: 'Mật khẩu hiện tại không đúng.' },
            { status: 400 }
          );
        }
      }

      if (userId) {
        const { error: updErr } = await admin.auth.admin.updateUserById(userId, {
          password: newPassword,
        });
        if (updErr) {
          return NextResponse.json(
            { success: false, message: updErr.message || 'Không thể đổi mật khẩu.' },
            { status: 400 }
          );
        }
      }

      return NextResponse.json({
        success: true,
        message: 'Đổi mật khẩu thành công!',
      });
    }

    if (action === 'updateCccd') {
      if (userId) {
        try {
          await admin.auth.admin.updateUserById(userId, {
            user_metadata: {
              ...existingMeta,
              cccd: body.number || '',
              cccd_issue_date: body.date || '',
              cccd_issue_place: body.place || '',
            },
          });
        } catch {}
      }

      return NextResponse.json({
        success: true,
        message: 'Cập nhật thông tin CCCD thành công!',
      });
    }

    return NextResponse.json(
      { success: false, message: 'Thao tác không hợp lệ.' },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Lỗi máy chủ khi cập nhật hồ sơ.' },
      { status: 500 }
    );
  }
}
