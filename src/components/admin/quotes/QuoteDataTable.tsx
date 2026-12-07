'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  Filter,
  Plus,
  Eye,
  FileSpreadsheet,
  Clock,
  PhoneCall,
  Trophy,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Download,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { deleteQuoteAction, updateQuoteStatusAction } from '@/lib/actions/admin-quotes';

interface QuoteItem {
  id: string;
  code: string;
  customer_name: string;
  phone: string;
  email: string | null;
  total: number;
  status: string;
  note?: string | null;
  created_at: string;
  assigned_profile?: { full_name: string } | null;
}

interface QuoteStats {
  all: number;
  new: number;
  contacted: number;
  won: number;
  cancelled: number;
  totalValue: number;
}

interface Props {
  quotes: QuoteItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  stats?: QuoteStats;
}

const statusBadge: Record<string, { label: string; class: string }> = {
  new: { label: 'Mới nhận', class: 'bg-amber-50 text-amber-700 border-amber-200' },
  contacted: { label: 'Đã liên hệ', class: 'bg-blue-50 text-blue-700 border-blue-200' },
  won: { label: 'Đã chốt đơn', class: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'Đã hủy', class: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export function QuoteDataTable({ quotes, totalCount, page, pageSize, stats }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [rows, setRows] = useState<QuoteItem[]>(quotes);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  React.useEffect(() => {
    setRows(quotes);
  }, [quotes]);

  const totalPages = Math.ceil(totalCount / pageSize);

  const applyFilters = (overrideStatus?: string) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    const st = overrideStatus !== undefined ? overrideStatus : status;
    if (st) params.set('status', st);
    params.set('page', '1');

    startTransition(() => {
      router.push(`/admin/quotes?${params.toString()}`);
    });
  };

  const buildPageHref = (targetPage: number) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (status) params.set('status', status);
    params.set('page', String(targetPage));
    return `/admin/quotes?${params.toString()}`;
  };

  const handleQuickStatusChange = async (quoteId: string, nextStatus: string) => {
    setUpdatingId(quoteId);
    setNotice(null);
    try {
      await updateQuoteStatusAction(quoteId, nextStatus);
      setRows((prev) => prev.map((q) => (q.id === quoteId ? { ...q, status: nextStatus } : q)));
      setNotice({ type: 'success', text: 'Đã cập nhật trạng thái báo giá.' });
      router.refresh();
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message || 'Không thể cập nhật trạng thái.' });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (qItem: QuoteItem) => {
    if (!confirm(`Xác nhận xóa báo giá #${qItem.code} của khách hàng "${qItem.customer_name}"?`)) {
      return;
    }
    setDeletingId(qItem.id);
    setNotice(null);
    try {
      await deleteQuoteAction(qItem.id);
      setRows((prev) => prev.filter((x) => x.id !== qItem.id));
      setNotice({ type: 'success', text: `Đã xóa báo giá #${qItem.code}.` });
      router.refresh();
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message || 'Không thể xóa báo giá.' });
    } finally {
      setDeletingId(null);
    }
  };

  const exportCSV = () => {
    const headers = ['Mã báo giá', 'Khách hàng', 'Số điện thoại', 'Email', 'Tổng dự toán (VND)', 'Trạng thái', 'Phụ trách', 'Ngày tạo'];
    const csvRows = rows.map((q) => [
      q.code,
      `"${(q.customer_name || '').replace(/"/g, '""')}"`,
      q.phone || '',
      q.email || '',
      Number(q.total || 0),
      statusBadge[q.status]?.label || q.status,
      `"${(q.assigned_profile?.full_name || 'Chưa phân công').replace(/"/g, '""')}"`,
      new Date(q.created_at).toLocaleString('vi-VN'),
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `danh_sach_bao_gia_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-blue-600" />
            <span>Quản lý Báo Giá &amp; Dự Toán PC</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tiếp nhận yêu cầu từ trang Báo giá PC, điều chỉnh cấu hình/chiết khấu, in bảng báo giá và chuyển thành đơn hàng 1 chạm.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={exportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 shadow-2xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Xuất CSV</span>
          </button>

          <Link
            href="/admin/quotes/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo báo giá mới</span>
          </Link>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => {
              setStatus('new');
              applyFilters('new');
            }}
            className="p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-amber-300 shadow-sm flex items-center gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Mới nhận (Chờ xử lý)</div>
              <div className="text-xl font-bold text-amber-600 mt-0.5">{stats.new}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatus('contacted');
              applyFilters('contacted');
            }}
            className="p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-300 shadow-sm flex items-center gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Đang tư vấn</div>
              <div className="text-xl font-bold text-blue-600 mt-0.5">{stats.contacted}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatus('won');
              applyFilters('won');
            }}
            className="p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-emerald-300 shadow-sm flex items-center gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Đã chốt đơn</div>
              <div className="text-xl font-bold text-emerald-600 mt-0.5">{stats.won}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatus('');
              applyFilters('');
            }}
            className="p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-slate-300 shadow-sm flex items-center gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Tổng giá trị dự toán</div>
              <div className="text-lg font-bold text-slate-900 mt-0.5">
                {stats.totalValue.toLocaleString('vi-VN')} ₫
              </div>
            </div>
          </button>
        </div>
      )}

      {/* Filter and Search */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="flex-1 relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            placeholder="Tìm theo mã báo giá (BG-...), tên khách hàng, SĐT, email..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="w-full sm:w-52">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              applyFilters(e.target.value);
            }}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 focus:bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="">Tất cả trạng thái ({totalCount})</option>
            <option value="new">Mới nhận (Cần xử lý)</option>
            <option value="contacted">Đã liên hệ tư vấn</option>
            <option value="won">Đã chốt đơn</option>
            <option value="cancelled">Đã hủy</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => applyFilters()}
          disabled={isPending}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
        >
          {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Filter className="w-3.5 h-3.5" />}
          <span>Lọc</span>
        </button>
      </div>

      {/* Quotes Table */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[11px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">Mã báo giá</th>
                <th className="px-5 py-3.5">Khách hàng</th>
                <th className="px-5 py-3.5">Tổng dự toán</th>
                <th className="px-5 py-3.5">Phụ trách</th>
                <th className="px-5 py-3.5 text-center">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.length > 0 ? (
                rows.map((q) => {
                  const sInfo = statusBadge[q.status] || {
                    label: q.status,
                    class: 'bg-slate-100 text-slate-600 border-slate-200',
                  };

                  return (
                    <tr key={q.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4">
                        <Link
                          href={`/admin/quotes/${q.id}`}
                          className="font-bold text-blue-600 hover:text-blue-800 font-mono text-xs block"
                        >
                          {q.code}
                        </Link>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {new Date(q.created_at).toLocaleString('vi-VN')}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-900">{q.customer_name}</div>
                        <div className="text-[11px] text-slate-500">
                          {q.phone}
                          {q.email ? ` • ${q.email}` : ''}
                        </div>
                      </td>

                      <td className="px-5 py-4 font-bold text-slate-900 text-xs">
                        {Number(q.total || 0) > 0 ? (
                          `${Number(q.total).toLocaleString('vi-VN')} ₫`
                        ) : (
                          <span className="text-amber-600 font-medium">Chờ bóc tách giá</span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {q.assigned_profile?.full_name || (
                          <span className="text-slate-400 italic">Chưa phân công</span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-center">
                        <select
                          value={q.status}
                          disabled={updatingId === q.id}
                          onChange={(e) => handleQuickStatusChange(q.id, e.target.value)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer focus:outline-none ${sInfo.class}`}
                        >
                          <option value="new">Mới nhận</option>
                          <option value="contacted">Đã liên hệ</option>
                          <option value="won">Đã chốt đơn</option>
                          <option value="cancelled">Đã hủy</option>
                        </select>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/admin/quotes/${q.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold border border-blue-200 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Xử lý / Sửa</span>
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDelete(q)}
                            disabled={deletingId === q.id}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                            title="Xóa báo giá"
                          >
                            {deletingId === q.id ? (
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
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Chưa có yêu cầu báo giá nào phù hợp. Bạn có thể bấm &ldquo;Tạo báo giá mới&rdquo; ở góc phải.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 text-xs text-slate-500 bg-white">
            <div>
              Trang <span className="font-bold text-slate-900">{page}</span> / {totalPages} (Tổng số {totalCount} báo giá)
            </div>

            <div className="flex items-center gap-1.5">
              <Link
                href={buildPageHref(Math.max(page - 1, 1))}
                className={`p-2 rounded-xl bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors ${
                  page <= 1 ? 'pointer-events-none opacity-40' : ''
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </Link>
              <Link
                href={buildPageHref(Math.min(page + 1, totalPages))}
                className={`p-2 rounded-xl bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors ${
                  page >= totalPages ? 'pointer-events-none opacity-40' : ''
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
