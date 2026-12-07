import React from 'react';
import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { QuoteDetailView } from '@/components/admin/quotes/QuoteDetailView';

export const revalidate = 0;

export const metadata = {
  title: 'Chi tiết & Chỉnh sửa báo giá | PCHub Admin',
};

interface Props {
  params: Promise<{ id: string }>;
}

export default async function AdminQuoteDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = createAdminClient();

  const [
    { data: quote, error },
    { data: items },
    { data: staffList },
    { data: categories },
    { data: products },
  ] = await Promise.all([
    supabase.from('quotes').select('*').eq('id', id).single(),
    supabase
      .from('quote_items')
      .select('*, product:products(id, name, sku, price, category_id), category:categories(id, name)')
      .eq('quote_id', id),
    supabase.from('profiles').select('id, full_name, email, role').in('role', ['admin', 'manager', 'support']),
    supabase.from('categories').select('id, name, slug').order('sort_order', { ascending: true }),
    supabase
      .from('products')
      .select('id, name, sku, price, stock, category_id')
      .eq('is_active', true)
      .order('name', { ascending: true }),
  ]);

  if (error || !quote) {
    notFound();
  }

  const formattedItems = (items || []).map((i: any) => ({
    ...i,
    product: Array.isArray(i.product) ? i.product[0] : i.product,
    category: Array.isArray(i.category) ? i.category[0] : i.category,
  }));

  return (
    <QuoteDetailView
      quote={quote}
      items={formattedItems}
      staffList={staffList || []}
      categories={categories || []}
      products={products || []}
    />
  );
}
