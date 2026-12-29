'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, ShoppingCart, User, Bot, Heart, Menu, X } from 'lucide-react';
import { useCartStore, useUIStore, useWishlistStore, useAuthStore } from '@/lib/store';
import CartDrawer from './layout/CartDrawer';
import CategoryDropdownMenu from './layout/CategoryDropdownMenu';

interface NavLink {
  label: string;
  href: string;
  highlight?: boolean;
}

const NAV_LINKS: NavLink[] = [
  { label: 'Build PC', href: '/build-pc', highlight: true },
  { label: 'Báo giá', href: '/bao-gia' },
  { label: 'Góc Build PC', href: '/community' },
  { label: 'Khuyến mãi', href: '/khuyen-mai' },
  { label: 'Liên hệ', href: '/lien-he' },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [searchVal, setSearchVal] = useState('');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [hotlineInfo, setHotlineInfo] = useState({ href: '0322323233', display: '0322 323 233' });

  useEffect(() => {
    fetch('/api/contact-buttons')
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && (data.hotlineDisplay || data.hotline)) {
          setHotlineInfo({
            href: data.hotline || '0322323233',
            display: data.hotlineDisplay || data.hotline || '0322 323 233',
          });
        }
      })
      .catch(() => {});
  }, []);

  // Cart & UI Store State
  const cartItems = useCartStore((s) => s.items);
  const toggleCart = useCartStore((s) => s.toggleCart);
  const setChatOpen = useUIStore((s) => s.setChatOpen);
  const wishlistCount = useWishlistStore((s) => s.ids.length);
  const syncUserWishlist = useWishlistStore((s) => s.syncUserWishlist);
  const authUser = useAuthStore((s) => s.user);
  const setAuthUser = useAuthStore((s) => s.setUser);

  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
    let mounted = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((userData) => {
        if (!mounted) return;
        if (!userData?.id) {
          if (useAuthStore.getState().user) {
            setAuthUser(null);
          } else if (useCartStore.getState().items.length > 0) {
            useCartStore.getState().clearCart();
            try { localStorage.removeItem('pchub-cart'); } catch {}
          }
          syncUserWishlist(null);
          return;
        }
        const current = useAuthStore.getState().user;
        if (!current || current.id !== userData.id || current.email !== userData.email) {
          setAuthUser(userData);
        } else {
          syncUserWishlist(userData.id || userData.email);
        }
      })
      .catch(() => {
        syncUserWishlist();
      });
    return () => {
      mounted = false;
    };
  }, [setAuthUser, syncUserWishlist]);

  const cartCount = isHydrated && authUser ? cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0) : 0;
  const visibleWishlistCount = isHydrated ? wishlistCount : 0;
  const isAuthPage = pathname === '/login' || pathname === '/register';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchVal.trim()) {
      router.push(`/search?search=${encodeURIComponent(searchVal.trim())}`);
    } else {
      router.push('/search');
    }
  };

  return (
    <>
      {/* Top bar */}
      <div style={{
        background: '#1e293b',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        padding: '6px 0',
        fontSize: '11px',
        color: '#94a3b8',
      }}>
        <div className="container top-bar-container" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <span>🚚 Miễn phí giao hàng đơn từ 500K · Hotline: <a href={`tel:${hotlineInfo.href}`} style={{ color: '#38bdf8', fontWeight: 700, textDecoration: 'none' }}>{hotlineInfo.display}</a></span>
          <span className="top-bar-secondary">✅ Bảo hành chính hãng 36 tháng · 🔄 Đổi trả 7 ngày dễ dàng</span>
        </div>
      </div>

      <header className="site-header" style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #1d4ed8 100%)',
        color: '#fff',
        borderBottom: '1px solid rgba(255,255,255,0.15)',
        position: 'sticky',
        top: 0,
        zIndex: 9999,
        /* Honor iPhone notch — falls back to 0px on non-notched devices */
        paddingTop: 'env(safe-area-inset-top, 0px)',
      }}>
        <div className="container" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '64px',
          gap: '20px',
        }}>
          {/* Brand Logo */}
          <Link href="/" className="nav-logo-link" style={{
            fontSize: '22px',
            fontWeight: 900,
            letterSpacing: '-0.5px',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            textDecoration: 'none',
            flexShrink: 0,
          }}>
            <span style={{
              background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
              borderRadius: '8px',
              padding: '2px 8px',
              fontSize: '18px',
              color: '#fff',
            }}>PC</span>
            Hub
          </Link>

          {/* Search Bar */}
          {!isAuthPage && (
            <form onSubmit={handleSearchSubmit} className="nav-search-form" style={{
              flex: 1,
              maxWidth: '420px',
              position: 'relative',
            }}>
              <input
                type="text"
                placeholder="Tìm kiếm linh kiện, cấu hình PC..."
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                style={{
                  width: '100%',
                  background: 'rgba(0, 0, 0, 0.25)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: '9999px',
                  padding: '8px 16px 8px 40px',
                  fontSize: '13px',
                  color: '#fff',
                  outline: 'none',
                  transition: 'border-color 0.2s, background 0.2s',
                }}
                onFocus={e => {
                  e.target.style.borderColor = '#38bdf8';
                  e.target.style.background = 'rgba(0, 0, 0, 0.45)';
                }}
                onBlur={e => {
                  e.target.style.borderColor = 'rgba(255,255,255,0.2)';
                  e.target.style.background = 'rgba(0, 0, 0, 0.25)';
                }}
              />
              <Search size={15} style={{
                position: 'absolute',
                left: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'rgba(255,255,255,0.4)',
              }} />
            </form>
          )}

          {/* Navigation Categories */}
          <button
            className="mobile-nav-toggle"
            type="button"
            aria-label={isMobileNavOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={isMobileNavOpen}
            onClick={() => setIsMobileNavOpen(open => !open)}
          >
            {isMobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav className={`navbar-links${isMobileNavOpen ? ' is-open' : ''}`} style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '13px',
            fontWeight: 500,
          }}>
            <Link
              href="/build-pc"
              onClick={() => setIsMobileNavOpen(false)}
              style={{
                color: '#38bdf8',
                textDecoration: 'none',
                padding: '6px 10px',
                borderRadius: '7px',
                fontWeight: 700,
                transition: 'all 0.15s',
                background: pathname === '/build-pc' ? 'rgba(255,255,255,0.07)' : 'transparent',
                whiteSpace: 'nowrap',
              }}
            >
              Build PC
            </Link>

            {/* Category Dropdown Menu Button (☰ Danh mục sản phẩm) */}
            <div style={{ flexShrink: 0 }}>
              <CategoryDropdownMenu />
            </div>

            {NAV_LINKS.filter(l => l.href !== '/build-pc').map(link => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsMobileNavOpen(false)}
                style={{
                  color: pathname === link.href ? '#fff' : 'rgba(255,255,255,0.75)',
                  textDecoration: 'none',
                  padding: '6px 10px',
                  borderRadius: '7px',
                  fontWeight: 500,
                  transition: 'all 0.15s',
                  background: pathname === link.href ? 'rgba(255,255,255,0.07)' : 'transparent',
                  whiteSpace: 'nowrap',
                }}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Action icons */}
          <div className="nav-actions-container" style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            flexShrink: 0,
          }}>
            {/* Wishlist */}
            <Link
              href="/tai-khoan/yeu-thich"
              aria-label={`Danh sách yêu thích${visibleWishlistCount ? ` (${visibleWishlistCount})` : ''}`}
              title="Danh sách yêu thích"
              style={{
                position: 'relative',
                color: 'rgba(255,255,255,0.85)',
                padding: '7px',
                display: 'flex',
                alignItems: 'center',
                borderRadius: '8px',
              }}
            >
              <Heart size={18} />
              {visibleWishlistCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '2px',
                  right: '2px',
                  background: '#ef4444',
                  color: '#fff',
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  fontSize: '9px',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>{visibleWishlistCount > 9 ? '9+' : visibleWishlistCount}</span>
              )}
            </Link>

            {/* AI Advisor */}
            <button type="button" onClick={() => setChatOpen(true)} aria-label="Mở Tư vấn AI" title="Tư vấn AI linh kiện PC" className="nav-ai-btn" style={{
              background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 700,
              textDecoration: 'none',
              marginRight: '6px',
              boxShadow: '0 2px 10px rgba(37, 99, 235, 0.3)',
            }}>
              <Bot size={15} />
              <span className="nav-ai-text">✨ Tư vấn AI</span>
            </button>

            {/* Cart button */}
            <button
              onClick={toggleCart}
              aria-label={`Giỏ hàng${cartCount ? ` (${cartCount})` : ''}`}
              title="Giỏ hàng"
              style={{
                position: 'relative',
                color: 'rgba(255,255,255,0.85)',
                padding: '7px',
                display: 'flex',
                alignItems: 'center',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                borderRadius: '8px',
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <ShoppingCart size={19} />
              {cartCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '2px',
                  right: '2px',
                  background: '#ef4444',
                  color: '#fff',
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  fontSize: '9px',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>{cartCount > 9 ? '9+' : cartCount}</span>
              )}
            </button>

            {/* User */}
            <Link
              href={isHydrated && authUser ? '/tai-khoan' : '/login'}
              aria-label={isHydrated && authUser ? 'Tài khoản của tôi' : 'Tài khoản / Đăng nhập'}
              title={isHydrated && authUser ? `Xin chào, ${authUser.name || authUser.email}` : 'Tài khoản / Đăng nhập'}
              style={{
                color: 'rgba(255,255,255,0.85)',
                border: '1.5px solid rgba(255,255,255,0.18)',
                borderRadius: '50%',
                padding: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                e.currentTarget.style.color = '#fff';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = 'rgba(255,255,255,0.85)';
              }}
            >
              <User size={16} />
            </Link>
          </div>
        </div>
      </header>

      {/* Cart Drawer */}
      <CartDrawer />
    </>
  );
}