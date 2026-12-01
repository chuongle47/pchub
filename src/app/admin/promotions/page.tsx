import React from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import {
  Tag,
  Zap,
  Ticket,
  Plus,
  ExternalLink,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowRight,
  Image as ImageIcon,
} from 'lucide-react';

export const revalidate = 0;

export default async function AdminPromotionsPage() {
  const supabase = await createClient();

  const [{ data: flashSales }, { data: coupons }] = await Promise.all([
    supabase.from('flash_sales').select('*').order('created_at', { ascending: false }).limit(10),
    supabase.from('coupons').select('*').order('created_at', { ascending: false }).limit(10),
  ]);

  const activeSales = (flashSales || []).filter((s: any) => s.is_active);
  const activeCoupons = (coupons || []).filter((c: any) => c.is_active);

  const bannerCampaigns = [
    {
      id: 'promo-hero-1',
      title: 'PCHub Siêu Đại Tiệc: Mua Combo Main + CPU Tặng RAM DDR5, Giảm 500K',
      tag: 'MUA 1 TẶNG 1 • GIẢM ĐẾN 50%',
      code: 'PCHUBMEGASALE',
      validUntil: '30/11/2026',
      status: 'Đang hiển thị',
    },
    {
      id: 'promo-hero-2',
      title: 'PCHub Khao Tiệc Mua 1 Tặng 1: Mua Tản Nước AIO Tặng Fan ARGB Cao Cấp',
      tag: 'MUA 1 TẶNG 1',
      code: 'BOGOCOOLING',
      validUntil: '30/11/2026',
      status: 'Đang hiển thị',
    },
    {
      id: 'promo-hero-3',
      title: 'Mùa Hè Công Nghệ (Summer Deal): Giảm Đến 25% Màn Hình Gaming',
      tag: 'SUMMER DEAL',
      code: 'SUMMER25',
      validUntil: '05/12/2026',
      status: 'Đang hiển thị',
    },
    {
      id: 'promo-hero-4',
      title: 'Back To School: Sale Học Sinh Sinh Viên Giảm Đến 50%',
      tag: 'BACK TO SCHOOL',
      code: 'BACK2SCHOOL',
      validUntil: '15/12/2026',
      status: 'Đang hiển thị',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Khuyến mãi &amp; Banner
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Quản lý chiến dịch ưu đãi, banner trang khuyến mãi và đồng bộ Flash Sale / Mã giảm giá.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/khuyen-mai"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Xem trang Khuyến mãi</span>
          </Link>
          <Link
            href="/admin/flash-sales/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1e40af] text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo Flash Sale mới</span>
          </Link>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Banner &amp; Sự kiện nổi bật</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{bannerCampaigns.length}</p>
            <p className="text-[11px] text-emerald-600 font-medium mt-1">Đang hiển thị trên /khuyen-mai</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <ImageIcon className="w-5 h-5" />
          </div>
        </div>

        <Link
          href="/admin/flash-sales"
          className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex items-center justify-between hover:border-blue-300 transition-colors group"
        >
          <div>
            <p className="text-xs font-medium text-slate-500">Chiến dịch Flash Sale</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{flashSales?.length || 0}</p>
            <p className="text-[11px] text-blue-600 font-medium mt-1 group-hover:underline">
              {activeSales.length} đang hoạt động →
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Zap className="w-5 h-5" />
          </div>
        </Link>

        <Link
          href="/admin/coupons"
          className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex items-center justify-between hover:border-blue-300 transition-colors group"
        >
          <div>
            <p className="text-xs font-medium text-slate-500">Mã giảm giá (Coupon)</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{coupons?.length || 0}</p>
            <p className="text-[11px] text-blue-600 font-medium mt-1 group-hover:underline">
              {activeCoupons.length} mã khả dụng →
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <Ticket className="w-5 h-5" />
          </div>
        </Link>
      </div>

      {/* Hero Banners List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Danh sách Banner &amp; Chương trình Khuyến mãi
            </h2>
          </div>
          <span className="text-xs text-slate-500">{bannerCampaigns.length} chương trình</span>
        </div>

        <div className="divide-y divide-slate-100">
          {bannerCampaigns.map((item) => (
            <div
              key={item.id}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold uppercase">
                    {item.tag}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {item.code}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Hạn: {item.validUntil}
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {item.status}
                  </span>
                </div>
              </div>

              <Link
                href="/khuyen-mai"
                target="_blank"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 shrink-0"
              >
                <span>Xem hiển thị</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Flash Sales Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">Chiến dịch Flash Sale gần đây</h2>
          </div>
          <Link
            href="/admin/flash-sales"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Quản lý chi tiết →
          </Link>
        </div>

        {!flashSales || flashSales.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Chưa có chiến dịch Flash Sale nào trong cơ sở dữ liệu.{' '}
            <Link href="/admin/flash-sales/new" className="text-blue-600 font-semibold hover:underline">
              Tạo chiến dịch đầu tiên →
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {flashSales.map((sale: any) => (
              <div
                key={sale.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{sale.name}</p>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {new Date(sale.starts_at).toLocaleDateString('vi-VN')} -{' '}
                      {new Date(sale.ends_at).toLocaleDateString('vi-VN')}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      sale.is_active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {sale.is_active ? 'Đang chạy' : 'Tạm dừng'}
                  </span>
                  <Link
                    href={`/admin/flash-sales/${sale.id}`}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Chỉnh sửa
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
