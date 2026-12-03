import React from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { CustomerDataTable, CustomerWithStats } from '@/components/admin/customers/CustomerDataTable';

export const revalidate = 0;

export const metadata = {
  title: 'Quản lý khách hàng | PCHub Admin',
};

export default async function AdminCustomersPage() {
  const supabase = createAdminClient();

  const { data: profiles, error: pError } = await supabase
    .from('profiles')
    .select('id, email, full_name, avatar_url, phone, address, role, created_at')
    .order('created_at', { ascending: false });

  if (pError) {
    console.error('Error fetching profiles:', pError);
  }

  const { data: orders, error: oError } = await supabase
    .from('orders')
    .select('id, code, user_id, email, total, status, created_at')
    .order('created_at', { ascending: false });

  if (oError) {
    console.error('Error fetching orders for customers stats:', oError);
  }

  const userOrdersMap = new Map<string, any[]>();
  const emailOrdersMap = new Map<string, any[]>();

  (orders || []).forEach((o: any) => {
    if (o.user_id) {
      const arr = userOrdersMap.get(o.user_id) || [];
      arr.push(o);
      userOrdersMap.set(o.user_id, arr);
    }
    if (o.email) {
      const arr = emailOrdersMap.get(o.email.toLowerCase()) || [];
      arr.push(o);
      emailOrdersMap.set(o.email.toLowerCase(), arr);
    }
  });

  const customersWithStats: CustomerWithStats[] = (profiles || []).map((p: any) => {
    const userOrders =
      userOrdersMap.get(p.id) ||
      (p.email ? emailOrdersMap.get(p.email.toLowerCase()) : []) ||
      [];

    const total_spent = userOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((acc, o) => acc + (Number(o.total || o.total_amount) || 0), 0);

    return {
      id: p.id,
      email: p.email,
      full_name: p.full_name,
      avatar_url: p.avatar_url,
      phone: p.phone,
      address: p.address,
      role: p.role,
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
