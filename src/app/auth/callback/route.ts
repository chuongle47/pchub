import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const DEFAULT_SUPABASE_URL = 'https://nlalyoyazlgsimzudtxw.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5sYWx5b3lhemxnc2ltenVkdHh3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgzMjI3MTEsImV4cCI6MjEwMzg5ODcxMX0.u1XILt3xFd3FM9ZZhRRz6b2G0ckGOYabwumjDEC9F08';

function getRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || url.host;
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const proto = isLocal ? 'http' : request.headers.get('x-forwarded-proto') || url.protocol.replace(':', '') || 'https';
  return `${proto}://${host}`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const { searchParams } = url;
  const origin = getRequestOrigin(request);

  const oauthError = searchParams.get('error');
  const code = searchParams.get('code');
  const state = searchParams.get('state') || '';
  const nextParam = searchParams.get('next') || '/tai-khoan';

  // =========================================================================
  // 1. DIRECT GOOGLE OAUTH 2.0 CALLBACK (state starts with "gdirect_")
  // =========================================================================
  if (state.startsWith('gdirect_') || (oauthError && !code)) {
    const cookieStore = await cookies();
    const stateCookieRaw = cookieStore.get('pchub_google_oauth_state')?.value;

    const failRedirect = (errCode: string) => {
      const res = NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(errCode)}`);
      res.cookies.set('pchub_google_oauth_state', '', { path: '/', maxAge: 0 });
      return res;
    };

    if (oauthError) {
      return failRedirect(oauthError === 'access_denied' ? 'google_cancelled' : oauthError);
    }

    if (!code || !stateCookieRaw) {
      return failRedirect('oauth_state_expired');
    }

    let savedState = '';
    let savedNext = '/tai-khoan';
    let savedRedirectUri = `${origin}${url.pathname}`;
    try {
      const parsed = JSON.parse(stateCookieRaw);
      savedState = parsed?.state || '';
      if (typeof parsed?.next === 'string' && parsed.next.startsWith('/')) {
        savedNext = parsed.next;
      }
      if (typeof parsed?.redirectUri === 'string' && parsed.redirectUri) {
        savedRedirectUri = parsed.redirectUri;
      }
    } catch {
      return failRedirect('oauth_state_invalid');
    }

    if (!savedState || savedState !== state) {
      return failRedirect('oauth_state_mismatch');
    }

    const clientId = (process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim();
    const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
    if (!clientId || !clientSecret) {
      return failRedirect('google_not_configured');
    }

    try {
      // Exchange authorization code for Google tokens
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: savedRedirectUri,
          grant_type: 'authorization_code',
        }).toString(),
        cache: 'no-store',
      });

      const tokenJson = await tokenRes.json();
      if (!tokenRes.ok || !tokenJson?.access_token) {
        console.error('Google token exchange failed:', tokenJson);
        return failRedirect(tokenJson?.error || 'google_token_failed');
      }

      // Fetch verified Google user info
      const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        cache: 'no-store',
      });
      const gUser = await userInfoRes.json();
      const email = String(gUser?.email || '').trim().toLowerCase();

      if (!userInfoRes.ok || !email || gUser?.email_verified === false) {
        return failRedirect('google_email_unverified');
      }

      const googleName = String(gUser?.name || email.split('@')[0] || 'Khách hàng PCHub').trim();
      const googlePicture =
        typeof gUser?.picture === 'string' && gUser.picture.length <= 500 ? gUser.picture : null;

      const admin = createAdminClient();

      // Check existing profile by email
      const { data: existingProfile } = await admin
        .from('profiles')
        .select('id, full_name, phone, avatar_url, role')
        .ilike('email', email)
        .maybeSingle();

      // Ensure user exists in Supabase Auth & mint a genuine one-time session hash
      let linkRes = await admin.auth.admin.generateLink({
        type: 'magiclink',
        email,
      });

      if (linkRes.error || !linkRes.data?.properties?.hashed_token) {
        // User does not exist in auth.users yet -> create user first
        const { error: createErr } = await admin.auth.admin.createUser({
          email,
          email_confirm: true,
          user_metadata: {
            full_name: googleName,
            name: googleName,
            ...(googlePicture ? { avatar_url: googlePicture } : {}),
            provider: 'google',
            google_sub: gUser?.sub || '',
          },
        });

        if (createErr) {
          console.error('Supabase createUser for Google login failed:', createErr);
          return failRedirect('supabase_user_create_failed');
        }

        linkRes = await admin.auth.admin.generateLink({
          type: 'magiclink',
          email,
        });
      }

      const hashedToken = linkRes.data?.properties?.hashed_token;
      const authUser = linkRes.data?.user;

      if (!hashedToken || !authUser?.id) {
        console.error('Supabase generateLink failed:', linkRes.error);
        return failRedirect('supabase_session_failed');
      }

      // Check if account is locked by Admin
      const { data: blockedSetting } = await admin
        .from('settings')
        .select('value')
        .eq('key', 'blocked_users')
        .maybeSingle();
      if (Array.isArray(blockedSetting?.value) && blockedSetting.value.includes(authUser.id)) {
        return failRedirect('account_locked');
      }

      const finalName = existingProfile?.full_name || googleName;
      const finalAvatar = existingProfile?.avatar_url || googlePicture || null;
      const finalRole = existingProfile?.role || 'customer';

      // Upsert profiles table
      await admin.from('profiles').upsert(
        {
          id: authUser.id,
          email,
          full_name: finalName,
          avatar_url: finalAvatar,
          role: finalRole,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );

      // Prepare redirect response & bind @supabase/ssr cookies directly onto it
      const redirectResponse = NextResponse.redirect(`${origin}${savedNext}`);
      redirectResponse.cookies.set('pchub_google_oauth_state', '', { path: '/', maxAge: 0 });

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

      const supabaseOnResponse = createServerClient(supabaseUrl, supabaseKey, {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              redirectResponse.cookies.set(name, value, options);
            });
          },
        },
      });

      const { data: verifiedData, error: verifyErr } = await supabaseOnResponse.auth.verifyOtp({
        type: 'magiclink',
        token_hash: hashedToken,
      });

      if (verifyErr) {
        console.error('Supabase verifyOtp failed:', verifyErr);
        return failRedirect('supabase_verify_failed');
      }

      const safeAvatar =
        typeof finalAvatar === 'string' && !finalAvatar.startsWith('data:') && finalAvatar.length <= 500
          ? finalAvatar
          : '';

      const normalized = {
        id: authUser.id,
        email,
        name: finalName,
        ...(safeAvatar ? { avatar: safeAvatar } : {}),
        role: finalRole,
      };

      redirectResponse.cookies.set('pchub-user', encodeURIComponent(JSON.stringify(normalized)), {
        path: '/',
        maxAge: 2592000,
        sameSite: 'lax',
      });

      if (verifiedData?.session?.access_token) {
        redirectResponse.cookies.set('pchub-token', verifiedData.session.access_token, {
          path: '/',
          maxAge: 2592000,
          sameSite: 'lax',
        });
      }

      return redirectResponse;
    } catch (err) {
      console.error('Google OAuth callback exception:', err);
      return failRedirect('oauth_failed');
    }
  }

  // =========================================================================
  // 2. SUPABASE PKCE AUTH CALLBACK (OAuth / Password Reset)
  // =========================================================================
  if (code) {
    const cookieStore = await cookies();
    const safeNext = nextParam.startsWith('/') ? nextParam : '/tai-khoan';
    const redirectResponse = NextResponse.redirect(`${origin}${safeNext}`);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            redirectResponse.cookies.set(name, value, options);
          });
        },
      },
    });

    // Fallback to standard server client if needed
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const user = data.user;
      const fullName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'Khách hàng PCHub';

      let existingRole = 'customer';
      try {
        const admin = createAdminClient();
        const { data: existingProf } = await admin
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();
        if (existingProf?.role) existingRole = existingProf.role;

        await admin.from('profiles').upsert(
          {
            id: user.id,
            email: user.email,
            full_name: fullName,
            avatar_url: user.user_metadata?.avatar_url || null,
            role: existingRole,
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
        role: existingRole,
      };

      if (!safeNext.startsWith('/reset-password')) {
        redirectResponse.cookies.set('pchub-user', encodeURIComponent(JSON.stringify(normalized)), {
          path: '/',
          maxAge: 2592000,
          sameSite: 'lax',
        });

        if (data.session?.access_token) {
          redirectResponse.cookies.set('pchub-token', data.session.access_token, {
            path: '/',
            maxAge: 2592000,
            sameSite: 'lax',
          });
        }
      } else {
        // Also persist recovery cookies in Next.js cookieStore for immediate SSR if needed
        try {
          const stdClient = await createClient();
          await stdClient.auth.getUser();
        } catch {}
      }

      return redirectResponse;
    }
  }

  return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
}
