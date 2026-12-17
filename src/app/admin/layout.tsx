import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminShell } from '@/components/admin/AdminShell';

export const metadata: Metadata = {
  title: 'PCHub Admin Dashboard',
  description: 'Hệ thống quản trị bán lẻ linh kiện máy tính và build PC PCHub',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let profile = null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, avatar_url')
        .eq('id', user.id)
        .single();
      profile = data;
    }
  } catch {}

  if (!profile) {
    const cookieStore = await cookies();
    const adminSessionCookie = cookieStore.get('pchub_admin_session')?.value;
    if (adminSessionCookie) {
      try {
        let rawVal = adminSessionCookie;
        try {
          rawVal = decodeURIComponent(rawVal);
        } catch {}
        const session = JSON.parse(rawVal);
        profile = {
          id: session.id || 'admin-root',
          email: session.email || 'admin@pchub.vn',
          full_name: session.full_name || 'Lê Văn Chương',
          role: session.role || 'Super Admin',
          avatar_url: session.avatar_url || null,
        };
      } catch {}
    }
  }

  if (!profile) {
    profile = {
      id: 'admin-super',
      email: 'chuong.le@pchub.vn',
      full_name: 'Lê Văn Chương',
      role: 'Super Admin',
      avatar_url: null,
    };
  }

  let badgeCounts = { orders: 0, quotes: 0, reviews: 0 };
  try {
    const adminDb = await createAdminClient();
    const [ordersRes, quotesRes, reviewsRes] = await Promise.all([
      adminDb.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      adminDb.from('quotes').select('id', { count: 'exact', head: true }).eq('status', 'new'),
      adminDb.from('reviews').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    ]);
    badgeCounts = {
      orders: ordersRes.count || 0,
      quotes: quotesRes.count || 0,
      reviews: reviewsRes.count || 0,
    };
  } catch {}

  return (
    <AdminShell userProfile={profile} badgeCounts={badgeCounts}>
      {children}
    </AdminShell>
  );
}
