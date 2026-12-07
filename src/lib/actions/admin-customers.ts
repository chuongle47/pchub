'use server';

import { cookies } from 'next/headers';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isStaff, type UserRole } from '@/lib/permissions';
import { revalidatePath } from 'next/cache';

export type AccountRole = 'customer' | 'admin' | 'manager' | 'editor' | 'support';

async function getAuthenticatedStaffActor(): Promise<{ allowed: boolean; actorId: string | null; actorEmail: string | null }> {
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
        return {
          allowed: true,
          actorId: typeof parsed.id === 'string' ? parsed.id : null,
          actorEmail: typeof parsed.email === 'string' ? parsed.email : null,
        };
      }
    } catch {}
  }

  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const admin = createAdminClient();
      const { data: prof } = await admin
        .from('profiles')
        .select('role, email')
        .eq('id', user.id)
        .maybeSingle();
      if (prof?.role && isStaff(prof.role as UserRole)) {
        return {
          allowed: true,
          actorId: user.id,
          actorEmail: prof.email || user.email || null,
        };
      }
    }
  } catch {}

  return { allowed: false, actorId: null, actorEmail: null };
}

async function getBlockedUserIds(adminSupabase: ReturnType<typeof createAdminClient>): Promise<string[]> {
  const { data } = await adminSupabase
    .from('settings')
    .select('value')
    .eq('key', 'blocked_users')
    .maybeSingle();

  if (Array.isArray(data?.value)) {
    return data.value.filter((x: unknown): x is string => typeof x === 'string');
  }
  return [];
}

async function saveBlockedUserIds(adminSupabase: ReturnType<typeof createAdminClient>, ids: string[]) {
  const unique = Array.from(new Set(ids));
  await adminSupabase.from('settings').upsert({
    key: 'blocked_users',
    value: unique,
    description: 'Danh sách ID tài khoản người dùng bị khóa tạm thời',
    updated_at: new Date().toISOString(),
  });
}

export async function createCustomerAccountAction(input: {
  full_name: string;
  email: string;
  phone?: string;
  password: string;
  role: AccountRole;
}) {
  const actor = await getAuthenticatedStaffActor();
  if (!actor.allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const email = input.email.trim().toLowerCase();
  const fullName = input.full_name.trim();
  const phone = (input.phone || '').trim();
  const password = input.password || '';
  const role: AccountRole = input.role || 'customer';

  if (!fullName) throw new Error('Vui lòng nhập họ và tên người dùng.');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Địa chỉ email không hợp lệ.');
  }
  if (password.length < 6) {
    throw new Error('Mật khẩu phải có ít nhất 6 ký tự.');
  }

  const adminSupabase = createAdminClient();

  const { data: existingProfile } = await adminSupabase
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existingProfile) {
    throw new Error(`Email ${email} đã tồn tại trong hệ thống.`);
  }

  const { data: createdAuth, error: authErr } = await adminSupabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      name: fullName,
      phone,
      role,
    },
  });

  if (authErr || !createdAuth?.user) {
    throw new Error(authErr?.message || 'Không thể tạo tài khoản xác thực trên Supabase.');
  }

  const newUserId = createdAuth.user.id;
  const now = new Date().toISOString();

  const { error: profErr } = await adminSupabase.from('profiles').upsert({
    id: newUserId,
    email,
    full_name: fullName,
    phone: phone || null,
    role,
    updated_at: now,
  });

  if (profErr) {
    throw new Error(profErr.message);
  }

  try {
    await adminSupabase.from('audit_logs').insert({
      actor_id: actor.actorId && /^[0-9a-f-]{36}$/i.test(actor.actorId) ? actor.actorId : null,
      action: 'CREATE_USER_ACCOUNT',
      entity: 'profiles',
      entity_id: newUserId,
      diff: { email, full_name: fullName, phone, role },
    });
  } catch {}

  revalidatePath('/admin/customers');
  revalidatePath('/admin/settings');

  return {
    success: true,
    customer: {
      id: newUserId,
      email,
      full_name: fullName,
      avatar_url: null,
      phone: phone || null,
      address: null,
      role,
      is_blocked: false,
      created_at: now,
      order_count: 0,
      total_spent: 0,
      recent_orders: [],
    },
  };
}

