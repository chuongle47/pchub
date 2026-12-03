import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getProductImage } from '@/lib/product-ui';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function mapStatusLabel(status: string): string {
  switch ((status || '').toLowerCase()) {
    case 'completed':
    case 'delivered':
      return 'Đã giao';
    case 'shipping':
      return 'Đang giao';
    case 'confirmed':
    case 'processing':
      return 'Đã xác nhận';
    case 'cancelled':
      return 'Đã hủy';
    default:
      return 'Chờ xác nhận';
  }
}

function mapUiStatus(status: string): 'pending' | 'shipping' | 'delivered' | 'cancelled' {
  switch ((status || '').toLowerCase()) {
    case 'completed':
    case 'delivered':
      return 'delivered';
    case 'shipping':
      return 'shipping';
    case 'cancelled':
      return 'cancelled';
    default:
      return 'pending';
  }
}

function mapPaymentLabel(method: string): string {
  const m = (method || '').toLowerCase();
  if (m === 'vnpay') return 'Thanh toán qua cổng VNPAY';
  if (m === 'cod') return 'Thanh toán khi nhận hàng (COD)';
  return 'Thanh toán tại PCHub';
}

// GET /api/orders/sync?email=user@email.com&phone=0123456789
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let email = (searchParams.get('email') || '').toLowerCase().trim();
    let phone = (searchParams.get('phone') || '').replace(/\D/g, '');
    let userId: string | null = null;

    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        userId = user.id;
        if (!email && user.email) email = user.email.toLowerCase().trim();
      }
    } catch {}

    if (!userId || !email) {
      try {
        const cookieStore = await cookies();
        const uCookie = cookieStore.get('pchub-user')?.value;
        if (uCookie) {
          const parsed = JSON.parse(decodeURIComponent(uCookie));
          if (!userId && parsed?.id && /^[0-9a-f-]{36}$/i.test(String(parsed.id))) {
            userId = String(parsed.id);
          }
          if (!email && parsed?.email) email = String(parsed.email).toLowerCase().trim();
          if (!phone && parsed?.phone) phone = String(parsed.phone).replace(/\D/g, '');
        }
      } catch {}
    }

    if (!userId && !email && !phone) {
      return NextResponse.json({ success: true, orders: [] });
    }

    const admin = createAdminClient();
    let query = admin
      .from('orders')
      .select(`
        id,
        order_number,
        code,
        user_id,
        customer_name,
        email,
        customer_email,
        phone,
        shipping_address,
        subtotal,
        shipping_fee,
        discount,
        total,
        total_amount,
        payment_method,
        payment_status,
        status,
        note,
        created_at,
        items:order_items(
          id,
          product_id,
          name_snapshot,
          sku_snapshot,
          price_snapshot,
          quantity,
          subtotal
        )
      `)
      .order('created_at', { ascending: false });

    const orFilters: string[] = [];
    if (userId) orFilters.push(`user_id.eq.${userId}`);
    if (email) {
      orFilters.push(`email.ilike.${email}`);
      orFilters.push(`customer_email.ilike.${email}`);
    }
    if (phone && phone.length >= 8) {
      orFilters.push(`phone.eq.${phone}`);
    }

    if (orFilters.length > 0) {
      query = query.or(orFilters.join(','));
    }

    const { data: orders, error } = await query;

    if (error) {
      console.error('Lỗi truy vấn đơn hàng Supabase:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const mappedOrders = (orders || []).map((o: any) => {
      const code = o.code || o.order_number || o.id;
      const addrStr =
        typeof o.shipping_address === 'string'
          ? o.shipping_address
          : o.shipping_address?.address || '';
      const mappedItems = (o.items || []).map((it: any) => ({
        id: it.product_id || it.id,
        name: it.name_snapshot || 'Linh kiện PC PCHub',
        price: Number(it.price_snapshot || 0),
        quantity: Number(it.quantity || 1),
        image: getProductImage({ name: it.name_snapshot || 'Linh kiện PC' }),
      }));

      return {
        id: code,
        dbId: o.id,
        code,
        date: o.created_at
          ? new Date(o.created_at).toLocaleDateString('vi-VN', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })
          : '',
        createdAt: o.created_at,
        status: mapUiStatus(o.status),
        rawStatus: o.status,
        statusLabel: mapStatusLabel(o.status),
        total: Number(o.total || o.total_amount || 0),
        shippingFee: Number(o.shipping_fee || 0),
        paymentMethod: o.payment_method || 'cod',
        paymentStatus: o.payment_status || 'pending',
        paymentMethodLabel: mapPaymentLabel(o.payment_method),
        buyer: {
          name: o.customer_name || 'Khách hàng PCHub',
          phone: o.phone || '',
          email: o.email || o.customer_email || email || '',
        },
        shippingAddress: {
          name: o.customer_name || 'Khách hàng PCHub',
          phone: o.phone || '',
          email: o.email || o.customer_email || email || '',
          address: addrStr,
        },
        products: mappedItems,
        items: mappedItems,
      };
    });

    return NextResponse.json({
      success: true,
      orders: mappedOrders,
    });
  } catch (err: any) {
    console.error('Order sync exception:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
