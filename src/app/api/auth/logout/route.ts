import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {}

  const response = NextResponse.json({ success: true });

  response.cookies.set('pchub-user', '', { path: '/', maxAge: 0 });
  response.cookies.set('pchub-token', '', { path: '/', maxAge: 0 });
  response.cookies.set('nks_token', '', { path: '/', maxAge: 0 });

  return response;
}
