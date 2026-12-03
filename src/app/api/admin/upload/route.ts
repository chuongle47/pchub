import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isStaff, type UserRole } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

async function checkAdminAuth(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const adminCookie = cookieStore.get('pchub_admin_session')?.value;
    if (adminCookie) {
      let raw = adminCookie;
      try {
        raw = decodeURIComponent(raw);
      } catch {}
      const parsed = JSON.parse(raw);
      if (parsed?.role && isStaff(parsed.role as UserRole)) return true;
    }
  } catch {}

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const admin = createAdminClient();
      const { data: prof } = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle();
      if (prof?.role && isStaff(prof.role as UserRole)) return true;
    }
  } catch {}

  return false;
}

export async function POST(request: NextRequest) {
  try {
    const authorized = await checkAdminAuth();
    if (!authorized) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const dataUrl = String(body.dataUrl || '').trim();
    const folder = String(body.folder || 'brands').replace(/[^a-zA-Z0-9_-]/g, '');
    const slug = String(body.slug || 'asset').replace(/[^a-zA-Z0-9_-]/g, '');

    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      return NextResponse.json({ success: false, message: 'Định dạng ảnh không hợp lệ.' }, { status: 400 });
    }

    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+_-]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json({ success: false, message: 'Không thể giải mã dữ liệu ảnh.' }, { status: 400 });
    }

    const mime = match[1];
    const ext = mime.includes('svg')
      ? 'svg'
      : mime.includes('png')
      ? 'png'
      : mime.includes('webp')
      ? 'webp'
      : 'jpg';
    const buffer = Buffer.from(match[2], 'base64');

    const admin = createAdminClient();
    const filePath = `${folder}/${slug}-${Date.now()}.${ext}`;
    const { error: upErr } = await admin.storage
      .from('product-images')
      .upload(filePath, buffer, { contentType: mime, upsert: true });

    if (upErr) {
      return NextResponse.json({ success: false, message: upErr.message }, { status: 500 });
    }

    const { data: pub } = admin.storage.from('product-images').getPublicUrl(filePath);
    return NextResponse.json({
      success: true,
      url: pub?.publicUrl,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Lỗi tải ảnh lên máy chủ.' },
      { status: 500 }
    );
  }
}
