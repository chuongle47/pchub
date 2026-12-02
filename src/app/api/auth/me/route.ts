import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, normalizeUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * GET /api/auth/me
 * Returns current authenticated user or 401 if not authenticated
 */
export async function GET(req: NextRequest) {
  try {
    let user = await getCurrentUser();

    if (!user) {
      const supabase = await createClient();
      const { data: authData } = await supabase.auth.getUser();
      if (authData?.user) {
        const u = authData.user;
        const admin = createAdminClient();
        const { data: prof } = await admin
          .from('profiles')
          .select('full_name, phone, avatar_url, role')
          .eq('id', u.id)
          .maybeSingle();

        user = normalizeUser({
          id: u.id,
          email: u.email,
          name: prof?.full_name || u.user_metadata?.full_name || u.email?.split('@')[0],
          phone: prof?.phone || u.user_metadata?.phone,
          avatar: prof?.avatar_url || u.user_metadata?.avatar_url,
          role: prof?.role || 'customer',
          dob: u.user_metadata?.dob,
          gender: u.user_metadata?.gender,
        });
      }
    }

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error('Auth check error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
