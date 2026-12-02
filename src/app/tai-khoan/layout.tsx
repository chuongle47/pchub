import { redirect } from 'next/navigation';
import { getCurrentUser, normalizeUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import AccountSidebar from '@/components/account/AccountSidebar';

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  let user = await getCurrentUser();
  if (!user) {
    try {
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
        });
      }
    } catch {}
  }
  if (!user) redirect('/login?next=/tai-khoan');
  
  // Extract NKS user data if available
  const nksUser = (user as any).user || user;
  const avatarUrl = nksUser?.avatar || null;
  const userName = nksUser?.name || user?.name || 'Khách hàng';
  const userEmail = nksUser?.email || user?.email || '';
  
  return (
    <div className="account-shell">
      <div className="account-layout">
        <AccountSidebar userName={userName} userEmail={userEmail} avatarUrl={avatarUrl} />
        <main className="account-content">{children}</main>
      </div>
    </div>
  );
}