'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Printer,
  ShoppingCart,
  User,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Save,
  Plus,
  Trash2,
  Search,
} from 'lucide-react';
import {
  updateQuoteFullAction,
  deleteQuoteAction,
  convertQuoteToOrderAction,
} from '@/lib/actions/admin-quotes';

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

interface ProductOption {
  id: string;
  name: string;
  sku?: string | null;
  price: number;
  stock?: number | null;
  category_id: string;
}

interface Props {
  quote: any;
  items: any[];
  staffList: { id: string; full_name: string | null; email?: string | null }[];
  categories: CategoryOption[];
  products: ProductOption[];
}

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  new: { label: 'Mới nhận', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  contacted: { label: 'Đã liên hệ', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  won: { label: 'Đã chốt đơn', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'Đã hủy', className: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export function QuoteDetailView({ quote, items, staffList, categories, products }: Props) {
  const router = useRouter();

  const [customerName, setCustomerName] = useState(quote.customer_name || '');
  const [phone, setPhone] = useState(quote.phone || '');
  const [email, setEmail] = useState(quote.email || '');
  const [status, setStatus] = useState(quote.status || 'new');
  const [assignedTo, setAssignedTo] = useState(quote.assigned_to || '');
  const [note, setNote] = useState(quote.note || '');
  const [manualTotal, setManualTotal] = useState<number>(Number(quote.total || 0));

  const [editableItems, setEditableItems] = useState<
    Array<{
      category_id: string;
      product_id: string;
      quantity: number;
      unit_price: number;
      keyword: string;
    }>
  >(() =>
    (items || []).map((i: any) => ({
      category_id: i.category_id || i.product?.category_id || categories[0]?.id || '',
      product_id: i.product_id || i.product?.id || '',
      quantity: Math.max(1, Number(i.quantity || 1)),
      unit_price: Math.max(0, Number(i.unit_price ?? i.product?.price ?? 0)),
      keyword: '',
    }))
  );

  const [saving, setSaving] = useState(false);
  const [converting, setConverting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const computedItemsTotal = useMemo(
    () =>
      editableItems
        .filter((r) => r.product_id)
        .reduce((sum, r) => sum + Number(r.unit_price || 0) * Math.max(1, Number(r.quantity || 1)), 0),
    [editableItems]
  );

  const effectiveTotal = editableItems.some((r) => r.product_id) ? computedItemsTotal : manualTotal;

  const addComponentRow = () => {
    setEditableItems((prev) => [
      ...prev,
      {
        category_id: categories[0]?.id || '',
        product_id: '',
        quantity: 1,
        unit_price: 0,
        keyword: '',
      },
    ]);
  };

  const removeComponentRow = (idx: number) => {
    setEditableItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCategoryChange = (idx: number, catId: string) => {
    setEditableItems((prev) => {
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        category_id: catId,
        product_id: '',
        unit_price: 0,
        keyword: '',
      };
      return next;
    });
  };

  const handleProductChange = (idx: number, prodId: string) => {
    const found = products.find((p) => p.id === prodId);
    setEditableItems((prev) => {
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        product_id: prodId,
        category_id: found ? found.category_id : next[idx].category_id,
        unit_price: found ? Number(found.price || 0) : 0,
      };
      return next;
    });
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const validItems = editableItems
        .filter((i) => i.product_id && i.category_id)
        .map((i) => ({
          product_id: i.product_id,
          category_id: i.category_id,
          quantity: Math.max(1, Number(i.quantity || 1)),
          unit_price: Math.max(0, Number(i.unit_price || 0)),
        }));

      await updateQuoteFullAction(
        quote.id,
        {
          customer_name: customerName,
          phone,
          email: email || null,
          status,
          assigned_to: assignedTo || null,
          note: note || null,
          manual_total: manualTotal,
        },
        validItems
      );

      setMessage({ type: 'success', text: 'Đã lưu toàn bộ thông tin và bảng cấu hình báo giá!' });
      router.refresh();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Lỗi khi lưu cập nhật báo giá.' });
    } finally {
      setSaving(false);
    }
  };

  const handleConvertToOrder = async () => {
    if (editableItems.filter((i) => i.product_id).length === 0) {
      setMessage({
        type: 'error',
        text: 'Vui lòng chọn ít nhất 1 linh kiện cụ thể vào bảng cấu hình và bấm "Lưu báo giá" trước khi chốt đơn.',
      });
      return;
    }

    if (
      !confirm(
        `Xác nhận chốt báo giá #${quote.code} và chuyển thành đơn hàng chính thức? Hệ thống sẽ lưu cấu hình hiện tại và tạo đơn hàng mới.`
      )
    ) {
      return;
    }

    setConverting(true);
    setMessage(null);
    try {
      // Save any pending edits first so order reflects latest quoted items & prices
      const validItems = editableItems
        .filter((i) => i.product_id && i.category_id)
        .map((i) => ({
          product_id: i.product_id,
          category_id: i.category_id,
          quantity: Math.max(1, Number(i.quantity || 1)),
          unit_price: Math.max(0, Number(i.unit_price || 0)),
        }));

      await updateQuoteFullAction(
        quote.id,
        {
          customer_name: customerName,
          phone,
          email: email || null,
          status,
          assigned_to: assignedTo || null,
          note: note || null,
          manual_total: manualTotal,
        },
        validItems
      );

      const res = await convertQuoteToOrderAction(quote.id);
      router.push(`/admin/orders/${res.order_id}`);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Lỗi khi chuyển thành đơn hàng.' });
      setConverting(false);
    }
  };

  const handleDeleteQuote = async () => {
    if (!confirm(`Xác nhận XÓA báo giá #${quote.code}? Hành động này không thể hoàn tác.`)) {
      return;
    }
    setDeleting(true);
    try {
      await deleteQuoteAction(quote.id);
      router.push('/admin/quotes');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Không thể xóa báo giá.' });
      setDeleting(false);
    }
  };

  const badge = STATUS_BADGES[status] || {
    label: status,
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <div className="space-y-6 max-w-6xl animate-in fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/quotes"
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900 font-mono">{quote.code}</h1>
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${badge.className}`}>
                {badge.label}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tiếp nhận lúc: {new Date(quote.created_at).toLocaleString('vi-VN')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 shadow-2xs transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>In báo giá</span>
          </button>

          <button
            type="button"
            onClick={handleDeleteQuote}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            <span>Xóa</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Lưu báo giá</span>
          </button>

          {status !== 'won' && (
            <button
              type="button"
              onClick={handleConvertToOrder}
              disabled={converting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {converting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />}
              <span>Chốt đơn (Tạo Order)</span>
            </button>
          )}
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Components Editor & Customer Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Components Editor */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Bảng linh kiện báo giá ({editableItems.filter((i) => i.product_id).length} món)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Có thể thêm/đổi linh kiện và điều chỉnh trực tiếp đơn giá chiết khấu cho khách hàng.
                </p>
              </div>
              <button
                type="button"
                onClick={addComponentRow}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm linh kiện</span>
              </button>
            </div>

            {editableItems.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-3">
                <p className="text-xs text-slate-500">
                  Khách hàng gửi yêu cầu tư vấn theo ngân sách/nhu cầu chưa kèm mã linh kiện cụ thể.
                </p>
                <button
                  type="button"
                  onClick={addComponentRow}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Bắt đầu chọn linh kiện báo giá</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {editableItems.map((row, idx) => {
                  const kw = row.keyword.trim().toLowerCase();
                  const filteredProds = products.filter((p) => {
                    if (row.category_id && p.category_id !== row.category_id) return false;
                    if (!kw) return true;
                    return (
                      p.name.toLowerCase().includes(kw) ||
                      (p.sku && p.sku.toLowerCase().includes(kw))
                    );
                  });

                  return (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row items-center gap-2.5">
                        <div className="w-full sm:w-44">
                          <select
                            value={row.category_id}
                            onChange={(e) => handleCategoryChange(idx, e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-blue-500"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="relative w-full sm:w-44">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={row.keyword}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditableItems((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], keyword: val };
                                return next;
                              });
                            }}
                            placeholder="Lọc nhanh tên/SKU..."
                            className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div className="flex-1 w-full">
                          <select
                            value={row.product_id}
                            onChange={(e) => handleProductChange(idx, e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                          >
                            <option value="">-- Chọn linh kiện ({filteredProds.length}) --</option>
                            {filteredProds.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({Number(p.price).toLocaleString('vi-VN')} ₫)
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-semibold text-slate-500">SL:</span>
                            <input
                              type="number"
                              min={1}
                              value={row.quantity}
                              onChange={(e) => {
                                const qty = Math.max(1, Number(e.target.value) || 1);
                                setEditableItems((prev) => {
                                  const next = [...prev];
                                  next[idx] = { ...next[idx], quantity: qty };
                                  return next;
                                });
                              }}
                              className="w-16 bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-900 text-center font-bold focus:outline-none focus:border-blue-500"
                            />
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-semibold text-slate-500">Đơn giá báo (₫):</span>
                            <input
                              type="number"
                              min={0}
                              step={10000}
                              value={row.unit_price}
                              onChange={(e) => {
                                const up = Math.max(0, Number(e.target.value) || 0);
                                setEditableItems((prev) => {
                                  const next = [...prev];
                                  next[idx] = { ...next[idx], unit_price: up };
                                  return next;
                                });
                              }}
                              className="w-36 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-blue-500"
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-xs font-bold text-blue-600">
                            Thành tiền: {(Number(row.unit_price || 0) * Number(row.quantity || 1)).toLocaleString('vi-VN')} ₫
                          </div>
                          <button
                            type="button"
                            onClick={() => removeComponentRow(idx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Xóa dòng linh kiện"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 flex flex-wrap justify-between items-center gap-3">
              <span className="text-sm font-bold text-slate-800">Tổng giá trị báo giá:</span>
              {editableItems.some((r) => r.product_id) ? (
                <span className="text-blue-600 text-lg font-extrabold font-mono">
                  {Number(effectiveTotal).toLocaleString('vi-VN')} ₫
                </span>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Dự toán tạm tính (₫):</span>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={manualTotal}
                    onChange={(e) => setManualTotal(Math.max(0, Number(e.target.value) || 0))}
                    className="w-44 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-sm font-bold text-blue-600 text-right focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Customer Info Editor */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4 text-blue-600" />
              <span>Thông tin khách hàng nhận báo giá</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Họ tên khách hàng *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Số điện thoại / Zalo *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email nhận báo giá</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Chưa cung cấp"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Workflow Status & Notes */}
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Tiến độ xử lý &amp; Phân công
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Trạng thái báo giá
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-medium focus:bg-white focus:outline-none focus:border-blue-500"
              >
                <option value="new">Mới nhận (New)</option>
                <option value="contacted">Đã liên hệ tư vấn (Contacted)</option>
                <option value="won">Đã chốt đơn (Won)</option>
                <option value="cancelled">Khách hủy / Không mua (Cancelled)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nhân viên kỹ thuật phụ trách
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
              >
                <option value="">-- Chưa phân công --</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name || s.email}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nội dung yêu cầu &amp; Ghi chú tư vấn
              </label>
              <textarea
                rows={10}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú nhu cầu khách hàng, chính sách chiết khấu, quà tặng kèm..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Lưu toàn bộ cập nhật</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
