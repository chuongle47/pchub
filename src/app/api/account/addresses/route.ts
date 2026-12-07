import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export interface SavedAddress {
  id: string;
  name: string;
  phone: string;
  address: string;
  primary: boolean;
}

async function getAuthenticatedUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user;
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: authData } = await admin.auth.admin.getUserById(user.id);
    const meta = authData?.user?.user_metadata || user.user_metadata || {};
    let addresses: SavedAddress[] = Array.isArray(meta.addresses) ? meta.addresses : [];

    // If no saved address yet, check if user has a real previous order shipping address
    if (addresses.length === 0) {
      const { data: recentOrders } = await admin
        .from('orders')
        .select('customer_name, phone, shipping_address')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const firstOrder = recentOrders?.[0];
      if (firstOrder?.shipping_address) {
        const sa: any = firstOrder.shipping_address;
        const fullAddr =
          typeof sa === 'string'
            ? sa
            : [sa.address || sa.street, sa.ward, sa.district, sa.city || sa.province]
                .filter(Boolean)
                .join(', ');
        if (fullAddr) {
          addresses = [
            {
              id: `order-addr-${Date.now()}`,
              name: firstOrder.customer_name || meta.full_name || user.email?.split('@')[0] || 'Khách hàng',
              phone: firstOrder.phone || meta.phone || '',
              address: fullAddr,
              primary: true,
            },
          ];
        }
      }
    }

    return NextResponse.json({ success: true, addresses });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Lỗi tải sổ địa chỉ' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const address = String(body.address || '').trim();
    const setAsPrimary = Boolean(body.primary);

    if (!name || !address) {
      return NextResponse.json({ success: false, error: 'Vui lòng nhập đầy đủ họ tên và địa chỉ.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: authData } = await admin.auth.admin.getUserById(user.id);
    const meta = authData?.user?.user_metadata || {};
    const existing: SavedAddress[] = Array.isArray(meta.addresses) ? meta.addresses : [];

    const isPrimary = existing.length === 0 || setAsPrimary;
    const newAddr: SavedAddress = {
      id: `addr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      phone: phone || 'Chưa cập nhật',
      address,
      primary: isPrimary,
    };

    const nextAddresses = [
      ...existing.map((a) => (isPrimary ? { ...a, primary: false } : a)),
      newAddr,
    ];

    const { error: upErr } = await admin.auth.admin.updateUserById(user.id, {
      user_metadata: { ...meta, addresses: nextAddresses },
    });

    if (upErr) {
      return NextResponse.json({ success: false, error: upErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, addresses: nextAddresses });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Lỗi lưu địa chỉ' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const id = String(body.id || '').trim();
    if (!id) {
      return NextResponse.json({ success: false, error: 'Thiếu ID địa chỉ.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: authData } = await admin.auth.admin.getUserById(user.id);
    const meta = authData?.user?.user_metadata || {};
    const existing: SavedAddress[] = Array.isArray(meta.addresses) ? meta.addresses : [];

    const nextAddresses = existing.map((a) => {
      if (a.id === id) {
        return {
          ...a,
          name: body.name !== undefined ? String(body.name).trim() : a.name,
          phone: body.phone !== undefined ? String(body.phone).trim() : a.phone,
          address: body.address !== undefined ? String(body.address).trim() : a.address,
          primary: body.primary === true ? true : a.primary,
        };
      }
      return body.primary === true ? { ...a, primary: false } : a;
    });

    const { error: upErr } = await admin.auth.admin.updateUserById(user.id, {
      user_metadata: { ...meta, addresses: nextAddresses },
    });

    if (upErr) {
      return NextResponse.json({ success: false, error: upErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, addresses: nextAddresses });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Lỗi cập nhật địa chỉ' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Thiếu ID địa chỉ.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: authData } = await admin.auth.admin.getUserById(user.id);
    const meta = authData?.user?.user_metadata || {};
    const existing: SavedAddress[] = Array.isArray(meta.addresses) ? meta.addresses : [];

    let nextAddresses = existing.filter((a) => a.id !== id);
    if (nextAddresses.length > 0 && !nextAddresses.some((a) => a.primary)) {
      nextAddresses = nextAddresses.map((a, idx) => ({ ...a, primary: idx === 0 }));
    }

    const { error: upErr } = await admin.auth.admin.updateUserById(user.id, {
      user_metadata: { ...meta, addresses: nextAddresses },
    });

    if (upErr) {
      return NextResponse.json({ success: false, error: upErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, addresses: nextAddresses });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Lỗi xóa địa chỉ' }, { status: 500 });
  }
}
