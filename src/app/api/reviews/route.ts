import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const QA_PREFIX_REGEX = /^\[QA\|([a-z0-9_-]+)\]\s*/i;

// GET: Lấy danh sách đánh giá & hỏi đáp đã duyệt của sản phẩm từ Supabase
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('productId');
    const productName = searchParams.get('productName') || undefined;

    if (!productId && !productName) {
      return NextResponse.json({ success: true, reviews: [], qa: [] });
    }

    const adminDb = await createAdminClient();

    // 1. Xác định product UUID chính xác
    let resolvedProductId = productId;
    const isUuid =
      productId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId);

    if (!isUuid && productId) {
      const { data: p } = await adminDb
        .from('products')
        .select('id')
        .or(`slug.eq.${productId},sku.eq.${productId}`)
        .maybeSingle();

      if (p) {
        resolvedProductId = p.id;
      }
    }

    if (!resolvedProductId && productName) {
      const { data: p } = await adminDb
        .from('products')
        .select('id')
        .ilike('name', `%${productName}%`)
        .limit(1)
        .maybeSingle();

      if (p) {
        resolvedProductId = p.id;
      }
    }

    if (!resolvedProductId) {
      return NextResponse.json({ success: true, reviews: [], qa: [] });
    }

    // 2. Lấy các mục đã được duyệt (status = 'approved') từ bảng reviews Supabase
    const { data: rows, error } = await adminDb
      .from('reviews')
      .select('id, rating, content, customer_name, reply, created_at, status')
      .eq('product_id', resolvedProductId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Lỗi truy vấn reviews Supabase:', error.message);
      return NextResponse.json({ success: true, reviews: [], qa: [] });
    }

    const reviews: any[] = [];
    const qa: any[] = [];

    for (const r of rows || []) {
      const rawContent = String(r.content || '');
      const qaMatch = rawContent.match(QA_PREFIX_REGEX);
      if (qaMatch) {
        qa.push({
          id: r.id,
          authorName: r.customer_name || 'Khách hàng',
          question: rawContent.replace(QA_PREFIX_REGEX, '').trim(),
          category: qaMatch[1] || 'general',
          createdAt: r.created_at,
          reply: r.reply || null,
        });
      } else {
        reviews.push({
          id: r.id,
          rating: r.rating,
          reviewer: r.customer_name || 'Khách hàng',
          review: rawContent,
          date_created: r.created_at,
          reply: r.reply || null,
        });
      }
    }

    return NextResponse.json(
      {
        success: true,
        reviews,
        qa,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error: any) {
    console.error('Error fetching reviews API:', error);
    return NextResponse.json({ success: false, reviews: [], qa: [], error: error.message }, { status: 500 });
  }
}

// POST: Người dùng gửi đánh giá sao hoặc câu hỏi bình luận mới lên Supabase (chờ Admin duyệt)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      productId,
      reviewer,
      review,
      rating = 5,
      type = 'review',
      qaCategory = 'compatibility',
    } = body;

    if (!productId || !review || !reviewer) {
      return NextResponse.json(
        {
          success: false,
          error: 'Vui lòng điền đầy đủ Họ tên và Nội dung bình luận!',
        },
        { status: 400 }
      );
    }

    const adminDb = await createAdminClient();

    // Xác định UUID của sản phẩm
    let targetProductId = productId;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId);
    if (!isUuid) {
      const { data: prod } = await adminDb
        .from('products')
        .select('id')
        .or(`slug.eq.${productId},sku.eq.${productId}`)
        .maybeSingle();

      if (prod) {
        targetProductId = prod.id;
      }
    }

    // Lấy thông tin user hiện tại nếu có đăng nhập
    let userId: string | null = null;
    try {
      const userClient = await createClient();
      const {
        data: { user },
      } = await userClient.auth.getUser();
      userId = user?.id || null;
    } catch {}

    const safeCategory = ['compatibility', 'warranty', 'shipping', 'general'].includes(qaCategory)
      ? qaCategory
      : 'general';
    const storedContent =
      type === 'qa'
        ? `[QA|${safeCategory}] ${String(review).trim()}`
        : String(review).trim();

    const { data: newReview, error: insertError } = await adminDb
      .from('reviews')
      .insert({
        product_id: targetProductId,
        user_id: userId,
        customer_name: String(reviewer).trim(),
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        content: storedContent,
        status: 'pending', // Mặc định chờ quản trị viên duyệt tại /admin/reviews
      })
      .select('id, rating, content, customer_name, created_at')
      .single();

    if (insertError) {
      console.error('Lỗi lưu review vào Supabase:', insertError);
      return NextResponse.json(
        {
          success: false,
          error: 'Không thể lưu bình luận vào cơ sở dữ liệu. Vui lòng thử lại sau.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      review: {
        id: newReview.id,
        rating: newReview.rating,
        reviewer: newReview.customer_name,
        review: String(review).trim(),
        date_created: newReview.created_at,
      },
      message:
        'Gửi bình luận thành công! Nội dung của bạn đang chờ quản trị viên phê duyệt trước khi hiển thị công khai.',
    });
  } catch (error: any) {
    console.error('Error posting review API:', error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Có lỗi xảy ra khi gửi bình luận',
      },
      { status: 500 }
    );
  }
}
