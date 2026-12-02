import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function resolveUserId(): Promise<{ userId: string | null; email: string | null }> {
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: authData } = await supabase.auth.getUser();
  let userId = authData?.user?.id || null;
  let userEmail = authData?.user?.email || null;

  if (!userId) {
    const cookieStore = await cookies();
    const pchubUserCookie = cookieStore.get('pchub-user')?.value;
    if (pchubUserCookie) {
      try {
        const parsed = JSON.parse(decodeURIComponent(pchubUserCookie));
        if (parsed?.id && UUID_REGEX.test(String(parsed.id))) {
          userId = String(parsed.id);
        }
        userEmail = parsed?.email || null;
      } catch {}
    }
  }

  if (!userId && userEmail) {
    const { data: prof } = await admin
      .from('profiles')
      .select('id')
      .eq('email', userEmail)
      .maybeSingle();
    userId = prof?.id || null;
  }

  return { userId, email: userEmail };
}

async function resolveProductUuid(admin: ReturnType<typeof createAdminClient>, idOrSlug: string): Promise<string | null> {
  const val = String(idOrSlug || '').trim();
  if (!val) return null;

  if (UUID_REGEX.test(val)) {
    const { data } = await admin.from('products').select('id').eq('id', val).maybeSingle();
    return data?.id || null;
  }

  const { data } = await admin.from('products').select('id').eq('slug', val).maybeSingle();
  return data?.id || null;
}

function formatWishlistProduct(p: any) {
  const cat = Array.isArray(p.category) ? p.category[0] : p.category;
  const b = Array.isArray(p.brand) ? p.brand[0] : p.brand;
  const images = Array.isArray(p.images) ? p.images : [];
  const mainImage = images[0] || '/images/cpu-box.jpg';
  const salePrice = p.sale_price && Number(p.sale_price) > 0 ? Number(p.sale_price) : null;
  const origPrice = Number(p.price || 0);

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    category_id: cat?.id || p.category_id,
    category_name: cat?.name || 'Linh kiện',
    category_slug: cat?.slug || 'linh-kien',
    brand_id: b?.id || p.brand_id,
    brand_name: b?.name || 'Khác',
    brand_slug: b?.slug || 'khac',
    sku: p.sku || '',
    price: salePrice && salePrice < origPrice ? salePrice : origPrice,
    original_price: origPrice,
    originalPrice: origPrice,
    sale_price: salePrice,
    stock: Number(p.stock ?? 10),
    specs: p.specs || {},
    images,
    image_url: mainImage,
    is_hot: p.is_hot,
    is_active: p.is_active,
    description: p.description,
  };
}

export async function GET() {
  try {
    const { userId } = await resolveUserId();
    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized', ids: [], products: [] },
        { status: 401 }
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('wishlists')
      .select(
        'product_id, created_at, product:products(id, name, slug, sku, price, sale_price, stock, specs, images, description, is_hot, is_active, category:categories(id, name, slug), brand:brands(id, name, slug))'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('GET /api/account/wishlist error:', error);
      return NextResponse.json(
        { success: false, message: error.message, ids: [], products: [] },
        { status: 500 }
      );
    }

    const products = (data || [])
      .map((row: any) => (Array.isArray(row.product) ? row.product[0] : row.product))
      .filter((p: any) => p && p.is_active !== false)
      .map(formatWishlistProduct);

    const ids = products.map((p: any) => p.id);

    return NextResponse.json({
      success: true,
      ids,
      products,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Lỗi tải danh sách yêu thích', ids: [], products: [] },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await resolveUserId();
    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng đăng nhập để lưu sản phẩm yêu thích.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const rawId = String(body.productId || '').trim();
    const rawSlug = String(body.slug || '').trim();

    const admin = createAdminClient();
    let productUuid = await resolveProductUuid(admin, rawId);
    if (!productUuid && rawSlug) {
      productUuid = await resolveProductUuid(admin, rawSlug);
    }

    if (!productUuid) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy sản phẩm để lưu vào yêu thích.' },
        { status: 404 }
      );
    }

    const { error } = await admin
      .from('wishlists')
      .upsert(
        { user_id: userId, product_id: productUuid },
        { onConflict: 'user_id,product_id' }
      );

    if (error) {
      console.error('POST /api/account/wishlist error:', error);
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      id: productUuid,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Không thể lưu yêu thích.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId } = await resolveUserId();
    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const clearAll = searchParams.get('all') === 'true';
    const admin = createAdminClient();

    if (clearAll) {
      const { error } = await admin.from('wishlists').delete().eq('user_id', userId);
      if (error) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    let rawId = searchParams.get('productId') || '';
    let rawSlug = searchParams.get('slug') || '';
    if (!rawId && !rawSlug) {
      try {
        const body = await request.json();
        rawId = String(body?.productId || '');
        rawSlug = String(body?.slug || '');
      } catch {}
    }

    let productUuid = await resolveProductUuid(admin, rawId);
    if (!productUuid && rawSlug) {
      productUuid = await resolveProductUuid(admin, rawSlug);
    }

    if (!productUuid) {
      return NextResponse.json({ success: true });
    }

    const { error } = await admin
      .from('wishlists')
      .delete()
      .eq('user_id', userId)
      .eq('product_id', productUuid);

    if (error) {
      return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: productUuid });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Không thể xóa khỏi yêu thích.' },
      { status: 500 }
    );
  }
}
