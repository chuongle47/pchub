import React from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { CustomerDataTable, CustomerWithStats } from '@/components/admin/customers/CustomerDataTable';

export const revalidate = 0;

export const metadata = {
  title: 'Quản lý tài khoản người dùng | PCHub Admin',
};

function extractOrderAddress(shippingAddress: any): string | null {
  if (!shippingAddress) return null;
  if (typeof shippingAddress === 'string') return shippingAddress.trim() || null;
  if (typeof shippingAddress === 'object') {
    const parts = [
      shippingAddress.address || shippingAddress.street,
      shippingAddress.ward,
      shippingAddress.district,
      shippingAddress.city || shippingAddress.province,
    ].filter((x) => typeof x === 'string' && x.trim().length > 0);
    if (parts.length > 0) return parts.join(', ');
  }
  return null;
}

export default async function AdminCustomersPage() {
  const supabase = createAdminClient();

  const [
    { data: profiles, error: pError },
    { data: orders, error: oError },
    { data: blockedSetting },
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, email, full_name, avatar_url, phone, role, created_at, updated_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('orders')
      .select('id, code, user_id, email, phone, shipping_address, total, status, created_at')
      .order('created_at', { ascending: false }),
    supabase.from('settings').select('value').eq('key', 'blocked_users').maybeSingle(),
  ]);

  if (pError) {
    console.error('Error fetching profiles:', pError);
  }
  if (oError) {
    console.error('Error fetching orders for customers stats:', oError);
  }

  const blockedSet = new Set<string>(
    Array.isArray(blockedSetting?.value)
      ? blockedSetting.value.filter((x: unknown): x is string => typeof x === 'string')
      : []
  );

  const userOrdersMap = new Map<string, any[]>();
  const emailOrdersMap = new Map<string, any[]>();

  (orders || []).forEach((o: any) => {
    if (o.user_id) {
      const arr = userOrdersMap.get(o.user_id) || [];
      arr.push(o);
      userOrdersMap.set(o.user_id, arr);
    }
    if (o.email) {
      const arr = emailOrdersMap.get(String(o.email).toLowerCase()) || [];
      arr.push(o);
      emailOrdersMap.set(String(o.email).toLowerCase(), arr);
    }
  });

  const customersWithStats: CustomerWithStats[] = (profiles || []).map((p: any) => {
    const userOrders =
      userOrdersMap.get(p.id) ||
      (p.email ? emailOrdersMap.get(String(p.email).toLowerCase()) : []) ||
      [];

    const total_spent = userOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((acc, o) => acc + (Number(o.total || o.total_amount) || 0), 0);

    const latestOrderWithAddr = userOrders.find((o) => extractOrderAddress(o.shipping_address));
    const derivedAddress = latestOrderWithAddr
      ? extractOrderAddress(latestOrderWithAddr.shipping_address)
      : null;
    const derivedPhone =
      p.phone || userOrders.find((o) => typeof o.phone === 'string' && o.phone.trim())?.phone || null;

    return {
      id: p.id,
      email: p.email,
      full_name: p.full_name,
      avatar_url: p.avatar_url,
      phone: derivedPhone,
      address: derivedAddress,
      role: p.role || 'customer',
      is_blocked: blockedSet.has(p.id),
      created_at: p.created_at,
      order_count: userOrders.length,
      total_spent,
      recent_orders: userOrders.slice(0, 5).map((o: any) => ({
        id: o.id,
        order_number: o.code || o.order_number || String(o.id).slice(0, 8),
        total_amount: Number(o.total || o.total_amount || 0),
        status: o.status,
        created_at: o.created_at,
      })),
    };
  });

  return <CustomerDataTable initialCustomers={customersWithStats} />;
}
