'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Upload,
  Image as ImageIcon,
  Save,
  X,
  Loader2,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import {
  BANNER_GRADIENT_PRESETS,
  type HomeBannerItem,
} from '@/lib/banners-data';
import {
  saveHomeBannerAction,
  toggleHomeBannerAction,
  moveHomeBannerAction,
  deleteHomeBannerAction,
} from '@/lib/actions/admin-banners';

const QUICK_IMAGES = [
  { label: 'PC Gaming Hero', url: '/images/hero-pc.jpg' },
  { label: 'VGA ROG Strix', url: '/images/gpu-strix.jpg' },
  { label: 'PC Neon Build', url: '/images/build-neon.jpg' },
  { label: 'CPU Box', url: '/images/cpu-box.jpg' },
  { label: 'Màn hình Gaming', url: '/images/cat-monitor.jpg' },
];

const EMPTY_FORM: Partial<HomeBannerItem> = {
  id: '',
  titleLine1: '',
  titleLine2: '',
  subtitle: '',
  imageUrl: '/images/hero-pc.jpg',
  primaryCtaText: 'Build PC ngay',
  primaryCtaLink: '/build-pc',
  secondaryCtaText: 'Tư vấn AI',
  secondaryCtaAction: 'ai-chat',
  secondaryCtaLink: '',
  bgGradient: BANNER_GRADIENT_PRESETS[0].value,
  is_active: true,
};

