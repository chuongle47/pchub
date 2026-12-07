'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, Plus, Trash2, Loader2, Search, AlertCircle } from 'lucide-react';
import { createQuoteAction } from '@/lib/actions/admin-quotes';

interface Props {
  categories: { id: string; name: string; slug: string }[];
  products: { id: string; name: string; price: number; category_id: string }[];
}

export function QuoteNewForm({ categories, products }: Props) {
  const router = useRouter();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');

  const [items, setItems] = useState<
    { category_id: string; product_id: string; quantity: number; unit_price: number; keyword: string }[]
  >([
    { category_id: categories[0]?.id || '', product_id: '', quantity: 1, unit_price: 0, keyword: '' },
  ]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addItemRow = () => {
    setItems([
      ...items,
      { category_id: categories[0]?.id || '', product_id: '', quantity: 1, unit_price: 0, keyword: '' },
    ]);
  };

  const removeItemRow = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handleCategoryChange = (idx: number, catId: string) => {
    const updated = [...items];
    updated[idx] = {
      ...updated[idx],
      category_id: catId,
      product_id: '',
      unit_price: 0,
      keyword: '',
    };
    setItems(updated);
  };

  const handleProductChange = (idx: number, prodId: string) => {
    const targetProd = products.find((p) => p.id === prodId);
    const updated = [...items];
    updated[idx] = {
      ...updated[idx],
      product_id: prodId,
      unit_price: targetProd ? Number(targetProd.price || 0) : 0,
    };
    setItems(updated);
  };

  const handleQuantityChange = (idx: number, qty: number) => {
    const updated = [...items];
    updated[idx] = { ...updated[idx], quantity: Math.max(qty || 1, 1) };
    setItems(updated);
  };

  const handlePriceChange = (idx: number, unitPrice: number) => {
    const updated = [...items];
    updated[idx] = { ...updated[idx], unit_price: Math.max(unitPrice || 0, 0) };
    setItems(updated);
  };

  const total = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const validItems = items
      .filter((i) => i.product_id && i.category_id)
      .map(({ category_id, product_id, quantity, unit_price }) => ({
        category_id,
        product_id,
        quantity,
        unit_price,
      }));

    if (validItems.length === 0) {
      setError('Vui lòng chọn ít nhất 1 linh kiện hợp lệ trong kho sản phẩm.');
      setSaving(false);
      return;
    }

    try {
      const res = await createQuoteAction(
        {
          customer_name: customerName,
          phone,
          email,
          note,
        },
        validItems
      );

      router.push(`/admin/quotes/${res.id}`);
    } catch (err: any) {
      setError(err.message || 'Lỗi khi tạo báo giá.');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl animate-in fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/quotes"
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Tạo Báo Giá Cấu Hình Mới</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Chọn linh kiện chuẩn từ kho sản phẩm, tùy chỉnh đơn giá chiết khấu để gửi báo giá cho khách hàng.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all disabled:opacity-50 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Lưu &amp; Tạo báo giá</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Customer Info */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
          1. Thông tin khách hàng
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Họ tên khách hàng *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Số điện thoại / Zalo *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0988888888"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email nhận báo giá
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="khachhang@gmail.com"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Ghi chú nhu cầu &amp; chính sách ưu đãi
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ví dụ: Build dàn PC chơi game 2K / đồ họa Premiere, miễn phí lắp ráp & cài đặt..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Component Selection Table */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              2. Bảng linh kiện cấu hình
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Chọn danh mục, lọc tên linh kiện và điều chỉnh số lượng hoặc đơn giá báo khách.
            </p>
          </div>
          <button
            type="button"
            onClick={addItemRow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm dòng linh kiện</span>
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const kw = item.keyword.trim().toLowerCase();
            const filteredProds = products.filter(
              (p) =>
                p.category_id === item.category_id &&
                (!kw || p.name.toLowerCase().includes(kw))
            );

            return (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row items-center gap-2.5">
                  <div className="w-full sm:w-48">
                    <select
                      value={item.category_id}
                      onChange={(e) => handleCategoryChange(idx, e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-500"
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
                      value={item.keyword}
                      onChange={(e) => {
                        const updated = [...items];
                        updated[idx] = { ...updated[idx], keyword: e.target.value };
                        setItems(updated);
                      }}
                      placeholder="Lọc nhanh tên..."
                      className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex-1 w-full">
                    <select
                      value={item.product_id}
                      onChange={(e) => handleProductChange(idx, e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    >
                      <option value="">-- Chọn linh kiện trong kho ({filteredProds.length}) --</option>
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
                        value={item.quantity}
                        onChange={(e) => handleQuantityChange(idx, Number(e.target.value))}
                        className="w-16 bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-900 text-center font-bold focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-500">Đơn giá báo (₫):</span>
                      <input
                        type="number"
                        min={0}
                        step={10000}
                        value={item.unit_price}
                        onChange={(e) => handlePriceChange(idx, Number(e.target.value))}
                        className="w-36 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="font-bold text-blue-600 text-xs">
                      Thành tiền: {Number(item.unit_price * item.quantity).toLocaleString('vi-VN')} ₫
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItemRow(idx)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Xóa dòng"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-sm font-bold text-slate-900">
          <span>Tổng tiền dự toán báo giá:</span>
          <span className="text-blue-600 text-lg font-extrabold font-mono">
            {Number(total).toLocaleString('vi-VN')} ₫
          </span>
        </div>
      </div>
    </form>
  );
}
