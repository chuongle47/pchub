export interface PromoItem {
  id: string;
  title: string;
  tag: string;
  badgeType: 'hot' | 'dont_miss' | 'holiday' | 'percent';
  discountText: string;
  image: string;
  validUntil: string;
  category: 'holiday' | 'sale_hot' | 'bogo' | 'percent';
  couponCode?: string;
  description: string;
  is_active?: boolean;
  products?: Array<{
    name: string;
    originalPrice: number;
    salePrice: number;
    discountPercent: number;
    image: string;
  }>;
}

export const DEFAULT_PROMOTIONS: PromoItem[] = [
  {
    id: 'promo-hero-1',
    title: 'PCHub Siêu Đại Tiệc: Mua Combo Main + CPU Tặng RAM DDR5, Giảm 500K Hóa Đơn Từ 15 Triệu',
    tag: 'MUA 1 TẶNG 1 • GIẢM ĐẾN 50%',
    badgeType: 'hot',
    discountText: 'Giảm 500K + Tặng RAM',
    image: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=1200&q=80',
    validUntil: '30/11/2026',
    category: 'bogo',
    couponCode: 'PCHUBMEGASALE',
    is_active: true,
    description:
      'Chương trình tri ân khách hàng build PC: Nhận ngay thanh RAM DDR5 16GB trị giá 1.450.000₫ khi mua combo CPU Intel Gen 14 hoặc AMD Ryzen 7000 kèm Bo mạch chủ. Áp dụng cho cả đơn hàng online và tại showroom.',
    products: [
      {
        name: 'CPU Intel Core i7-14700K + Mainboard Z790 AORUS ELITE AX',
        originalPrice: 19800000,
        salePrice: 16900000,
        discountPercent: 15,
        image: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=400&q=80',
      },
      {
        name: 'CPU AMD Ryzen 7 7800X3D + Mainboard B650 TUF GAMING',
        originalPrice: 17500000,
        salePrice: 14990000,
        discountPercent: 14,
        image: 'https://images.unsplash.com/photo-1555680202-c86f0e12f086?auto=format&fit=crop&w=400&q=80',
      },
    ],
  },
  {
    id: 'promo-hero-2',
    title: 'PCHub Khao Tiệc Mua 1 Tặng 1: Mua Tản Nước AIO Tặng Fan ARGB Cao Cấp',
    tag: 'MUA 1 TẶNG 1',
    badgeType: 'hot',
    discountText: 'Mua 1 Tặng 1',
    image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=800&q=80',
    validUntil: '30/11/2026',
    category: 'bogo',
    couponCode: 'BOGOCOOLING',
    is_active: true,
    description:
      'Mua tản nhiệt nước AIO 240mm hoặc 360mm bất kỳ, tặng ngay bộ 3 quạt tản nhiệt case ARGB đồng bộ màu sắc. Chụp màn hình đơn hàng gửi Fanpage để nhận quà!',
    products: [
      {
        name: 'Tản nhiệt nước DeepCool LT720 360mm ARGB White',
        originalPrice: 3450000,
        salePrice: 2890000,
        discountPercent: 16,
        image: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=400&q=80',
      },
    ],
  },
  {
    id: 'promo-hero-3',
    title: 'Mùa Hè Công Nghệ (Summer Deal): Giảm Đến 25% Màn Hình Gaming 144Hz - 240Hz',
    tag: 'SUMMER DEAL • GIẢM 25%',
    badgeType: 'dont_miss',
    discountText: 'Giảm Đến 25%',
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=600&q=80',
    validUntil: '05/12/2026',
    category: 'holiday',
    couponCode: 'SUMMER25',
    is_active: true,
    description:
      'Nâng cấp góc làm việc và giải trí với các dòng màn hình gaming IPS, OLED từ Dell, LG, Asus ROG và Samsung Odyssey với tần số quét 165Hz - 240Hz.',
    products: [
      {
        name: 'Màn hình ASUS TUF Gaming VG27AQ 27 inch 2K 165Hz IPS',
        originalPrice: 8490000,
        salePrice: 6390000,
        discountPercent: 25,
        image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=400&q=80',
      },
    ],
  },
  {
    id: 'promo-hero-4',
    title: 'Back To School: Sale Cực Cool Cho Học Sinh Sinh Viên Giảm Đến 50%, Mua 1 Tặng 1 Combo Phím Chuột',
    tag: 'BACK TO SCHOOL',
    badgeType: 'dont_miss',
    discountText: 'Giảm Đến 50%',
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=600&q=80',
    validUntil: '15/12/2026',
    category: 'percent',
    couponCode: 'BACK2SCHOOL',
    is_active: true,
    description:
      'Ưu đãi dành riêng cho HSSV chào đón năm học mới: Xuất trình thẻ học sinh/sinh viên nhận ngay voucher giảm 50% phụ kiện gear và combo bàn phím cơ + chuột công thái học.',
    products: [
      {
        name: 'Combo Bàn phím cơ DareU EK87 + Chuột DareU EM908 RGB',
        originalPrice: 1150000,
        salePrice: 575000,
        discountPercent: 50,
        image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=80',
      },
    ],
  },
  {
    id: 'promo-sale-hot-1',
    title: 'Ưu Đãi Cực Mê Cùng VNPay & Thẻ Tín Dụng: Giảm Thêm 200K Cho Đơn Hàng Từ 3 Triệu',
    tag: 'VNPAY • GIẢM 200K',
    badgeType: 'hot',
    discountText: 'Giảm 200K',
    image: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=600&q=80',
    validUntil: '31/12/2026',
    category: 'sale_hot',
    couponCode: 'VNPAY200',
    is_active: true,
    description:
      'Nhập mã VNPAY200 khi quét cổng VNPay-QR hoặc thanh toán bằng thẻ Visa/Mastercard tại bước thanh toán để được giảm trực tiếp 200.000₫.',
  },
  {
    id: 'promo-sale-hot-2',
    title: 'Black Friday Sớm: Giảm Sốc 35% Card Đồ Họa RTX 4070 SUPER & RX 7800 XT',
    tag: 'BLACK FRIDAY 2026',
    badgeType: 'holiday',
    discountText: 'Giảm 35%',
    image: 'https://images.unsplash.com/photo-1587202372616-b43abea06c2a?auto=format&fit=crop&w=600&q=80',
    validUntil: '30/11/2026',
    category: 'percent',
    couponCode: 'BFVGA35',
    is_active: true,
    description:
      'Săn VGA giá hời duy nhất tuần cuối tháng 11. Hỗ trợ trả góp 0% lãi suất qua thẻ tín dụng và bảo hành chính hãng 36 tháng 1 đổi 1.',
  },
  {
    id: 'promo-dont-miss-1',
    title: 'Lễ Hội Công Nghệ Tết Độc Lập: Tặng Balo Gaming + Lót Chuột Cỡ Lớn Khi Build PC Trên 20 Triệu',
    tag: 'TẾT DEAL KHỦNG',
    badgeType: 'holiday',
    discountText: 'Quà 1.2 Triệu',
    image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=600&q=80',
    validUntil: '20/12/2026',
    category: 'holiday',
    is_active: true,
    description:
      'Tặng ngay bộ quà tặng trị giá 1.200.000₫ bao gồm Balo Gaming chống sốc, Bàn di chuột RGB 800x300mm và dây rút cáp gọn gàng.',
  },
  {
    id: 'promo-dont-miss-2',
    title: 'Tuần Lễ Tai Nghe & Loa Gaming: Giảm Đến 40% Cho Thương Hiệu Razer & Logitech G',
    tag: 'AUDIO DEALS',
    badgeType: 'dont_miss',
    discountText: 'Giảm 40%',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    validUntil: '10/12/2026',
    category: 'percent',
    couponCode: 'AUDIO40',
    is_active: true,
    description:
      'Trải nghiệm âm thanh vòm 7.1 đỉnh cao với tai nghe Logitech G Pro X, HyperX Cloud III và Razer BlackShark V2 giảm giá sập sàn.',
  },
];