export function BannerManager({ initialBanners }: { initialBanners: HomeBannerItem[] }) {
  const router = useRouter();
  const [banners, setBanners] = useState<HomeBannerItem[]>(initialBanners);
  const [editing, setEditing] = useState<Partial<HomeBannerItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleOpenNew = () => {
    setEditing({ ...EMPTY_FORM });
  };

  const handleOpenEdit = (item: HomeBannerItem) => {
    setEditing({ ...item });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      alert('Kích thước ảnh tối đa 4MB.');
      return;
    }

    setUploading(true);
    try {
      const dataUrl: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Không đọc được file ảnh'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataUrl,
          folder: 'banners',
          slug: `hero-banner`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.url) {
        throw new Error(json.message || 'Tải ảnh lên thất bại');
      }
      setEditing((prev) => (prev ? { ...prev, imageUrl: json.url } : prev));
      showNotice('Đã tải ảnh banner lên máy chủ thành công!');
    } catch (err: any) {
      alert(err?.message || 'Lỗi tải ảnh lên');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await saveHomeBannerAction(editing);
      if (res.banners) setBanners(res.banners);
      setEditing(null);
      showNotice('Đã lưu banner và đồng bộ trực tiếp lên trang chủ!');
      router.refresh();
    } catch (err: any) {
      alert(err?.message || 'Lỗi lưu banner');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: HomeBannerItem) => {
    setBusyId(item.id);
    try {
      const res = await toggleHomeBannerAction(item.id, !item.is_active);
      if (res.banners) setBanners(res.banners);
      showNotice(item.is_active ? 'Đã ẩn banner khỏi trang chủ.' : 'Đã bật hiển thị banner trên trang chủ.');
      router.refresh();
    } catch (err: any) {
      alert(err?.message || 'Lỗi cập nhật trạng thái');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (id: string, dir: 'up' | 'down') => {
    setBusyId(id);
    try {
      const res = await moveHomeBannerAction(id, dir);
      if (res.banners) setBanners(res.banners);
      router.refresh();
    } catch (err: any) {
      alert(err?.message || 'Lỗi sắp xếp banner');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: HomeBannerItem) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa banner "${item.titleLine1}"?`)) return;
    setBusyId(item.id);
    try {
      const res = await deleteHomeBannerAction(item.id);
      if (res.banners) setBanners(res.banners);
      showNotice('Đã xóa banner thành công.');
      router.refresh();
    } catch (err: any) {
      alert(err?.message || 'Lỗi xóa banner');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Danh sách Banner Trang chủ ({banners.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Khi bật từ 2 banner trở lên, trang chủ tự động hiển thị dạng Slider chuyển ảnh kèm nút điều hướng.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Banner mới</span>
        </button>
      </div>

      {/* Editor Modal / Inline Card */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border-2 border-blue-200 shadow-md p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-blue-600" />
              {editing.id ? 'Chỉnh sửa Banner Trang chủ' : 'Thêm Banner Trang chủ mới'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Live Preview */}
          <div
            className="rounded-xl p-5 sm:p-6 text-white grid grid-cols-1 md:grid-cols-2 gap-5 items-center overflow-hidden"
            style={{ background: editing.bgGradient || BANNER_GRADIENT_PRESETS[0].value }}
          >
            <div>
              <div className="text-[10px] uppercase tracking-wider font-bold text-sky-300 mb-1.5">
                Xem trước trên trang chủ
              </div>
              <div className="text-xl sm:text-2xl font-black leading-tight">
                <div>{editing.titleLine1 || 'Tiêu đề chính dòng 1'}</div>
                <div className="text-sky-300">{editing.titleLine2 || 'Tiêu đề nổi bật dòng 2'}</div>
              </div>
              <p className="text-xs text-slate-200 mt-2 line-clamp-2">
                {editing.subtitle || 'Mô tả ngắn về chương trình hoặc ưu điểm của cửa hàng...'}
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                <span className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold">
                  {editing.primaryCtaText || 'Build PC ngay'} →
                </span>
                {editing.secondaryCtaText && (
                  <span className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/25 text-white text-xs font-semibold">
                    {editing.secondaryCtaText}
                  </span>
                )}
              </div>
            </div>
            <div className="relative h-48 rounded-xl overflow-hidden border border-white/15 bg-slate-900">
              <img
                src={editing.imageUrl || '/images/hero-pc.jpg'}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-xl brightness-75 scale-110 pointer-events-none"
              />
              <img
                src={editing.imageUrl || '/images/hero-pc.jpg'}
                alt="Xem trước banner"
                className="relative z-10 w-full h-full object-contain"
                onError={(e) => {
                  e.currentTarget.src = '/images/hero-pc.jpg';
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tiêu đề dòng 1 (*)</label>
              <input
                type="text"
                required
                value={editing.titleLine1 || ''}
                onChange={(e) => setEditing({ ...editing, titleLine1: e.target.value })}
                placeholder="VD: Linh kiện chính hãng"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tiêu đề nổi bật dòng 2</label>
              <input
                type="text"
                value={editing.titleLine2 || ''}
                onChange={(e) => setEditing({ ...editing, titleLine2: e.target.value })}
                placeholder="VD: Tư vấn AI tương thích 24/7"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Mô tả ngắn</label>
              <textarea
                rows={2}
                value={editing.subtitle || ''}
                onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                placeholder="Mô tả hiển thị dưới tiêu đề..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div className="md:col-span-2 space-y-2">
              <label className="block font-semibold text-slate-700">Hình ảnh Banner (URL hoặc tải ảnh từ máy)</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={editing.imageUrl || ''}
                  onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                  placeholder="/images/hero-pc.jpg hoặc https://..."
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
                />
                <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer shrink-0">
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span>{uploading ? 'Đang tải...' : 'Tải ảnh từ máy'}</span>
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" disabled={uploading} />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500 mr-1">Chọn nhanh:</span>
                {QUICK_IMAGES.map((img) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setEditing({ ...editing, imageUrl: img.url })}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                      editing.imageUrl === img.url
                        ? 'bg-blue-50 border-blue-400 text-blue-700 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {img.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Chữ nút chính</label>
              <input
                type="text"
                value={editing.primaryCtaText || ''}
                onChange={(e) => setEditing({ ...editing, primaryCtaText: e.target.value })}
                placeholder="Build PC ngay"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Đường dẫn nút chính</label>
              <input
                type="text"
                value={editing.primaryCtaLink || ''}
                onChange={(e) => setEditing({ ...editing, primaryCtaLink: e.target.value })}
                placeholder="/build-pc hoặc /khuyen-mai"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Chữ nút phụ (để trống nếu ẩn)</label>
              <input
                type="text"
                value={editing.secondaryCtaText || ''}
                onChange={(e) => setEditing({ ...editing, secondaryCtaText: e.target.value })}
                placeholder="Tư vấn AI"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hành động nút phụ</label>
              <select
                value={editing.secondaryCtaAction || 'ai-chat'}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    secondaryCtaAction: e.target.value === 'link' ? 'link' : 'ai-chat',
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
              >
                <option value="ai-chat">Mở khung chat PCHub AI</option>
                <option value="link">Mở đường dẫn liên kết</option>
              </select>
            </div>

            {editing.secondaryCtaAction === 'link' && (
              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Đường dẫn nút phụ</label>
                <input
                  type="text"
                  value={editing.secondaryCtaLink || ''}
                  onChange={(e) => setEditing({ ...editing, secondaryCtaLink: e.target.value })}
                  placeholder="/search?category=gpu"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
            )}

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1.5">Tông màu nền Banner</label>
              <div className="flex flex-wrap gap-2">
                {BANNER_GRADIENT_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setEditing({ ...editing, bgGradient: preset.value })}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                      editing.bgGradient === preset.value
                        ? 'border-blue-500 bg-blue-50 text-blue-800 font-semibold'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-white shadow-xs"
                      style={{ background: preset.value }}
                    />
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={editing.is_active ?? true}
                  onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <span>Hiển thị banner này ngay trên trang chủ</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? 'Đang lưu...' : 'Lưu & Áp dụng ngay'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Banners List */}
      <div className="space-y-4">
        {banners.map((item, idx) => {
          const isBusy = busyId === item.id;
          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden hover:border-blue-200 transition-all"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Visual thumbnail */}
                <div
                  className="lg:col-span-4 p-4 flex items-center justify-center relative"
                  style={{ background: item.bgGradient }}
                >
                  <div className="relative w-full h-36 rounded-xl overflow-hidden border border-white/20 shadow-md bg-slate-900">
                    <img
                      src={item.imageUrl}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover blur-lg brightness-75 scale-110 pointer-events-none"
                    />
                    <img
                      src={item.imageUrl}
                      alt={item.titleLine1}
                      className="relative z-10 w-full h-full object-contain"
                      onError={(e) => {
                        e.currentTarget.src = '/images/hero-pc.jpg';
                      }}
                    />
                  </div>
                  <span className="absolute top-3 left-3 z-20 px-2 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] font-bold">
                    Slide #{idx + 1}
                  </span>
                </div>

                {/* Details */}
                <div className="lg:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          {item.titleLine1}{' '}
                          {item.titleLine2 && <span className="text-blue-600">— {item.titleLine2}</span>}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.subtitle}</p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 border ${
                          item.is_active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {item.is_active ? 'Đang hiển thị' : 'Đang ẩn'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 mt-3 text-[11px] text-slate-600">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 font-medium">
                        Nút chính: <strong>{item.primaryCtaText}</strong> ({item.primaryCtaLink})
                      </span>
                      {item.secondaryCtaText && (
                        <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 font-medium">
                          Nút phụ: <strong>{item.secondaryCtaText}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleOpenEdit(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Chỉnh sửa</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggle(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        {item.is_active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{item.is_active ? 'Ẩn' : 'Bật hiển thị'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy || idx === 0}
                        onClick={() => handleMove(item.id, 'up')}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-600 cursor-pointer"
                        title="Đẩy lên trước"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || idx === banners.length - 1}
                        onClick={() => handleMove(item.id, 'down')}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-600 cursor-pointer"
                        title="Đẩy xuống sau"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href="/"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600"
                      >
                        <span>Xem trên trang chủ</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      {banners.length > 1 && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Xóa banner"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
