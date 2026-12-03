'use server';

import { cookies } from 'next/headers';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isStaff, type UserRole } from '@/lib/permissions';
import { revalidatePath } from 'next/cache';

async function verifyStaffAccess() {
  const cookieStore = await cookies();
  const adminCookie = cookieStore.get('pchub_admin_session')?.value;
  if (adminCookie) {
    try {
      let raw = adminCookie;
      try {
        raw = decodeURIComponent(raw);
      } catch {}
      const parsed = JSON.parse(raw);
      if (parsed?.role && isStaff(parsed.role as UserRole)) {
        return true;
      }
    } catch {}
  }

  try {
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const admin = createAdminClient();
      const { data: prof } = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle();
      if (prof?.role && isStaff(prof.role as UserRole)) return true;
    }
  } catch {}

  return false;
}

export async function updateCustomerRoleAction(userId: string, role: 'customer' | 'admin' | 'manager' | 'editor' | 'support') {
  const allowed = await verifyStaffAccess();
  if (!allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  // Use admin client to ensure role update permissions
  const adminSupabase = createAdminClient();
  const { error } = await adminSupabase
    .from('profiles')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (error) throw new Error(error.message);

  revalidatePath('/admin/customers');
  return { success: true };
}

export async function updateCustomerAction(
  userId: string,
  data: { full_name?: string; phone?: string; address?: string }
) {
  const allowed = await verifyStaffAccess();
  if (!allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const adminSupabase = createAdminClient();
  const { error } = await adminSupabase
    .from('profiles')
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);

  if (error) throw new Error(error.message);

  revalidatePath('/admin/customers');
  return { success: true };
}
