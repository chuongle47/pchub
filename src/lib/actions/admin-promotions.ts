'use server';

import { createAdminClient as createClient } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';
import { DEFAULT_PROMOTIONS, type PromoItem } from '@/lib/promotions-data';

// ============================================================================
// FLASH SALES ACTIONS
// ============================================================================

export async function createFlashSaleAction(
  saleData: {
    name: string;
    banner_url?: string | null;
    starts_at: string;
    ends_at: string;
    is_active: boolean;
  },
  items: {
    product_id: string;
    sale_price: number;
    quantity_limit: number;
  }[]
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const supabase = await createClient();

    if (!saleData.name || !saleData.starts_at || !saleData.ends_at) {
      return { success: false, error: 'Vui lòng nhập tên chiến dịch và khoảng thời gian.' };
    }

    const { data: sale, error: saleErr } = await supabase
      .from('flash_sales')
      .insert(saleData)
      .select('id')
      .single();

    if (saleErr) return { success: false, error: saleErr.message };

    if (items.length > 0) {
      const itemsPayload = items.map((i) => ({
        sale_id: sale.id,
        product_id: i.product_id,
        sale_price: Number(i.sale_price),
        quantity_limit: Number(i.quantity_limit),
        sold: 0,
      }));

      const { error: itemsErr } = await supabase.from('flash_sale_items').insert(itemsPayload);
      if (itemsErr) return { success: false, error: itemsErr.message };
    }

    revalidatePath('/admin/flash-sales');
    revalidatePath('/admin/promotions');
    revalidatePath('/khuyen-mai');
    revalidatePath('/');
    return { success: true, id: sale.id };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Lỗi không xác định khi tạo Flash Sale.' };
  }
}

export async function updateFlashSaleAction(
  id: string,
  saleData: {
    name: string;
    banner_url?: string | null;
    starts_at: string;
    ends_at: string;
    is_active: boolean;
  },
  items: {
    product_id: string;
    sale_price: number;
    quantity_limit: number;
  }[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error: saleErr } = await supabase
      .from('flash_sales')
      .update(saleData)
      .eq('id', id);

    if (saleErr) return { success: false, error: saleErr.message };

    // Re-insert items
    await supabase.from('flash_sale_items').delete().eq('sale_id', id);

    if (items.length > 0) {
      const itemsPayload = items.map((i) => ({
        sale_id: id,
        product_id: i.product_id,
        sale_price: Number(i.sale_price),
        quantity_limit: Number(i.quantity_limit),
        sold: 0,
      }));
      const { error: itemsErr } = await supabase.from('flash_sale_items').insert(itemsPayload);
      if (itemsErr) return { success: false, error: itemsErr.message };
    }

    revalidatePath('/admin/flash-sales');
    revalidatePath(`/admin/flash-sales/${id}`);
    revalidatePath('/admin/promotions');
    revalidatePath('/khuyen-mai');
    revalidatePath('/');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Lỗi không xác định khi cập nhật Flash Sale.' };
  }
}

export async function deleteFlashSaleAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from('flash_sales').delete().eq('id', id);
  if (error) throw new Error(error.message);

  revalidatePath('/admin/flash-sales');
  revalidatePath('/');
  return { success: true };
}

// ============================================================================
// COUPONS ACTIONS
// ============================================================================

export async function createCouponAction(data: {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  min_order?: number;
  max_discount?: number | null;
  max_uses?: number | null;
  starts_at?: string | null;
  expires_at?: string | null;
  is_active: boolean;
}) {
  const supabase = await createClient();

  const { error } = await supabase.from('coupons').insert({
    ...data,
    code: data.code.trim().toUpperCase(),
    value: Number(data.value),
    min_order: Number(data.min_order || 0),
    max_discount: data.max_discount ? Number(data.max_discount) : null,
    max_uses: data.max_uses ? Number(data.max_uses) : null,
  });

  if (error) throw new Error(error.message);

  revalidatePath('/admin/coupons');
  return { success: true };
}

export async function updateCouponAction(
  id: string,
  data: {
    code: string;
    type: 'percent' | 'fixed';
    value: number;
    min_order?: number;
    max_discount?: number | null;
    max_uses?: number | null;
    starts_at?: string | null;
    expires_at?: string | null;
    is_active: boolean;
  }
) {
  const supabase = await createClient();

  const { error } = await supabase
    .from('coupons')
    .update({
      ...data,
      code: data.code.trim().toUpperCase(),
      value: Number(data.value),
      min_order: Number(data.min_order || 0),
      max_discount: data.max_discount ? Number(data.max_discount) : null,
      max_uses: data.max_uses ? Number(data.max_uses) : null,
    })
    .eq('id', id);

  if (error) throw new Error(error.message);

  revalidatePath('/admin/coupons');
  return { success: true };
}

export async function deleteCouponAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from('coupons').delete().eq('id', id);
  if (error) throw new Error(error.message);

  revalidatePath('/admin/coupons');
  return { success: true };
}

// ============================================================================
// PROMOTION CAMPAIGNS & BANNERS ACTIONS (stored in settings: promotions_campaigns)
// ============================================================================

const PROMOTIONS_SETTINGS_KEY = 'promotions_campaigns';

export async function getPromotionCampaignsAction(): Promise<PromoItem[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('settings')
    .select('value')
    .eq('key', PROMOTIONS_SETTINGS_KEY)
    .maybeSingle();

  if (data?.value && Array.isArray(data.value) && data.value.length > 0) {
    return data.value as PromoItem[];
  }
  return DEFAULT_PROMOTIONS;
}

export async function savePromotionCampaignAction(campaign: PromoItem) {
  const supabase = await createClient();
  const current = await getPromotionCampaignsAction();

  if (!campaign.title?.trim()) {
    throw new Error('Vui lòng nhập tên chương trình khuyến mãi.');
  }

  const normalized: PromoItem = {
    ...campaign,
    id: campaign.id || `promo-${Date.now()}`,
    title: campaign.title.trim(),
    tag: (campaign.tag || 'ƯU ĐÃI').trim().toUpperCase(),
    discountText: (campaign.discountText || 'Giảm sốc').trim(),
    validUntil: (campaign.validUntil || '31/12/2026').trim(),
    image:
      campaign.image?.trim() ||
      'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=1200&q=80',
    couponCode: campaign.couponCode?.trim().toUpperCase() || undefined,
    description: campaign.description?.trim() || 'Chương trình ưu đãi đặc quyền tại PCHub.',
    is_active: campaign.is_active ?? true,
  };

  const existsIdx = current.findIndex((item) => item.id === normalized.id);
  const updated =
    existsIdx >= 0
      ? current.map((item) => (item.id === normalized.id ? normalized : item))
      : [normalized, ...current];

  const { error } = await supabase.from('settings').upsert(
    {
      key: PROMOTIONS_SETTINGS_KEY,
      value: updated,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );

  if (error) throw new Error(error.message);

  revalidatePath('/admin/promotions');
  revalidatePath('/khuyen-mai');
  return { success: true, item: normalized };
}

export async function deletePromotionCampaignAction(id: string) {
  const supabase = await createClient();
  const current = await getPromotionCampaignsAction();
  const updated = current.filter((item) => item.id !== id);

  const { error } = await supabase.from('settings').upsert(
    {
      key: PROMOTIONS_SETTINGS_KEY,
      value: updated,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );

  if (error) throw new Error(error.message);

  revalidatePath('/admin/promotions');
  revalidatePath('/khuyen-mai');
  return { success: true };
}
