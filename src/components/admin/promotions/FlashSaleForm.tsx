'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  Zap,
  Clock,
  Sparkles,
  Loader2,
  AlertCircle,
  Upload,
} from 'lucide-react';
import { readLocalImageFile } from '@/lib/image-upload';
import {
  createFlashSaleAction,
  updateFlashSaleAction,
} from '@/lib/actions/admin-promotions';

interface Props {
  initialData?: any;
  initialItems?: any[];
  allProducts: { id: string; name: string; price: number; stock: number }[];
}

export function FlashSaleForm({ initialData, initialItems = [], allProducts }: Props) {
  const router = useRouter();
  const isEditing = Boolean(initialData?.id);

  const [name, setName] = useState(initialData?.name || '');
  const [bannerUrl, setBannerUrl] = useState(initialData?.banner_url || '');

  // Format ISO to datetime-local
  const toLocalInput = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const [startsAt, setStartsAt] = useState(
    toLocalInput(initialData?.starts_at) || new Date().toISOString().slice(0, 16)
  );
  const [endsAt, setEndsAt] = useState(
    toLocalInput(initialData?.ends_at) ||
      new Date(Date.now() + 48 * 3600 * 1000).toISOString().slice(0, 16)
  );
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);

  // Sale items: array of { product_id, sale_price, quantity_limit }
  const [items, setItems] = useState<
    { product_id: string; sale_price: number; quantity_limit: number }[]
  >(
    initialItems.map((i) => ({
      product_id: i.product_id,
      sale_price: i.sale_price,
      quantity_limit: i.quantity_limit,
    }))
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addItemRow = () => {
    const first = allProducts[0];
    setItems([
      ...items,
      {
        product_id: first?.id || '',
        sale_price: first ? Math.round(first.price * 0.85) : 0,
        quantity_limit: 5,
      },
    ]);
  };

  const removeItemRow = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handleProductChange = (idx: number, prodId: string) => {
    const p = allProducts.find((item) => item.id === prodId);
    const updated = [...items];
    updated[idx].product_id = prodId;
    updated[idx].sale_price = p ? Math.round(p.price * 0.85) : 0; // Default 15% off
    setItems(updated);
  };

  const handlePriceChange = (idx: number, val: number) => {
    const updated = [...items];
    updated[idx].sale_price = val;
    setItems(updated);
  };

  const handleLimitChange = (idx: number, val: number) => {
    const updated = [...items];
    updated[idx].quantity_limit = Math.max(val, 1);
    setItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const validItems = items.filter((i) => i.product_id && i.sale_price > 0);
    if (validItems.length === 0) {
      setError('Vui lòng thêm ít nhất 1 sản phẩm với giá sale lớn hơn 0.');
      setSaving(false);
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        banner_url: bannerUrl.trim() || null,
        starts_at: new Date(startsAt).toISOString(),
        ends_at: new Date(endsAt).toISOString(),
        is_active: isActive,
      };

      const res = isEditing
        ? await updateFlashSaleAction(initialData.id, payload, validItems)
        : await createFlashSaleAction(payload, validItems);

      if (!res?.success) {
        setError(res?.error || 'Lỗi khi lưu chiến dịch Flash Sale.');
        setSaving(false);
        return;
      }

      router.push('/admin/flash-sales');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi lưu chiến dịch');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl animate-in fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/flash-sales"
            className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {isEditing ? `Sửa Flash Sale: ${initialData.name}` : 'Tạo Chiến Dịch Flash Sale Mới'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Thiết lập khung giờ vàng, giá xả kho và danh sách linh kiện giảm giá sốc
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1e40af] text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{isEditing ? 'Lưu thay đổi' : 'Kích hoạt Flash Sale'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Campaign Details */}
      <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-4">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-500" />
          <span>Cấu hình chiến dịch</span>
        </h2>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Tên chương trình Flash Sale <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ví dụ: Giờ Vàng Xả Kho Linh Kiện PC - Giảm Đến 40%"
            className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Thời gian bắt đầu <span className="text-rose-500">*</span>
            </label>
            <input
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Thời gian kết thúc <span className="text-rose-500">*</span>
            </label>
            <input
              type="datetime-local"
              required
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Banner chương trình (Dán URL hoặc chọn ảnh từ máy)
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="https://images.unsplash.com/photo-... hoặc chọn ảnh từ máy"
              className="flex-1 bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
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
                    setBannerUrl(dataUrl);
                  } catch (err: any) {
                    setError(err.message || 'Không thể tải ảnh từ máy.');
                  } finally {
                    e.target.value = '';
                  }
                }}
              />
            </label>
          </div>
          {bannerUrl && (
            <div className="mt-2.5 flex items-center gap-3 p-2 rounded-lg bg-slate-50 border border-slate-200">
              <img
                src={bannerUrl}
                alt="Banner preview"
                className="w-28 h-16 rounded object-cover border border-slate-200 bg-white shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium text-slate-700 truncate">Xem trước ảnh banner</p>
                <button
                  type="button"
                  onClick={() => setBannerUrl('')}
                  className="text-[11px] font-semibold text-rose-600 hover:underline mt-0.5 cursor-pointer"
                >
                  Xóa ảnh
                </button>
              </div>
            </div>
          )}
        </div>

        <label className="flex items-center gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="w-4 h-4 rounded text-[#1D4ED8] bg-white border-slate-300 focus:ring-[#1D4ED8]"
          />
          <div>
            <span className="text-xs font-semibold text-slate-900 block">Kích hoạt hiển thị chiến dịch</span>
            <span className="text-[11px] text-slate-500">Đồng hồ đếm ngược và giá sale sẽ tự động bật khi tới giờ</span>
          </div>
        </label>
      </div>

      {/* Sale Products Selection */}
      <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Sản phẩm tham gia Flash Sale ({items.length})
          </h2>
          <button
            type="button"
            onClick={addItemRow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] border border-blue-200 text-xs font-semibold cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm sản phẩm</span>
          </button>
        </div>

        <div className="space-y-3">
          {items.length === 0 && (
            <div className="p-6 text-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 text-xs text-slate-500">
              Chưa có sản phẩm nào. Bấm <strong>+ Thêm sản phẩm</strong> để chọn linh kiện đưa vào Flash Sale.
            </div>
          )}

          {items.map((item, idx) => {
            const prod = allProducts.find((p) => p.id === item.product_id);
            const discountPercent = prod && item.sale_price > 0 && item.sale_price < prod.price
              ? Math.round((1 - item.sale_price / prod.price) * 100)
              : 0;

            return (
              <div key={idx} className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="flex-1 w-full">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Chọn sản phẩm</label>
                  <select
                    value={item.product_id}
                    onChange={(e) => handleProductChange(idx, e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                  >
                    <option value="" className="bg-white text-slate-900">-- Chọn linh kiện --</option>
                    {allProducts.map((p) => (
                      <option key={p.id} value={p.id} className="bg-white text-slate-900">
                        {p.name} (Gốc: {Number(p.price).toLocaleString('vi-VN')} ₫)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="w-full sm:w-40">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Giá Sale (VNĐ)</label>
                  <input
                    type="number"
                    min={0}
                    value={item.sale_price}
                    onChange={(e) => handlePriceChange(idx, Number(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-rose-600 font-bold focus:outline-none focus:border-[#1D4ED8]"
                  />
                  {discountPercent > 0 && (
                    <span className="text-[11px] text-emerald-600 font-semibold block mt-0.5">
                      Giảm {discountPercent}%
                    </span>
                  )}
                </div>

                <div className="w-full sm:w-28">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Giới hạn suất</label>
                  <input
                    type="number"
                    min={1}
                    value={item.quantity_limit}
                    onChange={(e) => handleLimitChange(idx, Number(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-bold text-center focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => removeItemRow(idx)}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg self-end sm:self-center cursor-pointer transition-colors"
                  title="Xóa dòng"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </form>
  );
}