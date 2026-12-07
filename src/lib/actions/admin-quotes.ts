'use server';

import { cookies } from 'next/headers';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isStaff, type UserRole } from '@/lib/permissions';
import { revalidatePath } from 'next/cache';

async function verifyStaffAccess() {
  const cookieStore = await cookies();
  const adminCookie = cookieStore.get('pchub_admin_session')?.value;
  if (adminCookie) {
    try {
      let raw = adminCookie;
      try {
        raw = decodeURIComponent(raw);
      } catch {}
      const parsed = JSON.parse(raw);
      if (parsed?.role && isStaff(parsed.role as UserRole)) {
        return true;
      }
    } catch {}
  }

  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const admin = createAdminClient();
      const { data: prof } = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle();
      if (prof?.role && isStaff(prof.role as UserRole)) return true;
    }
  } catch {}

  return false;
}

export interface QuoteComponentInput {
  product_id: string;
  category_id: string;
  quantity: number;
  unit_price: number;
}

// 1. CREATE QUOTE
export async function createQuoteAction(
  quoteData: {
    customer_name: string;
    phone: string;
    email?: string | null;
    note?: string | null;
    total_override?: number;
  },
  items: QuoteComponentInput[]
) {
  const allowed = await verifyStaffAccess();
  if (!allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const supabase = createAdminClient();

  if (!quoteData.customer_name?.trim() || !quoteData.phone?.trim() || items.length === 0) {
    throw new Error('Vui lòng điền thông tin khách hàng và chọn ít nhất 1 linh kiện.');
  }

  const quoteCode = `BG-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
  const itemsTotal = items.reduce(
    (sum, item) => sum + Math.max(0, Number(item.unit_price || 0)) * Math.max(1, Number(item.quantity || 1)),
    0
  );
  const total =
    typeof quoteData.total_override === 'number' && quoteData.total_override >= 0
      ? quoteData.total_override
      : itemsTotal;

  const { data: quote, error: quoteErr } = await supabase
    .from('quotes')
    .insert({
      code: quoteCode,
      customer_name: quoteData.customer_name.trim(),
      phone: quoteData.phone.trim(),
      email: quoteData.email?.trim() || null,
      note: quoteData.note?.trim() || null,
      status: 'new',
      total,
    })
    .select('id')
    .single();

  if (quoteErr) throw new Error(quoteErr.message);

  const quoteItemsPayload = items.map((i) => ({
    quote_id: quote.id,
    product_id: i.product_id,
    category_id: i.category_id,
    quantity: Math.max(1, Number(i.quantity || 1)),
    unit_price: Math.max(0, Number(i.unit_price || 0)),
  }));

  const { error: itemsErr } = await supabase.from('quote_items').insert(quoteItemsPayload);
  if (itemsErr) throw new Error(itemsErr.message);

  revalidatePath('/admin/quotes');
  revalidatePath('/admin');
  return { success: true, id: quote.id, code: quoteCode };
}

// 2. UPDATE QUOTE STATUS & ASSIGNMENT
export async function updateQuoteStatusAction(
  quoteId: string,
  status: string,
  assignedTo?: string | null,
  note?: string | null
) {
  const allowed = await verifyStaffAccess();
  if (!allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const supabase = createAdminClient();

  const updates: Record<string, any> = {
    status,
    updated_at: new Date().toISOString(),
  };
  if (assignedTo !== undefined) updates.assigned_to = assignedTo || null;
  if (note !== undefined) updates.note = note || null;

  const { error } = await supabase.from('quotes').update(updates).eq('id', quoteId);
  if (error) throw new Error(error.message);

  revalidatePath(`/admin/quotes/${quoteId}`);
  revalidatePath('/admin/quotes');
  revalidatePath('/admin');
  return { success: true };
}

// 2B. FULL UPDATE QUOTE (CUSTOMER INFO + ITEMS + CUSTOM QUOTED PRICES)
export async function updateQuoteFullAction(
  quoteId: string,
  quoteData: {
    customer_name: string;
    phone: string;
    email?: string | null;
    status: string;
    assigned_to?: string | null;
    note?: string | null;
    manual_total?: number | null;
  },
  items: QuoteComponentInput[]
) {
  const allowed = await verifyStaffAccess();
  if (!allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  if (!quoteData.customer_name?.trim() || !quoteData.phone?.trim()) {
    throw new Error('Họ tên khách hàng và số điện thoại không được để trống.');
  }

  const supabase = createAdminClient();
  const validItems = items.filter((i) => i.product_id && i.category_id);

  const itemsTotal = validItems.reduce(
    (sum, item) => sum + Math.max(0, Number(item.unit_price || 0)) * Math.max(1, Number(item.quantity || 1)),
    0
  );

  const finalTotal =
    validItems.length > 0
      ? itemsTotal
      : typeof quoteData.manual_total === 'number' && quoteData.manual_total >= 0
      ? quoteData.manual_total
      : 0;

  const { error: qErr } = await supabase
    .from('quotes')
    .update({
      customer_name: quoteData.customer_name.trim(),
      phone: quoteData.phone.trim(),
      email: quoteData.email?.trim() || null,
      status: quoteData.status,
      assigned_to: quoteData.assigned_to || null,
      note: quoteData.note?.trim() || null,
      total: finalTotal,
      updated_at: new Date().toISOString(),
    })
    .eq('id', quoteId);

  if (qErr) throw new Error(qErr.message);

  // Replace quote_items cleanly
  const { error: delErr } = await supabase.from('quote_items').delete().eq('quote_id', quoteId);
  if (delErr) throw new Error(delErr.message);

  if (validItems.length > 0) {
    const payload = validItems.map((i) => ({
      quote_id: quoteId,
      product_id: i.product_id,
      category_id: i.category_id,
      quantity: Math.max(1, Number(i.quantity || 1)),
      unit_price: Math.max(0, Number(i.unit_price || 0)),
    }));
    const { error: insErr } = await supabase.from('quote_items').insert(payload);
    if (insErr) throw new Error(insErr.message);
  }

  revalidatePath(`/admin/quotes/${quoteId}`);
  revalidatePath('/admin/quotes');
  revalidatePath('/admin');
  return { success: true, total: finalTotal };
}

// 2C. DELETE QUOTE
export async function deleteQuoteAction(quoteId: string) {
  const allowed = await verifyStaffAccess();
  if (!allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const supabase = createAdminClient();
  await supabase.from('quote_items').delete().eq('quote_id', quoteId);
  const { error } = await supabase.from('quotes').delete().eq('id', quoteId);
  if (error) throw new Error(error.message);

  revalidatePath('/admin/quotes');
  revalidatePath('/admin');
  return { success: true };
}

// 3. CONVERT QUOTE TO ORDER (1-Click Order Creation)
export async function convertQuoteToOrderAction(quoteId: string) {
  const allowed = await verifyStaffAccess();
  if (!allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const supabase = createAdminClient();

  const { data: quote, error: qErr } = await supabase
    .from('quotes')
    .select('*, items:quote_items(*, product:products(name, sku, price, stock))')
    .eq('id', quoteId)
    .single();

  if (qErr || !quote) throw new Error('Không tìm thấy thông tin báo giá.');

  const quoteItems = Array.isArray(quote.items) ? quote.items : [];
  if (quoteItems.length === 0) {
    throw new Error('Báo giá này chưa có linh kiện cụ thể. Vui lòng thêm ít nhất 1 linh kiện và lưu trước khi chốt đơn.');
  }

  const p_order = {
    customer_name: quote.customer_name,
    phone: quote.phone,
    email: quote.email,
    shipping_address: { address: 'Chuyển đổi từ Báo giá ' + quote.code },
    subtotal: quote.total,
    shipping_fee: 0,
    discount: 0,
    tax: 0,
    total: quote.total,
    payment_method: 'cod',
    payment_status: 'pending',
    note: `Đơn hàng tạo từ Báo giá #${quote.code}. ${quote.note || ''}`,
  };

  const p_items = quoteItems.map((i: any) => {
    const prod = Array.isArray(i.product) ? i.product[0] : i.product;
    return {
      product_id: i.product_id,
      name_snapshot: prod?.name || 'Linh kiện PC',
      sku_snapshot: prod?.sku || null,
      price_snapshot: Number(i.unit_price),
      quantity: Number(i.quantity),
    };
  });

  const { data: rpcRes, error: rpcErr } = await supabase.rpc('create_order_atomic', {
    p_order,
    p_items,
  });

  let orderId: string | null = rpcRes?.order_id || null;
  let orderCode: string | null = rpcRes?.order_code || null;

  if (rpcErr || !orderId) {
    // Direct insert fallback if RPC is unavailable
    const generatedCode = `PCH-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`;

    const { data: insertedOrder, error: ordErr } = await supabase
      .from('orders')
      .insert({
        code: generatedCode,
        customer_name: quote.customer_name,
        phone: quote.phone,
        email: quote.email || null,
        shipping_address: p_order.shipping_address,
        subtotal: Number(quote.total || 0),
        shipping_fee: 0,
        discount: 0,
        tax: 0,
        total: Number(quote.total || 0),
        payment_method: 'cod',
        payment_status: 'pending',
        status: 'pending',
        note: p_order.note,
      })
      .select('id, code')
      .single();

    if (ordErr || !insertedOrder) {
      throw new Error(rpcErr?.message || ordErr?.message || 'Không thể tạo đơn hàng từ báo giá.');
    }

    orderId = insertedOrder.id;
    orderCode = insertedOrder.code;

    const orderItemsPayload = p_items.map((it: any) => ({
      order_id: orderId,
      product_id: it.product_id,
      name_snapshot: it.name_snapshot,
      sku_snapshot: it.sku_snapshot,
      price_snapshot: it.price_snapshot,
      quantity: it.quantity,
    }));
    await supabase.from('order_items').insert(orderItemsPayload);
  }

  await supabase
    .from('quotes')
    .update({ status: 'won', updated_at: new Date().toISOString() })
    .eq('id', quoteId);

  revalidatePath('/admin/orders');
  revalidatePath('/admin/quotes');
  revalidatePath(`/admin/quotes/${quoteId}`);
  return { success: true, order_id: orderId, order_code: orderCode };
}

