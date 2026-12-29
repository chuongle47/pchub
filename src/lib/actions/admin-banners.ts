'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';
import { DEFAULT_HOME_BANNERS, type HomeBannerItem } from '@/lib/banners-data';

const HOME_BANNERS_SETTINGS_KEY = 'home_hero_banners';

export async function getHomeBannersAction(): Promise<HomeBannerItem[]> {
  try {
    const supabase = createAdminClient();
    const { data } = await supabase
      .from('settings')
      .select('value')
      .eq('key', HOME_BANNERS_SETTINGS_KEY)
      .maybeSingle();

    if (data?.value && Array.isArray(data.value) && data.value.length > 0) {
      return [...(data.value as HomeBannerItem[])].sort(
        (a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0)
      );
    }
  } catch (err) {
    console.warn('getHomeBannersAction fallback:', err);
  }
  return DEFAULT_HOME_BANNERS;
}

async function persistBanners(list: HomeBannerItem[]) {
  const supabase = createAdminClient();
  const normalized = list.map((b, idx) => ({
    ...b,
    sort_order: idx + 1,
  }));

  const { error } = await supabase.from('settings').upsert(
    {
      key: HOME_BANNERS_SETTINGS_KEY,
      value: normalized,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );

  if (error) throw new Error(error.message);

  revalidatePath('/');
  revalidatePath('/admin/banners');
  revalidatePath('/admin/promotions');
  return normalized;
}

export async function saveHomeBannerAction(banner: Partial<HomeBannerItem>) {
  if (!banner.titleLine1?.trim()) {
    throw new Error('Vui lòng nhập tiêu đề chính (dòng 1) cho banner.');
  }

  const current = await getHomeBannersAction();
  const isExisting = Boolean(banner.id && current.some((b) => b.id === banner.id));

  const item: HomeBannerItem = {
    id: banner.id?.trim() || `banner-${Date.now()}`,
    titleLine1: banner.titleLine1.trim(),
    titleLine2: (banner.titleLine2 || '').trim(),
    subtitle: (banner.subtitle || '').trim(),
    imageUrl: (banner.imageUrl || '/images/hero-pc.jpg').trim(),
    primaryCtaText: (banner.primaryCtaText || 'Xem ngay').trim(),
    primaryCtaLink: (banner.primaryCtaLink || '/search').trim(),
    secondaryCtaText: (banner.secondaryCtaText || '').trim(),
    secondaryCtaAction: banner.secondaryCtaAction === 'link' ? 'link' : 'ai-chat',
    secondaryCtaLink: (banner.secondaryCtaLink || '').trim(),
    bgGradient:
      banner.bgGradient?.trim() || 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #1d4ed8 100%)',
    is_active: banner.is_active ?? true,
    sort_order: Number(banner.sort_order || current.length + 1),
  };

  const nextList = isExisting
    ? current.map((b) => (b.id === item.id ? item : b))
    : [...current, item];

  const saved = await persistBanners(nextList);
  return { success: true, banners: saved };
}

export async function toggleHomeBannerAction(id: string, is_active: boolean) {
  const current = await getHomeBannersAction();
  const nextList = current.map((b) => (b.id === id ? { ...b, is_active } : b));
  const saved = await persistBanners(nextList);
  return { success: true, banners: saved };
}

export async function moveHomeBannerAction(id: string, direction: 'up' | 'down') {
  const current = await getHomeBannersAction();
  const idx = current.findIndex((b) => b.id === id);
  if (idx < 0) return { success: false, banners: current };
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= current.length) return { success: true, banners: current };

  const copy = [...current];
  [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
  const saved = await persistBanners(copy);
  return { success: true, banners: saved };
}

export async function deleteHomeBannerAction(id: string) {
  const current = await getHomeBannersAction();
  const remaining = current.filter((b) => b.id !== id);
  const saved = await persistBanners(remaining.length > 0 ? remaining : DEFAULT_HOME_BANNERS);
  return { success: true, banners: saved };
}
