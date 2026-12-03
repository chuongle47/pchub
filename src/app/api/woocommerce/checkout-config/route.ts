import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const supabase = await createClient();

    // 1. Lấy phương thức vận chuyển từ bảng shipping_zones Supabase nếu có
    const { data: zones } = await supabase
      .from('shipping_zones')
      .select('id, name, base_fee')
      .eq('is_active', true);

    const shippingMethods = zones && zones.length > 0
      ? zones.map(z => ({
          id: z.id,
          name: z.name,
          label: z.name,
          estimate: '2 - 4 ngày (GHTK / GHN)',
          desc: 'Giao hàng tận nơi toàn quốc',
          price: Number(z.base_fee),
          fee: Number(z.base_fee),
        }))
      : [
          { id: 'standard', name: 'Giao hàng tiêu chuẩn - GHTK / GHN', label: 'Giao hàng tiêu chuẩn - GHTK / GHN', estimate: '2 - 4 ngày', desc: 'Nhận hàng từ 2 - 4 ngày', price: 30000, fee: 30000 },
          { id: 'express', name: 'Giao hàng hỏa tốc 2H - Grab / Ahamove', label: 'Giao hàng hỏa tốc 2H - Grab / Ahamove', estimate: 'Trong 2 giờ (Nội thành)', desc: 'Nhận hàng trong 2 giờ', price: 50000, fee: 50000 },
          { id: 'viettel', name: 'Chuyển phát nhanh Viettel Post', label: 'Chuyển phát nhanh Viettel Post', estimate: '1 - 2 ngày', desc: 'Nhận hàng từ 1 - 2 ngày', price: 35000, fee: 35000 },
        ];

    // 2. Phương thức thanh toán chuẩn Supabase
    const paymentGateways = [
      {
        id: 'cod',
        title: 'Thanh toán khi nhận hàng (COD)',
        description: 'Thanh toán bằng tiền mặt khi nhận hàng tại nhà.',
        icon: '💵',
        color: '#16a34a'
      },
      {
        id: 'vnpay',
        title: 'Thanh toán qua cổng VNPAY (QR / ATM / Visa)',
        description: 'Quét mã VNPAY-QR, thẻ ATM nội địa 40+ ngân hàng hoặc thẻ quốc tế Visa/Mastercard.',
        icon: '💳',
        color: '#005BAA'
      },
      {
        id: 'bacs',
        title: 'Chuyển khoản ngân hàng (VietQR)',
        description: 'Quét mã QR chuyển khoản ngân hàng 24/7.',
        icon: '🏦',
        color: '#2563eb'
      }
    ];

    return NextResponse.json({
      success: true,
      paymentGateways,
      shippingMethods,
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      }
    });
  } catch (error: any) {
    console.error('Error in checkout-config API:', error);
    return NextResponse.json({
      success: true,
      paymentGateways: [
        { id: 'cod', title: 'Thanh toán khi nhận hàng (COD)', description: 'Thanh toán tiền mặt khi nhận hàng', icon: '💵', color: '#16a34a' },
        { id: 'vnpay', title: 'Thanh toán qua cổng VNPAY (QR / ATM / Visa)', description: 'Quét mã VNPAY-QR hoặc thẻ ngân hàng', icon: '💳', color: '#005BAA' },
        { id: 'bacs', title: 'Chuyển khoản ngân hàng', description: 'Chuyển khoản qua số tài khoản ngân hàng', icon: '🏦', color: '#2563eb' }
      ],
      shippingMethods: [
        { id: 'standard', label: 'Giao hàng tiêu chuẩn', fee: 30000 }
      ]
    });
  }
}
