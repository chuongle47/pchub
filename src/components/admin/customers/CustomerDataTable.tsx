'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  Filter,
  Download,
  Users,
  ShieldCheck,
  ShoppingBag,
  CreditCard,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  X,
  Check,
  Loader2,
  AlertCircle,
  UserPlus,
  Edit3,
  Trash2,
  Lock,
  Unlock,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';
import {
  createCustomerAccountAction,
  updateCustomerAction,
  toggleLockCustomerAction,
  deleteCustomerAccountAction,
  type AccountRole,
} from '@/lib/actions/admin-customers';

export interface CustomerWithStats {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  address: string | null;
  role: AccountRole;
  is_blocked?: boolean;
  created_at: string;
  order_count: number;
  total_spent: number;
  recent_orders?: Array<{
    id: string;
    order_number: string;
    total_amount: number;
    status: string;
    created_at: string;
  }>;
}

interface Props {
  initialCustomers: CustomerWithStats[];
}

const ROLE_LABELS: Record<AccountRole, { label: string; color: string }> = {
  customer: { label: 'Khách hàng', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  admin: { label: 'Quản trị viên', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  manager: { label: 'Quản lý', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  editor: { label: 'Biên tập viên', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  support: { label: 'Hỗ trợ CSKH', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export function CustomerDataTable({ initialCustomers }: Props) {
  const [customers, setCustomers] = useState<CustomerWithStats[]>(initialCustomers);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'blocked'>('all');

  const [bannerNotice, setBannerNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<{
    full_name: string;
    email: string;
    phone: string;
    password: string;
    role: AccountRole;
  }>({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'customer',
  });

  // Detail & Edit Modal State
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerWithStats | null>(null);
  const [editForm, setEditForm] = useState<{
    full_name: string;
    email: string;
    phone: string;
    role: AccountRole;
    new_password: string;
  }>({
    full_name: '',
    email: '',
    phone: '',
    role: 'customer',
    new_password: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [togglingLockId, setTogglingLockId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalSuccess, setModalSuccess] = useState<string | null>(null);

  const openCustomerModal = (customer: CustomerWithStats) => {
    setSelectedCustomer(customer);
    setEditForm({
      full_name: customer.full_name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      role: customer.role || 'customer',
      new_password: '',
    });
    setModalError(null);
    setModalSuccess(null);
  };

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        (c.full_name && c.full_name.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q));

      const matchRole = roleFilter === 'all' || c.role === roleFilter;
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'blocked' ? Boolean(c.is_blocked) : !c.is_blocked);

      return matchSearch && matchRole && matchStatus;
    });
  }, [customers, search, roleFilter, statusFilter]);

  const stats = useMemo(() => {
    const totalCustomers = customers.length;
    const staffCount = customers.filter((c) => c.role !== 'customer').length;
    const totalSpentAll = customers.reduce((acc, c) => acc + (c.total_spent || 0), 0);
    const activeBuyers = customers.filter((c) => (c.order_count || 0) > 0).length;

    return { totalCustomers, staffCount, totalSpentAll, activeBuyers };
  }, [customers]);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const res = await createCustomerAccountAction(createForm);
      if (res.customer) {
        setCustomers((prev) => [res.customer as CustomerWithStats, ...prev]);
      }
      setShowCreateModal(false);
      setCreateForm({
        full_name: '',
        email: '',
        phone: '',
        password: '',
        role: 'customer',
      });
      setBannerNotice({
        type: 'success',
        text: `Đã tạo thành công tài khoản ${res.customer.email}!`,
      });
    } catch (err: any) {
      setCreateError(err.message || 'Không thể tạo tài khoản người dùng.');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveCustomerEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    setSavingEdit(true);
    setModalError(null);
    setModalSuccess(null);
    try {
      await updateCustomerAction(selectedCustomer.id, {
        full_name: editForm.full_name,
        email: editForm.email,
        phone: editForm.phone,
        role: editForm.role,
        new_password: editForm.new_password || undefined,
      });

      const updated: CustomerWithStats = {
        ...selectedCustomer,
        full_name: editForm.full_name.trim(),
        email: editForm.email.trim().toLowerCase(),
        phone: editForm.phone.trim() || null,
        role: editForm.role,
      };

      setCustomers((prev) => prev.map((c) => (c.id === selectedCustomer.id ? updated : c)));
      setSelectedCustomer(updated);
      setEditForm((prev) => ({ ...prev, new_password: '' }));
      setModalSuccess('Đã lưu cập nhật thông tin tài khoản thành công!');
    } catch (err: any) {
      setModalError(err.message || 'Không thể cập nhật thông tin tài khoản.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleLock = async (target: CustomerWithStats) => {
    const nextLocked = !target.is_blocked;
    const label = target.email || target.full_name || target.id;
    if (
      !confirm(
        nextLocked
          ? `Khóa tạm thời tài khoản "${label}"? Người dùng này sẽ không thể đăng nhập.`
          : `Mở khóa tài khoản "${label}"?`
      )
    ) {
      return;
    }

    setTogglingLockId(target.id);
    setModalError(null);
    try {
      await toggleLockCustomerAction(target.id, nextLocked);
      setCustomers((prev) =>
        prev.map((c) => (c.id === target.id ? { ...c, is_blocked: nextLocked } : c))
      );
      if (selectedCustomer?.id === target.id) {
        setSelectedCustomer((prev) => (prev ? { ...prev, is_blocked: nextLocked } : null));
      }
      setBannerNotice({
        type: 'success',
        text: nextLocked ? `Đã khóa tài khoản ${label}.` : `Đã mở khóa tài khoản ${label}.`,
      });
    } catch (err: any) {
      if (selectedCustomer?.id === target.id) {
        setModalError(err.message || 'Không thể thay đổi trạng thái khóa.');
      } else {
        setBannerNotice({ type: 'error', text: err.message || 'Không thể thay đổi trạng thái khóa.' });
      }
    } finally {
      setTogglingLockId(null);
    }
  };

  const handleDeleteCustomer = async (target: CustomerWithStats) => {
    const label = target.email || target.full_name || target.id;
    if (
      !confirm(
        `Xác nhận XÓA VĨNH VIỄN tài khoản "${label}"? Lịch sử đơn hàng vẫn được giữ lại nhưng tài khoản sẽ bị xóa khỏi hệ thống.`
      )
    ) {
      return;
    }

    setDeletingId(target.id);
    setModalError(null);
    try {
      await deleteCustomerAccountAction(target.id);
      setCustomers((prev) => prev.filter((c) => c.id !== target.id));
      if (selectedCustomer?.id === target.id) {
        setSelectedCustomer(null);
      }
      setBannerNotice({
        type: 'success',
        text: `Đã xóa tài khoản ${label} khỏi hệ thống.`,
      });
    } catch (err: any) {
      if (selectedCustomer?.id === target.id) {
        setModalError(err.message || 'Không thể xóa tài khoản.');
      } else {
        setBannerNotice({ type: 'error', text: err.message || 'Không thể xóa tài khoản.' });
      }
    } finally {
      setDeletingId(null);
    }
  };

  const exportCSV = () => {
    const headers = [
      'ID',
      'Họ tên',
      'Email',
      'Số điện thoại',
      'Địa chỉ gần nhất',
      'Vai trò',
      'Trạng thái',
      'Số đơn hàng',
      'Tổng chi tiêu',
      'Ngày tham gia',
    ];
    const rows = filtered.map((c) => [
      c.id,
      `"${(c.full_name || '').replace(/"/g, '""')}"`,
      c.email || '',
      c.phone || '',
      `"${(c.address || '').replace(/"/g, '""')}"`,
      ROLE_LABELS[c.role]?.label || c.role,
      c.is_blocked ? 'Đã khóa' : 'Đang hoạt động',
      c.order_count,
      c.total_spent,
      new Date(c.created_at).toLocaleDateString('vi-VN'),
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `tai_khoan_nguoi_dung_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            <span>Quản lý tài khoản người dùng</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tạo mới, chỉnh sửa thông tin, đặt lại mật khẩu, khóa/mở khóa và phân quyền tài khoản khách hàng &amp; nhân sự.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={exportCSV}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 shadow-2xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Xuất CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setShowCreateModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-600/20 transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tạo tài khoản mới</span>
          </button>
        </div>
      </div>

      {bannerNotice && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
            bannerNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {bannerNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{bannerNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerNotice(null)}
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Tổng tài khoản</div>
            <div className="text-xl font-bold text-slate-900 mt-0.5">{stats.totalCustomers.toLocaleString()}</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Khách đã mua hàng</div>
            <div className="text-xl font-bold text-emerald-600 mt-0.5">{stats.activeBuyers.toLocaleString()}</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Tổng chi tiêu</div>
            <div className="text-xl font-bold text-slate-900 mt-0.5">{stats.totalSpentAll.toLocaleString('vi-VN')} ₫</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Nhân sự &amp; Quản trị</div>
            <div className="text-xl font-bold text-purple-600 mt-0.5">{stats.staffCount.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo họ tên, email, số điện thoại..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400 hidden sm:block" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 focus:bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">Tất cả vai trò</option>
            <option value="customer">Khách hàng</option>
            <option value="admin">Quản trị viên (Admin)</option>
            <option value="manager">Quản lý (Manager)</option>
            <option value="editor">Biên tập (Editor)</option>
            <option value="support">Hỗ trợ (Support)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 focus:bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="blocked">Đã khóa</option>
          </select>
        </div>
      </div>

      {/* Accounts Table */}
      <div className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-semibold text-slate-600">
              <tr>
                <th className="py-3.5 px-5">Người dùng</th>
                <th className="py-3.5 px-5">Liên hệ</th>
                <th className="py-3.5 px-5">Vai trò &amp; Trạng thái</th>
                <th className="py-3.5 px-5 text-center">Số đơn</th>
                <th className="py-3.5 px-5 text-right">Tổng chi tiêu</th>
                <th className="py-3.5 px-5 text-center">Ngày tạo</th>
                <th className="py-3.5 px-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Không tìm thấy tài khoản người dùng nào phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((customer) => {
                  const roleBadge = ROLE_LABELS[customer.role] || ROLE_LABELS.customer;
                  return (
                    <tr
                      key={customer.id}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      onClick={() => openCustomerModal(customer)}
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 overflow-hidden shrink-0 font-bold text-xs shadow-2xs">
                            {customer.avatar_url ? (
                              <img
                                src={customer.avatar_url}
                                alt={customer.full_name || ''}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              (customer.full_name || customer.email || 'U').charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-sm">
                              {customer.full_name || 'Chưa đặt tên'}
                            </div>
                            <div className="text-xs text-slate-500">{customer.email || 'Chưa có email'}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-5 text-xs text-slate-500">
                        <div className="font-medium text-slate-800">{customer.phone || 'Chưa có SĐT'}</div>
                        <div className="text-slate-400 truncate max-w-[200px]">
                          {customer.address || 'Chưa có địa chỉ giao hàng'}
                        </div>
                      </td>

                      <td className="py-4 px-5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] border font-semibold ${roleBadge.color}`}
                          >
                            {roleBadge.label}
                          </span>
                          {customer.is_blocked ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-700 border border-rose-200">
                              <Lock className="w-2.5 h-2.5" /> Đã khóa
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Hoạt động
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-5 text-center font-bold text-slate-700">
                        {customer.order_count || 0}
                      </td>

                      <td className="py-4 px-5 text-right font-bold text-slate-900">
                        {(customer.total_spent || 0).toLocaleString('vi-VN')} ₫
                      </td>

                      <td className="py-4 px-5 text-center text-xs text-slate-500">
                        {new Date(customer.created_at).toLocaleDateString('vi-VN')}
                      </td>

                      <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openCustomerModal(customer)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors cursor-pointer"
                            title="Xem & Chỉnh sửa tài khoản"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Sửa</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleLock(customer)}
                            disabled={togglingLockId === customer.id}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                              customer.is_blocked
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                            }`}
                            title={customer.is_blocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                          >
                            {togglingLockId === customer.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : customer.is_blocked ? (
                              <Unlock className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteCustomer(customer)}
                            disabled={deletingId === customer.id}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                            title="Xóa tài khoản"
                          >
                            {deletingId === customer.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE ACCOUNT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Tạo tài khoản người dùng mới</h3>
                  <p className="text-xs text-slate-500">Tài khoản được kích hoạt ngay trên Supabase Auth</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="p-6 space-y-4">
              {createError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={createForm.full_name}
                  onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                  placeholder="Ví dụ: Nguyễn Minh Hoàng"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email đăng nhập *</label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    placeholder="user@pchub.vn"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Số điện thoại</label>
                  <input
                    type="tel"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    placeholder="0901234567"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu khởi tạo *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vai trò hệ thống *</label>
                  <select
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as AccountRole })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="customer">Khách hàng (Customer)</option>
                    <option value="support">Nhân viên hỗ trợ (Support)</option>
                    <option value="editor">Biên tập viên (Editor)</option>
                    <option value="manager">Quản lý cửa hàng (Manager)</option>
                    <option value="admin">Quản trị viên (Admin)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>Tạo tài khoản</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL & EDIT MODAL */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800 font-bold overflow-hidden">
                  {selectedCustomer.avatar_url ? (
                    <img src={selectedCustomer.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    (selectedCustomer.full_name || selectedCustomer.email || 'U').charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      {selectedCustomer.full_name || 'Khách hàng'}
                    </h3>
                    {selectedCustomer.is_blocked && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                        ĐÃ KHÓA
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 font-mono">ID: {selectedCustomer.id}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto">
              {modalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              {modalSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{modalSuccess}</span>
                </div>
              )}

              {/* Edit Form */}
              <form onSubmit={handleSaveCustomerEdit} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Chỉnh sửa thông tin &amp; Phân quyền
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Họ và tên *</label>
                    <input
                      type="text"
                      required
                      value={editForm.full_name}
                      onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" /> Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" /> Số điện thoại
                    </label>
                    <input
                      type="tel"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      placeholder="Chưa cung cấp"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Vai trò tài khoản</label>
                    <select
                      value={editForm.role}
                      onChange={(e) => setEditForm({ ...editForm, role: e.target.value as AccountRole })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    >
                      <option value="customer">Khách hàng thông thường</option>
                      <option value="support">Nhân viên hỗ trợ (Support)</option>
                      <option value="editor">Biên tập viên (Editor)</option>
                      <option value="manager">Quản lý cửa hàng (Manager)</option>
                      <option value="admin">Quản trị viên tối cao (Admin)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5 text-slate-400" /> Đặt lại mật khẩu mới (để trống nếu không đổi)
                    </label>
                    <input
                      type="password"
                      minLength={6}
                      value={editForm.new_password}
                      onChange={(e) => setEditForm({ ...editForm, new_password: e.target.value })}
                      placeholder="Nhập mật khẩu mới tối thiểu 6 ký tự..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleLock(selectedCustomer)}
                      disabled={togglingLockId === selectedCustomer.id}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                        selectedCustomer.is_blocked
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      {selectedCustomer.is_blocked ? (
                        <>
                          <Unlock className="w-3.5 h-3.5" /> Mở khóa tài khoản
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" /> Khóa tài khoản
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteCustomer(selectedCustomer)}
                      disabled={deletingId === selectedCustomer.id}
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Xóa tài khoản
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    {savingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>Lưu thay đổi</span>
                  </button>
                </div>
              </form>

              {/* Summary Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 sm:col-span-1">
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5 text-slate-400" /> Tổng đơn hàng
                  </div>
                  <div className="text-sm text-slate-900 font-bold">{selectedCustomer.order_count || 0} đơn</div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 sm:col-span-2">
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-slate-400" /> Tổng chi tiêu tích lũy
                  </div>
                  <div className="text-sm text-blue-600 font-bold">
                    {(selectedCustomer.total_spent || 0).toLocaleString('vi-VN')} ₫
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 sm:col-span-3">
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> Địa chỉ giao hàng gần nhất
                  </div>
                  <div className="text-xs text-slate-900 font-medium">
                    {selectedCustomer.address || 'Chưa có dữ liệu địa chỉ từ đơn hàng'}
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Lịch sử đơn hàng gần đây</h4>
                  <Link
                    href={`/admin/orders?search=${encodeURIComponent(selectedCustomer.email || selectedCustomer.phone || '')}`}
                    className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-1"
                  >
                    Xem tất cả đơn <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>

                {!selectedCustomer.recent_orders || selectedCustomer.recent_orders.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-400">
                    Chưa có đơn hàng nào từ tài khoản này
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedCustomer.recent_orders.map((ord) => (
                      <Link
                        key={ord.id}
                        href={`/admin/orders/${ord.id}`}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 hover:bg-white flex items-center justify-between text-xs transition-colors"
                      >
                        <div>
                          <div className="font-bold text-slate-900">#{ord.order_number}</div>
                          <div className="text-[11px] text-slate-400">
                            {new Date(ord.created_at).toLocaleDateString('vi-VN')}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-900">{ord.total_amount.toLocaleString('vi-VN')} ₫</div>
                          <div className="text-[11px] text-slate-500 capitalize">{ord.status}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end bg-slate-50">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
