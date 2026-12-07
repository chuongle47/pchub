import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') || '/tai-khoan';

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const user = data.user;
      const fullName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'Khách hàng PCHub';

      // Ensure profile exists in profiles table
      try {
        const admin = createAdminClient();
        await admin.from('profiles').upsert(
          {
            id: user.id,
            email: user.email,
            full_name: fullName,
            avatar_url: user.user_metadata?.avatar_url || null,
            role: 'customer',
          },
          { onConflict: 'id' }
        );
      } catch {}

      const rawAvatar = user.user_metadata?.avatar_url || '';
      const safeAvatar =
        typeof rawAvatar === 'string' && !rawAvatar.startsWith('data:') && rawAvatar.length <= 500
          ? rawAvatar
          : '';

      const normalized = {
        id: user.id,
        email: user.email || '',
        name: fullName,
        ...(safeAvatar ? { avatar: safeAvatar } : {}),
        role: 'customer',
      };

      const safeNext = next.startsWith('/') ? next : '/tai-khoan';
      const redirectUrl = `${origin}${safeNext}`;
      const response = NextResponse.redirect(redirectUrl);

      // For password recovery flow, keep only the Supabase recovery session cookies until password update completes
      if (!safeNext.startsWith('/reset-password')) {
        response.cookies.set('pchub-user', encodeURIComponent(JSON.stringify(normalized)), {
          path: '/',
          maxAge: 2592000,
          sameSite: 'lax',
        });

        if (data.session?.access_token) {
          response.cookies.set('pchub-token', data.session.access_token, {
            path: '/',
            maxAge: 2592000,
            sameSite: 'lax',
          });
        }
      }

      return response;
    }
  }

  return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
}
