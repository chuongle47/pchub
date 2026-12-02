'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Heart, Trash2, ArrowRight, Loader2 } from 'lucide-react';
import { useWishlistStore } from '@/lib/store';
import ProductCard from '@/components/shop/ProductCard';

export default function WishlistPage() {
  const ids = useWishlistStore((state) => state.ids);
  const syncUserWishlist = useWishlistStore((state) => state.syncUserWishlist);
  const clearWishlist = useWishlistStore((state) => state.clearWishlist);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    syncUserWishlist();
  }, [syncUserWishlist]);

  useEffect(() => {
    let active = true;

    async function loadWishlistProducts() {
      if (!ids || ids.length === 0) {
        if (active) {
          setProducts([]);
          setLoading(false);
        }
        return;
      }

      try {
        // First try authenticated DB-backed endpoint for authoritative full data
        let rawList: any[] | null = null;
        try {
          const dbRes = await fetch('/api/account/wishlist', { cache: 'no-store' });
          if (dbRes.ok) {
            const dbData = await dbRes.json();
            if (dbData?.success && Array.isArray(dbData.products) && dbData.products.length > 0) {
              rawList = dbData.products;
            }
          }
        } catch {}

        // If any optimistic/unsynced IDs aren't in rawList yet, fetch via /api/products?ids=...
        const fetchedIds = new Set((rawList || []).map((p: any) => p.id));
        const fetchedSlugs = new Set((rawList || []).map((p: any) => p.slug));
        const missingIds = ids.filter((id) => !fetchedIds.has(id) && !fetchedSlugs.has(id));

        if (!rawList || missingIds.length > 0) {
          const res = await fetch(
            `/api/products?ids=${encodeURIComponent(ids.join(','))}&limit=${Math.max(ids.length, 50)}`,
            { cache: 'no-store' }
          );
          const data = await res.json();
          if (Array.isArray(data?.products)) {
            const byId = new Map<string, any>();
            for (const p of [...(rawList || []), ...data.products]) {
              if (!byId.has(p.id)) byId.set(p.id, p);
            }
            rawList = Array.from(byId.values());
          }
        }

        if (!active) return;

        // Keep only items that are still in Zustand ids list (so immediate heart-uncheck disappears instantly)
        const idSet = new Set(ids);
        const filtered = (rawList || []).filter((p: any) => idSet.has(p.id) || (p.slug && idSet.has(p.slug)));

        const mapped = filtered.map((p: any) => {
          const salePrice = p.sale_price && Number(p.sale_price) > 0 ? Number(p.sale_price) : null;
          const origPrice = Number(p.original_price || p.originalPrice || p.price || 0);
          const currentPrice = salePrice && salePrice < origPrice ? salePrice : Number(p.price || 0);
          const originalPrice = origPrice > currentPrice ? origPrice : undefined;
          const discount =
            originalPrice && originalPrice > currentPrice
              ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
              : undefined;

          const images =
            Array.isArray(p.images) && p.images.length > 0
              ? p.images
              : p.image_url
              ? [p.image_url]
              : undefined;

          return {
            id: p.id,
            slug: p.slug,
            name: p.name,
            price: currentPrice,
            originalPrice,
            discount,
            category: p.category_name || 'Linh kiện',
            brand: p.brand_name || 'Chính hãng',
            images,
            image: images?.[0],
            specs: p.specs,
            isHot: Boolean(p.is_hot),
            stock: p.stock ?? 10,
          };
        });

        setProducts(mapped);
      } catch (err) {
        console.error('Failed to load wishlist products:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadWishlistProducts();
    return () => {
      active = false;
    };
  }, [ids]);

  const handleClearAll = () => {
    clearWishlist(true);
    setProducts([]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', margin: 0 }}>Danh sách yêu thích</h1>
          <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0 0' }}>
            Theo dõi biến động giá và lưu trữ các sản phẩm quan tâm
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              fontSize: '12px',
              fontWeight: 800,
              color: '#2563eb',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              padding: '4px 14px',
              borderRadius: '20px',
            }}
          >
            {loading ? `${ids.length} sản phẩm` : `${products.length} sản phẩm`}
          </span>
          {products.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 12px',
                borderRadius: '20px',
                border: '1px solid #fecaca',
                background: '#fef2f2',
                color: '#dc2626',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Trash2 size={13} />
              Xóa tất cả
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '48px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
            color: '#64748b',
          }}
        >
          <Loader2 size={28} className="animate-spin text-blue-600" />
          <span style={{ fontSize: '13.5px', fontWeight: 600 }}>Đang tải danh sách yêu thích...</span>
        </div>
      ) : products.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
            gap: '20px',
          }}
        >
          {products.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              name={product.name}
              slug={product.slug}
              image={product.image}
              images={product.images}
              price={product.price}
              originalPrice={product.originalPrice}
              discount={product.discount}
              category={product.category}
              brand={product.brand}
              specs={product.specs}
              badge={product.isHot ? 'HOT' : undefined}
              badgeColor={product.isHot ? 'red' : undefined}
              stock={product.stock}
            />
          ))}
        </div>
      ) : (
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '48px 24px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          }}
        >
          <Heart size={48} style={{ margin: '0 auto 12px auto', color: '#cbd5e1' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#1e293b', margin: 0 }}>
            Chưa có sản phẩm yêu thích
          </h3>
          <p style={{ fontSize: '13px', color: '#64748b', margin: '4px auto 0 auto', maxWidth: '360px' }}>
            Nhấn biểu tượng trái tim ở bất kỳ sản phẩm nào để lưu lại danh sách theo dõi tại đây.
          </p>
          <Link
            href="/"
            style={{
              marginTop: '16px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 20px',
              background: '#2563eb',
              color: '#ffffff',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Khám phá sản phẩm <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </div>
  );
}
