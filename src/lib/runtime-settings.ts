import { CONTACT_CONFIG } from '@/lib/contactConfig';

export interface RuntimeApiKeys {
  gemini_api_key: string;
  resend_api_key: string;
  vnp_tmn_code: string;
  vnp_hash_secret: string;
  vnp_url: string;
}

export interface StoreContactInfo {
  hotline: string;
  zalo: string;
  email: string;
  address: string;
  opening_hours: string;
  facebook_url: string;
  tiktok_url: string;
  youtube_url: string;
}

const CACHE_TTL_MS = 15_000;

let cachedApiKeys: { data: RuntimeApiKeys; fetchedAt: number } | null = null;
let cachedContact: { data: StoreContactInfo; fetchedAt: number } | null = null;

export function invalidateRuntimeSettingsCache() {
  cachedApiKeys = null;
  cachedContact = null;
}

export function getEnvApiKeysFallback(): RuntimeApiKeys {
  return {
    gemini_api_key: (process.env.GEMINI_API_KEY || '').trim(),
    resend_api_key: (process.env.RESEND_API_KEY || '').trim(),
    vnp_tmn_code: (process.env.VNP_TMN_CODE || '').trim(),
    vnp_hash_secret: (process.env.VNP_HASH_SECRET || '').trim(),
    vnp_url: (process.env.VNP_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html').trim(),
  };
}

export async function getRuntimeApiKeys(): Promise<RuntimeApiKeys> {
  if (cachedApiKeys && Date.now() - cachedApiKeys.fetchedAt < CACHE_TTL_MS) {
    return cachedApiKeys.data;
  }

  const envFallback = getEnvApiKeysFallback();

  // If Supabase env is not configured (e.g. offline unit tests), return env fallback immediately
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return envFallback;
  }

  try {
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const supabase = createAdminClient();
    const { data: row } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'api_keys')
      .maybeSingle();

    const raw = (row?.value && typeof row.value === 'object' ? row.value : {}) as Partial<RuntimeApiKeys>;

    const merged: RuntimeApiKeys = {
      gemini_api_key: (raw.gemini_api_key || '').trim() || envFallback.gemini_api_key,
      resend_api_key: (raw.resend_api_key || '').trim() || envFallback.resend_api_key,
      vnp_tmn_code: (raw.vnp_tmn_code || '').trim() || envFallback.vnp_tmn_code,
      vnp_hash_secret: (raw.vnp_hash_secret || '').trim() || envFallback.vnp_hash_secret,
      vnp_url: (raw.vnp_url || '').trim() || envFallback.vnp_url,
    };

    cachedApiKeys = { data: merged, fetchedAt: Date.now() };
    return merged;
  } catch {
    return envFallback;
  }
}

export function getDefaultContactInfo(): StoreContactInfo {
  return {
    hotline: CONTACT_CONFIG.hotlineDisplay,
    zalo: CONTACT_CONFIG.zalo,
    email: CONTACT_CONFIG.email,
    address: CONTACT_CONFIG.address,
    opening_hours: CONTACT_CONFIG.workingHours,
    facebook_url: 'https://facebook.com/pchub.vn',
    tiktok_url: 'https://tiktok.com/@pchub.vn',
    youtube_url: 'https://youtube.com/@pchub-vn',
  };
}

export async function getStoreContactInfo(): Promise<StoreContactInfo> {
  if (cachedContact && Date.now() - cachedContact.fetchedAt < CACHE_TTL_MS) {
    return cachedContact.data;
  }

  const defaults = getDefaultContactInfo();

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return defaults;
  }

  try {
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const supabase = createAdminClient();
    const { data: row } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'general')
      .maybeSingle();

    const raw = (row?.value && typeof row.value === 'object' ? row.value : {}) as Record<string, any>;

    const merged: StoreContactInfo = {
      hotline: String(raw.hotline || '').trim() || defaults.hotline,
      zalo: String(raw.zalo || '').trim() || defaults.zalo,
      email: String(raw.email || '').trim() || defaults.email,
      address: String(raw.address || '').trim() || defaults.address,
      opening_hours: String(raw.opening_hours || '').trim() || defaults.opening_hours,
      facebook_url: String(raw.facebook_url || '').trim() || defaults.facebook_url,
      tiktok_url: String(raw.tiktok_url || '').trim() || defaults.tiktok_url,
      youtube_url: String(raw.youtube_url || '').trim() || defaults.youtube_url,
    };

    cachedContact = { data: merged, fetchedAt: Date.now() };
    return merged;
  } catch {
    return defaults;
  }
}
