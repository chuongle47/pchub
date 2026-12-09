import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const DEFAULT_SUPABASE_URL = 'https://nlalyoyazlgsimzudtxw.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5sYWx5b3lhemxnc2ltenVkdHh3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgzMjI3MTEsImV4cCI6MjEwMzg5ODcxMX0.u1XILt3xFd3FM9ZZhRRz6b2G0ckGOYabwumjDEC9F08';

export async function GET(request: Request) {
  const directClientId = (process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim();
  const directClientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  const directGoogleEnabled = Boolean(directClientId && directClientSecret);

  const proto = request.headers.get('x-forwarded-proto') || 'https';
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || new URL(request.url).host;
  const origin = `${host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : proto}://${host}`;

  let supabaseGoogleEnabled = false;
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseKey },
      cache: 'no-store',
    });

    if (res.ok) {
      const data = await res.json();
      supabaseGoogleEnabled = Boolean(data?.external?.google);
    }
  } catch {}

  if (directGoogleEnabled) {
    return NextResponse.json({
      googleEnabled: true,
      mode: 'direct',
      redirectUri: `${origin}/auth/callback`,
    });
  }

  if (supabaseGoogleEnabled) {
    return NextResponse.json({
      googleEnabled: true,
      mode: 'supabase',
      redirectUri: `${origin}/auth/callback`,
    });
  }

  return NextResponse.json({
    googleEnabled: false,
    mode: 'none',
    redirectUri: `${origin}/auth/callback`,
  });
}
