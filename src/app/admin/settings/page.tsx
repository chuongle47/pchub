import React from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { SettingsManagement } from '@/components/admin/settings/SettingsManagement';
import { ContactSettingsData, ApiKeysSettingsData } from '@/lib/actions/admin-settings';
import { getDefaultContactInfo } from '@/lib/runtime-settings';

export const revalidate = 0;

export const metadata = {
  title: 'Cài đặt hệ thống | PCHub Admin',
};

export default async function AdminSettingsPage() {
  const supabase = createAdminClient();

  const { data: settingsData } = await supabase
    .from('settings')
    .select('key, value')
    .in('key', ['general', 'api_keys']);

  const generalRow = (settingsData || []).find((s) => s.key === 'general');
  const apiKeysRow = (settingsData || []).find((s) => s.key === 'api_keys');

  const defaultContact = getDefaultContactInfo();
  const generalVal =
    generalRow?.value && typeof generalRow.value === 'object'
      ? (generalRow.value as Record<string, any>)
      : {};

  const initialContact: ContactSettingsData = {
    hotline: String(generalVal.hotline || '').trim() || defaultContact.hotline,
    zalo: String(generalVal.zalo || '').trim() || defaultContact.zalo,
    email: String(generalVal.email || '').trim() || defaultContact.email,
    address: String(generalVal.address || '').trim() || defaultContact.address,
    opening_hours: String(generalVal.opening_hours || '').trim() || defaultContact.opening_hours,
    facebook_url: String(generalVal.facebook_url || '').trim() || defaultContact.facebook_url,
    tiktok_url: String(generalVal.tiktok_url || '').trim() || defaultContact.tiktok_url,
    youtube_url: String(generalVal.youtube_url || '').trim() || defaultContact.youtube_url,
  };

  const apiVal =
    apiKeysRow?.value && typeof apiKeysRow.value === 'object'
      ? (apiKeysRow.value as Record<string, any>)
      : {};

  const initialApiKeys: ApiKeysSettingsData = {
    gemini_api_key: String(apiVal.gemini_api_key || ''),
    resend_api_key: String(apiVal.resend_api_key || ''),
    vnp_tmn_code: String(apiVal.vnp_tmn_code || ''),
    vnp_hash_secret: String(apiVal.vnp_hash_secret || ''),
    vnp_url: String(apiVal.vnp_url || '') || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  };

  const envStatus = {
    hasEnvGemini: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    hasEnvResend: Boolean((process.env.RESEND_API_KEY || '').trim()),
    hasEnvVnpay: Boolean((process.env.VNP_TMN_CODE || '').trim() && (process.env.VNP_HASH_SECRET || '').trim()),
  };

  return (
    <SettingsManagement
      initialContact={initialContact}
      initialApiKeys={initialApiKeys}
      envStatus={envStatus}
    />
  );
}
