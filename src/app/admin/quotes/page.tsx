import React from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { QuoteDataTable } from '@/components/admin/quotes/QuoteDataTable';

export const revalidate = 0;

export const metadata = {
  title: 'Quản lý báo giá PC | PCHub Admin',
};

interface Props {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function AdminQuotesPage({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = createAdminClient();

  const q = params.q?.trim() || '';
  const status = params.status || '';
  const page = Math.max(Number(params.page || 1), 1);
  const pageSize = 15;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let quotes: any[] = [];
  let totalCount = 0;

  try {
    let query = supabase
      .from('quotes')
      .select(
        'id, code, customer_name, phone, email, total, status, note, created_at, assigned_profile:profiles!assigned_to(full_name)',
        { count: 'exact' }
      );

    if (q) {
      query = query.or(`code.ilike.%${q}%,customer_name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%`);
    }
    if (status) {
      query = query.eq('status', status);
    }

    query = query.order('created_at', { ascending: false }).range(from, to);

    const { data: fetchedQuotes, count: fetchedCount, error } = await query;
    if (error) {
      console.error('Error fetching admin quotes:', error);
    }
    quotes = fetchedQuotes || [];
    totalCount = fetchedCount || 0;
  } catch (err) {
    console.error('Error in AdminQuotesPage:', err);
  }

  // Fetch overall summary counts across all statuses
  const { data: allStatuses } = await supabase.from('quotes').select('status, total');
  const statusStats = {
    all: (allStatuses || []).length,
    new: (allStatuses || []).filter((r) => r.status === 'new').length,
    contacted: (allStatuses || []).filter((r) => r.status === 'contacted').length,
    won: (allStatuses || []).filter((r) => r.status === 'won').length,
    cancelled: (allStatuses || []).filter((r) => r.status === 'cancelled').length,
    totalValue: (allStatuses || [])
      .filter((r) => r.status !== 'cancelled')
      .reduce((acc, r) => acc + Number(r.total || 0), 0),
  };

  const formattedQuotes = (quotes || []).map((item: any) => ({
    ...item,
    assigned_profile: Array.isArray(item.assigned_profile)
      ? item.assigned_profile[0]
      : item.assigned_profile,
  }));

  return (
    <QuoteDataTable
      quotes={formattedQuotes}
      totalCount={totalCount || 0}
      page={page}
      pageSize={pageSize}
      stats={statusStats}
    />
  );
}
