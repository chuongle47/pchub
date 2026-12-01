'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Tag,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  Calendar,
  CheckCircle2,
  X,
  Save,
  Loader2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import type { PromoItem } from '@/lib/promotions-data';
import {
  savePromotionCampaignAction,
  deletePromotionCampaignAction,
} from '@/lib/actions/admin-promotions';
import { readLocalImageFile } from '@/lib/image-upload';

interface Props {
  initialPromotions: PromoItem[];
}

const EMPTY_FORM: PromoItem = {
  id: '',
  title: '',
  tag: 'SALE HOT',
  badgeType: 'hot',
  discountText: 'Giảm 20%',
  image: '',
  validUntil: '31/12/2026',
  category: 'sale_hot',
  couponCode: '',
  description: '',
  is_active: true,
};

export function PromotionManager({ initialPromotions }: Props) {
  const router = useRouter();
  const [promotions, setPromotions] = useState<PromoItem[]>(initialPromotions);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PromoItem>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, id: '' });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (item: PromoItem) => {
    setForm({
      ...item,
      couponCode: item.couponCode || '',
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await savePromotionCampaignAction(form);
      if (res.success && res.item) {
        setPromotions((prev) => {
          const exists = prev.some((p) => p.id === res.item.id);
          return exists
            ? prev.map((p) => (p.id === res.item.id ? res.item : p))
            : [res.item, ...prev];
        });
        setModalOpen(false);
        router.refresh();
      }
    } catch (err: any) {
      setError(err.message || 'Lỗi khi lưu chương trình khuyến mãi.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Bạn có chắc muốn xóa chương trình "${title}"?`)) return;
    setDeletingId(id);
    try {
      await deletePromotionCampaignAction(id);
      setPromotions((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Không thể xóa chương trình.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Danh sách Banner &amp; Chương trình Khuyến mãi ({promotions.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1e40af] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm chương trình khuyến mãi</span>
          </button>
        </div>

        {promotions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Chưa có chương trình khuyến mãi nào. Bấm{' '}
            <button onClick={openCreate} className="text-blue-600 font-semibold hover:underline cursor-pointer">
              + Thêm chương trình khuyến mãi
            </button>{' '}
            để tạo mới.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {promotions.map((item) => (
              <div
                key={item.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-20 h-14 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-100"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold uppercase">
                        {item.tag}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                        {item.discountText}
                      </span>
                      {item.couponCode && (
                        <span className="font-mono text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {item.couponCode}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-slate-900 line-clamp-1">{item.title}</p>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Hạn: {item.validUntil}
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {item.is_active === false ? 'Đang ẩn' : 'Đang hiển thị'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href="/khuyen-mai"
                    target="_blank"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium transition-colors"
                    title="Xem ngoài trang chủ khuyến mãi"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Sửa</span>
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => handleDelete(item.id, item.title)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                    title="Xóa chương trình"
                  >
                    {deletingId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Promotion Modal */}
      {modalOpen && (
        <div
          style={{ zIndex: 9999, padding: '24px 16px' }}
          className="fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-base font-bold text-slate-900">
                {form.id ? 'Chỉnh sửa chương trình khuyến mãi' : 'Thêm chương trình khuyến mãi mới'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tên chương trình khuyến mãi <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ví dụ: Siêu Sale Cuối Tuần: Giảm 500K Khi Build PC Gaming"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nhãn nổi bật (Tag)
                  </label>
                  <input
                    type="text"
                    value={form.tag}
                    onChange={(e) => setForm({ ...form, tag: e.target.value })}
                    placeholder="MUA 1 TẶNG 1 • SALE HOT"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mức ưu đãi hiển thị
                  </label>
                  <input
                    type="text"
                    value={form.discountText}
                    onChange={(e) => setForm({ ...form, discountText: e.target.value })}
                    placeholder="Giảm 500K / Mua 1 Tặng 1"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Danh mục lọc
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        category: e.target.value as PromoItem['category'],
                        badgeType:
                          e.target.value === 'sale_hot' || e.target.value === 'bogo'
                            ? 'hot'
                            : 'dont_miss',
                      })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                  >
                    <option value="sale_hot" className="bg-white text-slate-900">Sale Hot Hôm Nay</option>
                    <option value="bogo" className="bg-white text-slate-900">Mua 1 Tặng 1</option>
                    <option value="holiday" className="bg-white text-slate-900">Dịp Lễ &amp; Sự Kiện</option>
                    <option value="percent" className="bg-white text-slate-900">Giảm Sâu Theo %</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mã giảm giá (Tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={form.couponCode || ''}
                    onChange={(e) => setForm({ ...form, couponCode: e.target.value.toUpperCase() })}
                    placeholder="PCHUBSALE"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Hạn áp dụng
                  </label>
                  <input
                    type="text"
                    value={form.validUntil}
                    onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                    placeholder="31/12/2026"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Ảnh Banner (Dán URL hoặc chọn ảnh từ máy)
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    placeholder="https://images.unsplash.com/... hoặc chọn ảnh từ máy"
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                  />
                  <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer transition-colors shrink-0">
                    <Upload className="w-4 h-4 text-[#1D4ED8]" />
                    <span>Chọn ảnh từ máy</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await readLocalImageFile(file);
                          setForm((prev) => ({ ...prev, image: dataUrl }));
                        } catch (err: any) {
                          setError(err.message || 'Không thể đọc tệp ảnh.');
                        } finally {
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                </div>
                {form.image && (
                  <div className="mt-2.5 flex items-center gap-3 p-2 rounded-lg bg-slate-50 border border-slate-200">
                    <img
                      src={form.image}
                      alt="Preview"
                      className="w-24 h-14 rounded object-cover border border-slate-200 bg-white shrink-0"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, image: '' })}
                      className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Xóa ảnh
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mô tả chi tiết chương trình
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Nhập điều kiện áp dụng, quà tặng kèm và hướng dẫn nhận ưu đãi..."
                  className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1e40af] text-white text-xs font-semibold shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{form.id ? 'Lưu thay đổi' : 'Thêm chương trình'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
