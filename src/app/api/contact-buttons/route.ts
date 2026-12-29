import { NextResponse } from 'next/server';
import { CONTACT_CONFIG, ContactButton, DEFAULT_CONTACT_SETTINGS, ContactSettings } from '@/lib/contactConfig';
import { createClient } from '@/lib/supabase/server';
import { getStoreContactInfo } from '@/lib/runtime-settings';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

let runtimeButtons: ContactButton[] = [...CONTACT_CONFIG.buttons];
let runtimeSettings: ContactSettings = { ...DEFAULT_CONTACT_SETTINGS };

function digitsOnly(str: string): string {
  return (str || '').replace(/[^\d+]/g, '');
}

export async function GET() {
  try {
    const [contact, supabase] = await Promise.all([
      getStoreContactInfo(),
      createClient(),
    ]);

    let buttons = [...runtimeButtons];
    let settings = { ...runtimeSettings };

    try {
      const { data: dbSetting } = await supabase
        .from('settings')
        .select('value')
        .eq('key', 'contact_buttons')
        .maybeSingle();

      if (dbSetting?.value) {
        const val = typeof dbSetting.value === 'string' ? JSON.parse(dbSetting.value) : dbSetting.value;
        if (Array.isArray(val.buttons)) buttons = val.buttons;
        if (val.settings) settings = { ...settings, ...val.settings };
      }
    } catch {}

    const hotlineDigits = digitsOnly(contact.hotline) || CONTACT_CONFIG.hotline;
    const zaloDigits = digitsOnly(contact.zalo) || CONTACT_CONFIG.zalo;

    // Sync phone and zalo buttons with saved store contact settings
    buttons = buttons.map((b) => {
      if (b.type === 'phone') {
        return {
          ...b,
          value: hotlineDigits,
          sublabel: contact.hotline,
          href: `tel:${hotlineDigits}`,
        };
      }
      if (b.type === 'zalo') {
        return {
          ...b,
          value: zaloDigits,
          sublabel: contact.zalo,
          href: `https://zalo.me/${zaloDigits}`,
        };
      }
      return b;
    });

    return NextResponse.json(
      {
        success: true,
        buttons,
        hotline: hotlineDigits,
        hotlineDisplay: contact.hotline,
        zalo: contact.zalo,
        zaloDigits,
        email: contact.email,
        address: contact.address,
        opening_hours: contact.opening_hours,
        facebook_url: contact.facebook_url,
        tiktok_url: contact.tiktok_url,
        youtube_url: contact.youtube_url,
        settings,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch {
    return NextResponse.json({
      success: true,
      buttons: runtimeButtons,
      hotline: CONTACT_CONFIG.hotline,
      hotlineDisplay: CONTACT_CONFIG.hotlineDisplay,
      zalo: CONTACT_CONFIG.zalo,
      zaloDigits: digitsOnly(CONTACT_CONFIG.zalo),
      email: CONTACT_CONFIG.email,
      address: CONTACT_CONFIG.address,
      opening_hours: CONTACT_CONFIG.workingHours,
      facebook_url: 'https://facebook.com/pchub.vn',
      tiktok_url: 'https://tiktok.com/@pchub.vn',
      youtube_url: 'https://youtube.com/@pchub-vn',
      settings: runtimeSettings,
    });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { buttons, hotline, zalo, address, settings } = body;

    if (Array.isArray(buttons)) {
      runtimeButtons = buttons;
    }
    if (settings && typeof settings === 'object') {
      runtimeSettings = { ...runtimeSettings, ...settings };
    }

    try {
      const supabase = await createClient();
      await supabase.from('settings').upsert({
        key: 'contact_buttons',
        value: {
          buttons: runtimeButtons,
          hotline,
          zalo,
          address,
          settings: runtimeSettings,
        },
        description: 'Cấu hình các nút liên hệ nổi',
      });
    } catch (dbErr) {
      console.warn('Lưu settings Supabase warning:', dbErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Cập nhật cấu hình nút liên hệ thành công!',
      buttons: runtimeButtons,
      settings: runtimeSettings,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Có lỗi xảy ra' },
      { status: 500 }
    );
  }
}
