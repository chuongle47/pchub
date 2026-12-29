'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { invalidateRuntimeSettingsCache } from '@/lib/runtime-settings';
import { revalidatePath } from 'next/cache';

export interface ContactSettingsData {
  hotline: string;
  zalo: string;
  email: string;
  address: string;
  opening_hours: string;
  facebook_url?: string;
  tiktok_url?: string;
  youtube_url?: string;
}

export interface ApiKeysSettingsData {
  gemini_api_key: string;
  resend_api_key: string;
  vnp_tmn_code: string;
  vnp_hash_secret: string;
  vnp_url: string;
}

function maskSecret(val?: string): string {
  const clean = (val || '').trim();
  if (!clean) return '(trống)';
  if (clean.length <= 8) return '••••••••';
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

export async function updateContactSettingsAction(data: ContactSettingsData) {
  const supabase = createAdminClient();

  const { data: existingRow } = await supabase
    .from('settings')
    .select('value')
    .eq('key', 'general')
    .maybeSingle();

  const existingValue =
    existingRow?.value && typeof existingRow.value === 'object'
      ? (existingRow.value as Record<string, any>)
      : {};

  const cleaned: ContactSettingsData = {
    hotline: (data.hotline || '').trim(),
    zalo: (data.zalo || '').trim(),
    email: (data.email || '').trim(),
    address: (data.address || '').trim(),
    opening_hours: (data.opening_hours || '').trim(),
    facebook_url: (data.facebook_url || '').trim(),
    tiktok_url: (data.tiktok_url || '').trim(),
    youtube_url: (data.youtube_url || '').trim(),
  };

  if (!cleaned.hotline || !cleaned.email || !cleaned.address) {
    throw new Error('Vui lòng nhập đầy đủ Hotline, Email và Địa chỉ Showroom.');
  }

  const nextValue = {
    ...existingValue,
    ...cleaned,
  };

  const { error } = await supabase.from('settings').upsert({
    key: 'general',
    value: nextValue,
    description: 'Thông tin liên hệ cửa hàng & kênh mạng xã hội',
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);

  invalidateRuntimeSettingsCache();

  try {
    await supabase.from('audit_logs').insert({
      actor_id: null,
      action: 'UPDATE_CONTACT_SETTINGS',
      entity: 'settings',
      entity_id: 'general',
      diff: cleaned,
    });
  } catch {}

  revalidatePath('/admin/settings');
  revalidatePath('/');
  revalidatePath('/lien-he');
  revalidatePath('/support');
  return { success: true };
}

export async function updateApiKeysSettingsAction(data: ApiKeysSettingsData) {
  const supabase = createAdminClient();

  const cleaned: ApiKeysSettingsData = {
    gemini_api_key: (data.gemini_api_key || '').trim(),
    resend_api_key: (data.resend_api_key || '').trim(),
    vnp_tmn_code: (data.vnp_tmn_code || '').trim(),
    vnp_hash_secret: (data.vnp_hash_secret || '').trim(),
    vnp_url: (data.vnp_url || '').trim() || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  };

  const { error } = await supabase.from('settings').upsert({
    key: 'api_keys',
    value: cleaned,
    description: 'Cấu hình khóa API tích hợp hệ thống (Gemini AI, Email, Thanh toán)',
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);

  invalidateRuntimeSettingsCache();

  try {
    await supabase.from('audit_logs').insert({
      actor_id: null,
      action: 'UPDATE_API_KEYS',
      entity: 'settings',
      entity_id: 'api_keys',
      diff: {
        gemini_api_key: maskSecret(cleaned.gemini_api_key),
        resend_api_key: maskSecret(cleaned.resend_api_key),
        vnp_tmn_code: cleaned.vnp_tmn_code ? maskSecret(cleaned.vnp_tmn_code) : '(trống)',
        vnp_hash_secret: maskSecret(cleaned.vnp_hash_secret),
        vnp_url: cleaned.vnp_url,
      },
    });
  } catch {}

  revalidatePath('/admin/settings');
  return { success: true };
}

export async function testGeminiApiKeyAction(rawKey?: string): Promise<{
  ok: boolean;
  message: string;
  model?: string;
}> {
  const apiKey = (rawKey || '').trim() || (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      message: 'Chưa có Gemini API Key để kiểm tra. Vui lòng nhập khóa API trước.',
    };
  }

  const candidateModels = [
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-3.1-flash-lite-preview',
    'gemini-flash-lite-latest',
  ];

  let lastStatus = 0;
  let lastDetail = '';

  for (const model of candidateModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Trả lời đúng 1 từ: OK' }] }],
          generationConfig: { maxOutputTokens: 16, temperature: 0 },
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (res.ok) {
        return {
          ok: true,
          model,
          message: `Kết nối Gemini API thành công (model: ${model}).`,
        };
      }

      lastStatus = res.status;
      const bodyText = await res.text();
      lastDetail = bodyText.slice(0, 180);

      if (res.status === 400 || res.status === 401 || res.status === 403) {
        return {
          ok: false,
          message: `API Key không hợp lệ hoặc bị từ chối quyền truy cập (HTTP ${res.status}).`,
        };
      }
      if (res.status === 429) {
        return {
          ok: false,
          message: `API Key hợp lệ nhưng đã vượt hạn mức/quota miễn phí (HTTP 429).`,
        };
      }
    } catch (err: any) {
      lastDetail = err?.message || 'Lỗi kết nối mạng';
    }
  }

  return {
    ok: false,
    message: `Không thể kết nối tới Gemini API${lastStatus ? ` (HTTP ${lastStatus})` : ''}. ${lastDetail}`.trim(),
  };
}

export async function clearOldAuditLogsAction(olderThanDays: number = 90) {
  const supabase = createAdminClient();
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await supabase.from('audit_logs').delete().lt('created_at', cutoff);
  if (error) throw new Error(error.message);

  revalidatePath('/admin/audit-logs');
  return { success: true };
}
