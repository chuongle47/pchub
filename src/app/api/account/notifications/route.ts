import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export interface UserNotification {
  id: string;
  type: 'order' | 'promo' | 'system';
  title: string;
  message: string;
  createdAt: string;
  unread: boolean;
  href?: string;
}

const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: 'Đơn hàng đang chờ xác nhận',
  confirmed: 'Đơn hàng đã được xác nhận',
  processing: 'Đơn hàng đang được chuẩn bị',
  shipping: 'Đơn hàng đang trên đường giao',
  completed: 'Đơn hàng đã giao thành công',
  cancelled: 'Đơn hàng đã hủy',
};

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const admin = createAdminClient();
    const [{ data: authData }, { data: orders }, { data: coupons }, { data: flashSales }] = await Promise.all([
      admin.auth.admin.getUserById(user.id),
      admin
        .from('orders')
        .select('id, code, status, payment_status, total, updated_at, created_at')
        .or(`user_id.eq.${user.id}${user.email ? `,email.eq.${user.email}` : ''}`)
        .order('updated_at', { ascending: false })
        .limit(10),
      admin
        .from('coupons')
        .select('id, code, type, value, min_order, expires_at, created_at')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(4),
      admin
        .from('flash_sales')
        .select('id, name, starts_at, ends_at')
        .eq('is_active', true)
        .gte('ends_at', new Date().toISOString())
        .order('starts_at', { ascending: false })
        .limit(2),
    ]);

    const meta = authData?.user?.user_metadata || {};
    const readIds = new Set<string>(Array.isArray(meta.read_notification_ids) ? meta.read_notification_ids : []);
    const list: UserNotification[] = [];

    for (const o of orders || []) {
      const id = `order-${o.id}-${o.status}`;
      const statusTitle = ORDER_STATUS_LABEL[o.status] || `Cập nhật đơn hàng #${o.code}`;
      const totalStr = `${Math.round(Number(o.total || 0)).toLocaleString('vi-VN')} ₫`;
      list.push({
        id,
        type: 'order',
        title: `${statusTitle} (${o.code})`,
        message: `Đơn hàng ${o.code} trị giá ${totalStr}${o.payment_status === 'paid' ? ' — Đã thanh toán' : ''}. Nhấn để xem chi tiết tiến độ xử lý.`,
        createdAt: o.updated_at || o.created_at,
        unread: !readIds.has(id),
        href: `/tai-khoan/don-hang/${o.id}`,
      });
    }

    for (const fs of flashSales || []) {
      const id = `flash-${fs.id}`;
      list.push({
        id,
        type: 'promo',
        title: `Flash Sale đang diễn ra: ${fs.name}`,
        message: `Săn deal linh kiện PC giá tốt đến hết ngày ${new Date(fs.ends_at).toLocaleDateString('vi-VN')} tại PCHub.`,
        createdAt: fs.starts_at,
        unread: !readIds.has(id),
        href: '/khuyen-mai',
      });
    }

    for (const c of coupons || []) {
      if (c.expires_at && new Date(c.expires_at) < new Date()) continue;
      const id = `coupon-${c.id}`;
      const valText = c.type === 'percent' ? `${c.value}%` : `${Math.round(Number(c.value || 0)).toLocaleString('vi-VN')} ₫`;
      list.push({
        id,
        type: 'promo',
        title: `Mã ưu đãi ${c.code} — Giảm ${valText}`,
        message: `Áp dụng mã ${c.code} cho đơn từ ${Math.round(Number(c.min_order || 0)).toLocaleString('vi-VN')} ₫ tại trang thanh toán PCHub.`,
        createdAt: c.created_at,
        unread: !readIds.has(id),
        href: '/khuyen-mai',
      });
    }

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({
      success: true,
      notifications: list,
      unreadCount: list.filter((n) => n.unread).length,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Lỗi tải thông báo' }, { status: 500 });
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
    const idsToMark: string[] = Array.isArray(body.ids)
      ? body.ids.map(String)
      : body.id
      ? [String(body.id)]
      : [];

    if (idsToMark.length === 0) {
      return NextResponse.json({ success: false, error: 'Thiếu ID thông báo.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: authData } = await admin.auth.admin.getUserById(user.id);
    const meta = authData?.user?.user_metadata || {};
    const currentRead: string[] = Array.isArray(meta.read_notification_ids) ? meta.read_notification_ids : [];
    const merged = Array.from(new Set([...currentRead, ...idsToMark])).slice(-200);

    const { error: upErr } = await admin.auth.admin.updateUserById(user.id, {
      user_metadata: { ...meta, read_notification_ids: merged },
    });

    if (upErr) {
      return NextResponse.json({ success: false, error: upErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, readIds: merged });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Lỗi cập nhật thông báo' }, { status: 500 });
  }
}
