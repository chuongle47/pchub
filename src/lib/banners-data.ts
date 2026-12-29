export interface HomeBannerItem {
  id: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  imageUrl: string;
  primaryCtaText: string;
  primaryCtaLink: string;
  secondaryCtaText?: string;
  secondaryCtaAction?: 'ai-chat' | 'link';
  secondaryCtaLink?: string;
  bgGradient: string;
  is_active: boolean;
  sort_order: number;
}

export const BANNER_GRADIENT_PRESETS = [
  {
    label: 'Xanh PCHub (Mặc định)',
    value: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #1d4ed8 100%)',
  },
  {
    label: 'Tím Gaming Neon',
    value: 'linear-gradient(135deg, #0f172a 0%, #312e81 50%, #6d28d9 100%)',
  },
  {
    label: 'Đỏ Đen ROG Esports',
    value: 'linear-gradient(135deg, #0f172a 0%, #7f1d1d 55%, #dc2626 100%)',
  },
  {
    label: 'Xanh Ngọc Workstation',
    value: 'linear-gradient(135deg, #0f172a 0%, #134e4a 55%, #0284c7 100%)',
  },
  {
    label: 'Cam Vàng Flash Sale',
    value: 'linear-gradient(135deg, #1e1b4b 0%, #9a3412 55%, #ea580c 100%)',
  },
];

export const DEFAULT_HOME_BANNERS: HomeBannerItem[] = [
  {
    id: 'banner-hero-default-1',
    titleLine1: 'Linh kiện chính hãng',
    titleLine2: 'Tư vấn AI tương thích 24/7',
    subtitle:
      'Lựa chọn linh kiện PC chuẩn cấu hình cùng trợ lý Tư vấn AI. Đảm bảo 100% tương thích socket, nguồn và kích thước.',
    imageUrl: '/images/hero-pc.jpg',
    primaryCtaText: 'Build PC ngay',
    primaryCtaLink: '/build-pc',
    secondaryCtaText: 'Tư vấn AI',
    secondaryCtaAction: 'ai-chat',
    secondaryCtaLink: '',
    bgGradient: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #1d4ed8 100%)',
    is_active: true,
    sort_order: 1,
  },
];