export async function updateCustomerRoleAction(userId: string, role: AccountRole) {
  const actor = await getAuthenticatedStaffActor();
  if (!actor.allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const adminSupabase = createAdminClient();
  const { error } = await adminSupabase
    .from('profiles')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (error) throw new Error(error.message);

  try {
    await adminSupabase.auth.admin.updateUserById(userId, {
      user_metadata: { role },
    });
  } catch {}

  revalidatePath('/admin/customers');
  revalidatePath('/admin/settings');
  return { success: true };
}

export async function updateCustomerAction(
  userId: string,
  data: {
    full_name?: string;
    phone?: string;
    email?: string;
    role?: AccountRole;
    new_password?: string;
  }
) {
  const actor = await getAuthenticatedStaffActor();
  if (!actor.allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  const adminSupabase = createAdminClient();

  const profileUpdates: Record<string, any> = {
    updated_at: new Date().toISOString(),
  };

  if (data.full_name !== undefined) {
    const trimmed = data.full_name.trim();
    if (!trimmed) throw new Error('Họ tên không được để trống.');
    profileUpdates.full_name = trimmed;
  }

  if (data.phone !== undefined) {
    profileUpdates.phone = data.phone.trim() || null;
  }

  if (data.email !== undefined) {
    const emailTrimmed = data.email.trim().toLowerCase();
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      throw new Error('Email không hợp lệ.');
    }
    profileUpdates.email = emailTrimmed;
  }

  if (data.role !== undefined) {
    profileUpdates.role = data.role;
  }

  if (data.new_password && data.new_password.trim().length > 0 && data.new_password.trim().length < 6) {
    throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự.');
  }

  const { error } = await adminSupabase.from('profiles').update(profileUpdates).eq('id', userId);
  if (error) throw new Error(error.message);

  // Sync to Supabase Auth when user record is managed by GoTrue
  try {
    const authPayload: Record<string, any> = {
      user_metadata: {
        ...(profileUpdates.full_name ? { full_name: profileUpdates.full_name, name: profileUpdates.full_name } : {}),
        ...(data.phone !== undefined ? { phone: profileUpdates.phone || '' } : {}),
        ...(profileUpdates.role ? { role: profileUpdates.role } : {}),
      },
    };
    if (profileUpdates.email) {
      authPayload.email = profileUpdates.email;
      authPayload.email_confirm = true;
    }
    if (data.new_password && data.new_password.trim().length >= 6) {
      authPayload.password = data.new_password.trim();
    }
    await adminSupabase.auth.admin.updateUserById(userId, authPayload);
  } catch {
    // Legacy SQL-seeded accounts without GoTrue token fields still keep updated profile
  }

  revalidatePath('/admin/customers');
  revalidatePath('/admin/settings');
  return { success: true };
}

export async function toggleLockCustomerAction(userId: string, locked: boolean) {
  const actor = await getAuthenticatedStaffActor();
  if (!actor.allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  if (actor.actorId && actor.actorId === userId && locked) {
    throw new Error('Không thể tự khóa tài khoản quản trị đang đăng nhập.');
  }

  const adminSupabase = createAdminClient();
  const currentBlocked = await getBlockedUserIds(adminSupabase);
  const nextBlocked = locked
    ? [...currentBlocked, userId]
    : currentBlocked.filter((id) => id !== userId);

  await saveBlockedUserIds(adminSupabase, nextBlocked);

  try {
    await adminSupabase.auth.admin.updateUserById(userId, {
      ban_duration: locked ? '876000h' : 'none',
    });
  } catch {}

  revalidatePath('/admin/customers');
  return { success: true, is_blocked: locked };
}

export async function deleteCustomerAccountAction(userId: string) {
  const actor = await getAuthenticatedStaffActor();
  if (!actor.allowed) throw new Error('Chưa đăng nhập hoặc không có quyền quản trị');

  if (actor.actorId && actor.actorId === userId) {
    throw new Error('Không thể xóa tài khoản quản trị đang đăng nhập.');
  }

  const adminSupabase = createAdminClient();

  const { data: targetProfile } = await adminSupabase
    .from('profiles')
    .select('email, role')
    .eq('id', userId)
    .maybeSingle();

  if (targetProfile?.email && actor.actorEmail && targetProfile.email.toLowerCase() === actor.actorEmail.toLowerCase()) {
    throw new Error('Không thể xóa tài khoản quản trị đang đăng nhập.');
  }

  // Detach nullable foreign keys so deletion never fails on historical orders/quotes/logs
  await Promise.allSettled([
    adminSupabase.from('quotes').update({ assigned_to: null }).eq('assigned_to', userId),
    adminSupabase.from('orders').update({ user_id: null }).eq('user_id', userId),
    adminSupabase.from('audit_logs').update({ actor_id: null }).eq('actor_id', userId),
    adminSupabase.from('community_builds').delete().eq('user_id', userId),
  ]);

  const { error: profErr } = await adminSupabase.from('profiles').delete().eq('id', userId);
  if (profErr) throw new Error(profErr.message);

  try {
    await adminSupabase.auth.admin.deleteUser(userId);
  } catch {}

  // Remove from blocked list if present
  const blocked = await getBlockedUserIds(adminSupabase);
  if (blocked.includes(userId)) {
    await saveBlockedUserIds(
      adminSupabase,
      blocked.filter((id) => id !== userId)
    );
  }

  revalidatePath('/admin/customers');
  revalidatePath('/admin/settings');
  return { success: true };
}
