import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isStaff, type UserRole } from '../permissions';

const DEFAULT_SUPABASE_URL = 'https://nlalyoyazlgsimzudtxw.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5sYWx5b3lhemxnc2ltenVkdHh3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgzMjI3MTEsImV4cCI6MjEwMzg5ODcxMX0.u1XILt3xFd3FM9ZZhRRz6b2G0ckGOYabwumjDEC9F08';

export async function updateSession(request: NextRequest) {
  // Evict oversized legacy cookies (e.g., base64 avatars saved in cookies/JWT) before headers exceed Vercel's 32KB cap
  const allCookies = request.cookies.getAll();
  const oversizedSet = new Set<string>();
  let sbCookieTotalLen = 0;
  const sbCookieNames: string[] = [];

  for (const c of allCookies) {
    if (
      (c.name === 'pchub-user' || c.name === 'pchub-token' || c.name === 'nks_token') &&
      c.value.length > 2048
    ) {
      oversizedSet.add(c.name);
    }
    if (c.name.startsWith('sb-')) {
      sbCookieTotalLen += c.name.length + c.value.length;
      sbCookieNames.push(c.name);
    }
  }

  if (sbCookieTotalLen > 12288) {
    for (const name of sbCookieNames) oversizedSet.add(name);
  }

  const sanitizedHeaders = new Headers(request.headers);
  if (oversizedSet.size > 0) {
    for (const name of oversizedSet) {
      request.cookies.delete(name);
    }
    const remainingCookieHeader = request.cookies
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join('; ');
    if (remainingCookieHeader) {
      sanitizedHeaders.set('cookie', remainingCookieHeader);
    } else {
      sanitizedHeaders.delete('cookie');
    }
  }

  let response = NextResponse.next({
    request: {
      headers: sanitizedHeaders,
    },
  });

  const applyEvictions = (res: NextResponse) => {
    if (oversizedSet.size > 0) {
      for (const name of oversizedSet) {
        res.cookies.set(name, '', { path: '/', maxAge: 0 });
      }
    }
    return res;
  };

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          if (value && value.length <= 4096) {
            request.cookies.set(name, value);
          }
        });
        const nextHeaders = new Headers(sanitizedHeaders);
        const cookieStr = request.cookies
          .getAll()
          .map((c) => `${c.name}=${c.value}`)
          .join('; ');
        if (cookieStr) nextHeaders.set('cookie', cookieStr);
        response = NextResponse.next({
          request: { headers: nextHeaders },
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          if (!value || value.length <= 4096) {
            response.cookies.set(name, value, options);
          }
        });
      },
    },
  });

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {}

  const { pathname } = request.nextUrl;

  // 1. ADMIN ROUTES PROTECTION
  if (pathname.startsWith('/admin')) {
    const isLoginPage = pathname === '/admin/login';

    // Check pchub_admin_session cookie
    const adminSessionCookie = request.cookies.get('pchub_admin_session')?.value;
    let adminSessionRole: UserRole | null = null;
    if (adminSessionCookie) {
      try {
        let rawVal = adminSessionCookie;
        try {
          rawVal = decodeURIComponent(rawVal);
        } catch {}
        const parsed = JSON.parse(rawVal);
        if (parsed?.role && isStaff(parsed.role)) {
          adminSessionRole = parsed.role;
        }
      } catch {}
    }

    let isStaffUser = Boolean(adminSessionRole);

    if (!isStaffUser && user) {
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();
        const userRole = (profile?.role as UserRole) || 'customer';
        if (isStaff(userRole)) {
          isStaffUser = true;
        }
      } catch {}
    }

    if (!isStaffUser) {
      if (!isLoginPage) {
        const loginUrl = new URL('/admin/login', request.url);
        loginUrl.searchParams.set('next', pathname);
        return applyEvictions(NextResponse.redirect(loginUrl));
      }
      return applyEvictions(response);
    }

    // Already staff, accessing login page -> redirect to /admin
    if (isLoginPage) {
      return applyEvictions(NextResponse.redirect(new URL('/admin', request.url)));
    }

    return applyEvictions(response);
  }

  // 2. STOREFRONT PROTECTED ROUTES (/tai-khoan)
  const nksToken = request.cookies.get('nks_token')?.value;
  const pchubToken = request.cookies.get('pchub-token')?.value;
  const isAuthenticated = Boolean(user || nksToken || pchubToken);

  const storefrontAuthRoutes = ['/login', '/register', '/dang-nhap', '/dang-ky', '/forgot-password'];
  if (storefrontAuthRoutes.some((route) => pathname.startsWith(route)) && isAuthenticated) {
    return applyEvictions(NextResponse.redirect(new URL('/tai-khoan', request.url)));
  }

  if (pathname.startsWith('/tai-khoan') && !isAuthenticated) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return applyEvictions(NextResponse.redirect(loginUrl));
  }

  // 3. CHECKOUT ROUTES PROTECTION (/thanh-toan requires login)
  if (pathname.startsWith('/thanh-toan') && !isAuthenticated) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    loginUrl.searchParams.set('reason', 'checkout_login_required');
    return applyEvictions(NextResponse.redirect(loginUrl));
  }

  return applyEvictions(response);
}