// 4. COMPATIBILITY RULES ACTIONS
export async function createCompatRuleAction(data: {
  rule_type: string;
  source_category: string;
  target_category: string;
  config: Record<string, any>;
  is_active: boolean;
}) {
  const allowed = await verifyStaffAccess();
  if (!allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const supabase = createAdminClient();
  const { error } = await supabase.from('compat_rules').insert(data);
  if (error) throw new Error(error.message);

  revalidatePath('/admin/compat-rules');
  return { success: true };
}

export async function updateCompatRuleAction(
  id: string,
  data: {
    rule_type: string;
    source_category: string;
    target_category: string;
    config: Record<string, any>;
    is_active: boolean;
  }
) {
  const allowed = await verifyStaffAccess();
  if (!allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const supabase = createAdminClient();
  const { error } = await supabase.from('compat_rules').update(data).eq('id', id);
  if (error) throw new Error(error.message);

  revalidatePath('/admin/compat-rules');
  return { success: true };
}

export async function deleteCompatRuleAction(id: string) {
  const allowed = await verifyStaffAccess();
  if (!allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const supabase = createAdminClient();
  const { error } = await supabase.from('compat_rules').delete().eq('id', id);
  if (error) throw new Error(error.message);

  revalidatePath('/admin/compat-rules');
  return { success: true };
}

// 5. COMMUNITY BUILDS MODERATION
export async function moderateCommunityBuildAction(id: string, status: 'approved' | 'hidden' | 'pending') {
  const allowed = await verifyStaffAccess();
  if (!allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const supabase = createAdminClient();
  const { error } = await supabase.from('community_builds').update({ status }).eq('id', id);
  if (error) throw new Error(error.message);

  revalidatePath('/admin/compat-rules');
  revalidatePath('/community');
  return { success: true };
}
