import React from 'react';
import Link from 'next/link';
import { ExternalLink, Image as ImageIcon } from 'lucide-react';
import { getHomeBannersAction } from '@/lib/actions/admin-banners';
import { BannerManager } from '@/components/admin/banners/BannerManager';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Quản lý Banner trang chủ | PCHub Admin',
};

export default async function AdminBannersPage() {
  const banners = await getHomeBannersAction();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ImageIcon className="w-6 h-6 text-blue-600" />
            <span>Quản lý Banner Trang chủ</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Thêm, chỉnh sửa hình ảnh, tiêu đề, nút kêu gọi hành động và thứ tự trình chiếu Banner trên trang chủ PCHub.
          </p>
        </div>

        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Xem Trang chủ</span>
        </Link>
      </div>

      <BannerManager initialBanners={banners} />
    </div>
  );
}
