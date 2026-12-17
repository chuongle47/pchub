import { NextRequest, NextResponse } from 'next/server';
import { getProducts } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawCategory = searchParams.get('category_id') || searchParams.get('category') || undefined;
    const category_id = (rawCategory === 'tat-ca' || rawCategory === 'all') ? undefined : rawCategory;
    const brand_id = searchParams.get('brand_id') || searchParams.get('brand') || undefined;
    const search = searchParams.get('search') || undefined;
    const slug = searchParams.get('slug') || undefined;
    const idsParam = searchParams.get('ids') || undefined;
    const min_price_str = searchParams.get('min_price');
    const max_price_str = searchParams.get('max_price');
    const sort = searchParams.get('sort') || 'price_asc';
    const page_str = searchParams.get('page');
    const limit_str = searchParams.get('limit');
    const is_sale = searchParams.get('sale') === 'true' ? true : undefined;

    const min_price = min_price_str ? parseFloat(min_price_str) : undefined;
    const max_price = max_price_str ? parseFloat(max_price_str) : undefined;
    const page = page_str ? parseInt(page_str, 10) : 1;
    const ids = idsParam ? idsParam.split(',').filter(Boolean) : undefined;
    const limit = limit_str
      ? parseInt(limit_str, 10)
      : ids && ids.length > 16
      ? Math.min(ids.length, 100)
      : 16;

    const result = await getProducts({
      category_id,
      brand_id,
      search,
      slug,
      ids,
      min_price,
      max_price,
      sort,
      page,
      limit,
      is_sale
    });

    return NextResponse.json(result, {
      headers: { 
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60'
      }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
