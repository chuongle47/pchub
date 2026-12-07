import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: builds, error: dbErr } = await admin
      .from('community_builds')
      .select('id, user_id, author_name, title, description, items, total_price, status, likes_count, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (dbErr) {
      return NextResponse.json({ success: false, error: dbErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, builds: builds || [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Lỗi tải cấu hình đã lưu' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const items = body.items || {};
    const totalPrice = Number(body.total_price || 0);

    if (!title) {
      return NextResponse.json({ success: false, error: 'Vui lòng nhập tên cấu hình.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const authorName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'Thành viên PCHub';

    const { data: inserted, error: insErr } = await admin
      .from('community_builds')
      .insert({
        user_id: user.id,
        author_name: authorName,
        title,
        description: description || 'Cấu hình PC cá nhân được lưu từ PC Builder',
        items,
        total_price: totalPrice,
        status: 'pending',
      })
      .select('id, user_id, author_name, title, description, items, total_price, status, likes_count, created_at')
      .single();

    if (insErr) {
      return NextResponse.json({ success: false, error: insErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, build: inserted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Lỗi lưu cấu hình PC' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Thiếu ID cấu hình.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const { error: delErr } = await admin
      .from('community_builds')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (delErr) {
      return NextResponse.json({ success: false, error: delErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Lỗi xóa cấu hình PC' }, { status: 500 });
  }
}
