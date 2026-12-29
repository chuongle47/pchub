import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ==================== CART STORE ====================
export interface CartItem {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  category?: string;
  brand?: string; // Fix lỗi TS2353 'brand'
  quantity: number;
  image?: string;
  slug?: string;
  product?: any;
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  total: () => number; // Fix lỗi TS2349: This expression is not callable (Type 'Number')
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => boolean;
  addMultipleItems: (items: (Omit<CartItem, 'quantity'> & { quantity?: number })[]) => boolean;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  updateQty: (id: string, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getItemCount: () => number;
  setOpen: (open: boolean) => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  count: () => number;
}

function requireAuthenticatedForCart(reason: string = 'cart_login_required'): boolean {
  const user = useAuthStore.getState().user;
  if (user && (user.id || user.email)) {
    return true;
  }
  if (typeof window !== 'undefined') {
    useCartStore.getState().setOpen(false);
    const currentPath = `${window.location.pathname}${window.location.search}`;
    if (!window.location.pathname.startsWith('/login')) {
      const nextParam = currentPath && currentPath !== '/' ? `&next=${encodeURIComponent(currentPath)}` : '';
      window.location.href = `/login?reason=${reason}${nextParam}`;
    }
  }
  return false;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      
      total: () => {
        return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      },

      addItem: (item) => {
        if (!requireAuthenticatedForCart('cart_login_required')) {
          return false;
        }
        const existingItem = get().items.find((i) => i.id === item.id);
        const qtyToAdd = item.quantity || 1;
        if (existingItem) {
          set({
            items: get().items.map((i) =>
              i.id === item.id ? { ...i, quantity: i.quantity + qtyToAdd } : i
            ),
          });
        } else {
          set({ items: [...get().items, { ...item, quantity: qtyToAdd }] });
        }
        return true;
      },

      addMultipleItems: (newItems) => {
        if (!requireAuthenticatedForCart('cart_login_required')) {
          return false;
        }
        const currentItems = [...get().items];
        newItems.forEach((item) => {
          const qtyToAdd = item.quantity || 1;
          const idx = currentItems.findIndex((i) => i.id === item.id);
          if (idx >= 0) {
            currentItems[idx] = {
              ...currentItems[idx],
              quantity: currentItems[idx].quantity + qtyToAdd,
            };
          } else {
            currentItems.push({
              ...item,
              quantity: qtyToAdd,
            });
          }
        });
        set({ items: currentItems });
        return true;
      },

      removeItem: (id) => {
        set({ items: get().items.filter((i) => i.id !== id) });
      },

      updateQuantity: (id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id);
        } else {
          set({
            items: get().items.map((i) =>
              i.id === id ? { ...i, quantity } : i
            ),
          });
        }
      },

      updateQty: (id, quantity) => {
        get().updateQuantity(id, quantity);
      },

      clearCart: () => {
        set({ items: [] });
      },

      getTotal: () => {
        return get().total();
      },

      getItemCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0);
      },

      count: () => {
        return get().getItemCount();
      },

      setOpen: (open) => set({ isOpen: open }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
    }),
    { name: 'pchub-cart' }
  )
);
// ==================== AUTH STORE ====================
export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'member' | 'admin' | 'staff';
  avatar?: string;
  firstname?: string;
  lastname?: string;
  dob?: string;
  gender?: number;
  cccd?: string;
  cccd_issue_date?: string;
  cccd_issue_place?: string;
  cccd_front_image?: string;
  cccd_back_image?: string;
}

interface AuthStore {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => {
        set({ user });
        if (typeof window !== 'undefined') {
          useWishlistStore.getState().syncUserWishlist(user ? (user.id || user.email) : null);
          if (!user) {
            useCartStore.getState().clearCart();
            localStorage.removeItem('pchub-cart');
          }
        }
      },
      logout: async () => {
        set({ user: null });
        if (typeof window !== 'undefined') {
          useWishlistStore.getState().clearWishlist();
          useCartStore.getState().clearCart();
          localStorage.removeItem('pchub-cart');
          localStorage.removeItem('pchub-profile-extra');
          localStorage.removeItem('pchub-auth');
          localStorage.removeItem('pchub-orders');
          document.cookie = 'pchub-user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
          document.cookie = 'pchub-token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
          document.cookie = 'nks_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
          try {
            const { supabase } = await import('@/lib/supabase');
            await supabase.auth.signOut();
          } catch {}
          try {
            await fetch('/api/auth/logout', { method: 'POST' });
          } catch {}
          window.location.href = '/login';
        }
      },
    }),
    { name: 'pchub-auth' }
  )
);

// ==================== BUILDER STORE ====================
export interface BuilderProduct {
  id: string;
  name: string;
  price: number;
  category: string;
  type?: string;
  image?: string;
  slug?: string;
  socket?: string;
  ramType?: string;
  power?: number;
  wattage?: number;
}

interface BuilderStore {
  slots: Record<string, BuilderProduct | null>;
  setSlot: (slot: string, product: BuilderProduct | null) => void;
  clearBuild: () => void;
  totalPrice: () => number;
}

export const useBuilderStore = create<BuilderStore>()(
  persist(
    (set, get) => ({
      slots: {
        cpu: null,
        mainboard: null,
        ram: null,
        gpu: null,
        storage: null,
        psu: null,
        case: null,
        cooling: null,
        monitor: null,
        gear: null,
        headset: null,
      },
      setSlot: (slot, product) => {
        set({
          slots: {
            ...get().slots,
            [slot]: product,
          },
        });
      },
      clearBuild: () => {
        set({
          slots: {
            cpu: null,
            mainboard: null,
            ram: null,
            gpu: null,
            storage: null,
            psu: null,
            case: null,
        cooling: null,
        monitor: null,
        gear: null,
        headset: null,
          },
        });
      },
      totalPrice: () => {
        return Object.values(get().slots).reduce((total, product) => {
          return total + (product?.price || 0);
        }, 0);
      },
    }),
    { name: 'pchub-builder' }
  )
);

// ==================== UI STORE ====================
interface UIStore {
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  isChatOpen: boolean;
  setChatOpen: (open: boolean) => void;
}

export const useUIStore = create<UIStore>()((set) => ({
  isCartOpen: false,
  openCart: () => {
    set({ isCartOpen: true });
    useCartStore.getState().setOpen(true);
  },
  closeCart: () => {
    set({ isCartOpen: false });
    useCartStore.getState().setOpen(false);
  },
  toggleCart: () => {
    const currentCartOpen = useCartStore.getState().isOpen;
    const nextState = !currentCartOpen;
    set({ isCartOpen: nextState });
    useCartStore.getState().setOpen(nextState);
  },
  isChatOpen: false,
  setChatOpen: (open) => set({ isChatOpen: open }),
}));

// ==================== WISHLIST STORE ====================
let wishlistMutationSeq = 0;

function readCookieUser(): any | null {
  if (typeof window === 'undefined') return null;
  try {
    const match = document.cookie
      .split('; ')
      .find((row) => row.startsWith('pchub-user='));
    if (!match) return null;
    const rawVal = match.slice('pchub-user='.length);
    if (!rawVal) return null;
    return JSON.parse(decodeURIComponent(rawVal));
  } catch {
    return null;
  }
}

function getActiveWishlistUserKey(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const memUser = useAuthStore.getState().user;
    if (memUser?.id || memUser?.email) {
      return String(memUser.id || memUser.email).toLowerCase().trim();
    }

    const authStorage = localStorage.getItem('pchub-auth');
    if (authStorage) {
      const parsed = JSON.parse(authStorage);
      const user = parsed.state?.user;
      if (user?.id || user?.email) {
        return String(user.id || user.email).toLowerCase().trim();
      }
    }

    const cookieUser = readCookieUser();
    if (cookieUser?.id || cookieUser?.email) {
      return String(cookieUser.id || cookieUser.email).toLowerCase().trim();
    }
  } catch {}
  return null;
}

function loadWishlistForUser(userKey: string | null): string[] {
  if (!userKey || typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`pchub-wishlist-${userKey}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveWishlistForUser(userKey: string | null, ids: string[]) {
  if (!userKey || typeof window === 'undefined') return;
  try {
    localStorage.setItem(`pchub-wishlist-${userKey}`, JSON.stringify(ids));
  } catch {}
}

function showWishlistLoginPrompt() {
  if (typeof window === 'undefined') return;
  let toast = document.getElementById('pchub-wishlist-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'pchub-wishlist-toast';
    toast.style.cssText = `
      position: fixed;
      top: 24px;
      right: 24px;
      background: #0f172a;
      color: #ffffff;
      padding: 12px 18px;
      border-radius: 12px;
      font-size: 13.5px;
      font-weight: 600;
      box-shadow: 0 10px 30px rgba(0,0,0,0.25);
      z-index: 999999;
      display: flex;
      align-items: center;
      gap: 10px;
      border: 1px solid rgba(255,255,255,0.15);
      animation: fadeInDown 0.25s ease;
    `;
    document.body.appendChild(toast);
  }
  toast.innerHTML = `
    <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;background:#ef4444;border-radius:50%;color:white;font-size:12px;">♥</span>
    <span>Vui lòng đăng nhập để lưu sản phẩm vào danh sách yêu thích!</span>
    <a href="/login?next=${encodeURIComponent(window.location.pathname)}" style="margin-left:6px;padding:4px 10px;background:#2563eb;color:white;border-radius:6px;text-decoration:none;font-size:12px;font-weight:700;">Đăng nhập</a>
  `;
  setTimeout(() => {
    if (toast && toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  }, 4000);
}

interface WishlistStore {
  ids: string[];
  addWishlist: (id: string, altId?: string) => boolean;
  removeWishlist: (id: string, altId?: string) => void;
  toggleWishlist: (id: string, altId?: string) => boolean;
  toggle: (id: string, altId?: string) => boolean;
  syncUserWishlist: (userKey?: string | null) => Promise<void> | void;
  clearWishlist: (clearServer?: boolean) => void;
}

export const useWishlistStore = create<WishlistStore>()((set, get) => ({
  ids: [],
  syncUserWishlist: async (userKey) => {
    const key = userKey ? String(userKey).toLowerCase().trim() : getActiveWishlistUserKey();
    if (!key) {
      set({ ids: [] });
      return;
    }

    const seqAtStart = wishlistMutationSeq;
    const localIds = loadWishlistForUser(key);
    set({ ids: localIds });

    if (typeof window === 'undefined') return;
    try {
      const res = await fetch('/api/account/wishlist', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.success || !Array.isArray(data.ids)) return;
      if (wishlistMutationSeq !== seqAtStart) return;

      const dbIds: string[] = data.ids;
      if (dbIds.length === 0 && localIds.length > 0) {
        const syncedIds: string[] = [];
        for (const itemId of localIds) {
          try {
            const postRes = await fetch('/api/account/wishlist', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ productId: itemId }),
            });
            const postData = await postRes.json();
            if (postRes.ok && postData?.id) {
              syncedIds.push(postData.id);
            }
          } catch {}
        }
        const merged = Array.from(new Set(syncedIds));
        set({ ids: merged });
        saveWishlistForUser(key, merged);
      } else {
        set({ ids: dbIds });
        saveWishlistForUser(key, dbIds);
      }
    } catch {}
  },
  clearWishlist: (clearServer = false) => {
    wishlistMutationSeq++;
    const key = getActiveWishlistUserKey();
    set({ ids: [] });
    if (clearServer) {
      if (key) saveWishlistForUser(key, []);
      if (typeof window !== 'undefined') {
        fetch('/api/account/wishlist?all=true', { method: 'DELETE' }).catch(() => {});
      }
    }
  },
  addWishlist: (id, altId) => {
    const key = getActiveWishlistUserKey();
    if (!key) {
      showWishlistLoginPrompt();
      return false;
    }
    wishlistMutationSeq++;
    const cleanTarget = String(id || altId || '').trim();
    if (!cleanTarget) return false;

    const newIds = Array.from(new Set([...get().ids, cleanTarget]));
    set({ ids: newIds });
    saveWishlistForUser(key, newIds);

    fetch('/api/account/wishlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: id, slug: altId }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data.id && data.id !== cleanTarget) {
          const updated = Array.from(
            new Set(get().ids.map((x) => (x === cleanTarget || x === altId ? data.id : x)))
          );
          set({ ids: updated });
          saveWishlistForUser(key, updated);
        }
      })
      .catch(() => {});

    return true;
  },
  removeWishlist: (id, altId) => {
    const key = getActiveWishlistUserKey();
    wishlistMutationSeq++;
    const newIds = get().ids.filter((item) => item !== id && (!altId || item !== altId));
    set({ ids: newIds });
    if (key) {
      saveWishlistForUser(key, newIds);
      const params = new URLSearchParams();
      if (id) params.set('productId', id);
      if (altId) params.set('slug', altId);
      fetch(`/api/account/wishlist?${params.toString()}`, { method: 'DELETE' }).catch(() => {});
    }
  },
  toggleWishlist: (id, altId) => {
    const key = getActiveWishlistUserKey();
    if (!key) {
      showWishlistLoginPrompt();
      return false;
    }
    const exists = get().ids.includes(id) || Boolean(altId && get().ids.includes(altId));
    if (exists) {
      get().removeWishlist(id, altId);
      return false;
    } else {
      return get().addWishlist(id, altId);
    }
  },
  toggle: (id, altId) => {
    return get().toggleWishlist(id, altId);
  },
}));

if (typeof window !== 'undefined') {
  setTimeout(() => {
    useWishlistStore.getState().syncUserWishlist();
  }, 0);
}

// ==================== ORDER STORE ====================
function isLegacyExternalOrder(o: any): boolean {
  if (!o) return true;
  if (o.wooOrderId) return true;
  const idStr = String(o.id || '');
  if (/^ORD-\d{1,5}$/i.test(idStr)) return true;
  const prodText = (o.products || [])
    .map((p: any) => String(p?.name || '').toLowerCase())
    .join(' ');
  if (
    prodText.includes('đăng ký tên miền') ||
    prodText.includes('hosting') ||
    prodText.includes('vps')
  ) {
    return true;
  }
  return false;
}

interface OrderStore {
  orders: any[];
  addOrder: (order: any) => void;
  updateOrderStatus: (orderId: string, status: string, statusLabel: string) => void;
  updateOrderWooId: (orderId: string, wooOrderId: number) => void;
  syncWooOrders: (dbOrders: any[], currentUserEmail?: string, currentUserPhone?: string) => void;
}

export const useOrderStore = create<OrderStore>()(
  persist(
    (set, get) => ({
      orders: [],
      addOrder: (order) => set({ orders: [order, ...get().orders.filter((o) => !isLegacyExternalOrder(o))] }),
      updateOrderStatus: (orderId, status, statusLabel) =>
        set({
          orders: get().orders.map((o) =>
            o.id === orderId ? { ...o, status, statusLabel } : o
          ),
        }),
      updateOrderWooId: (_orderId, _wooOrderId) => {},
      syncWooOrders: (dbOrders: any[], currentUserEmail?: string, currentUserPhone?: string) => {
        const cleanDbOrders = Array.isArray(dbOrders) ? dbOrders : [];
        const dbIds = new Set(cleanDbOrders.map((o) => String(o.id || o.code)));
        const normEmail = (currentUserEmail || '').toLowerCase().trim();
        const normPhone = (currentUserPhone || '').replace(/\D/g, '');

        // Keep only non-legacy local orders created by this user that aren't already in cleanDbOrders
        const cleanLocal = get().orders.filter((o) => {
          if (isLegacyExternalOrder(o)) return false;
          if (dbIds.has(String(o.id))) return false;
          if (!normEmail && !normPhone) return true;
          const bEmail = (o.buyer?.email || o.shippingAddress?.email || '').toLowerCase().trim();
          const bPhone = (o.buyer?.phone || o.shippingAddress?.phone || '').replace(/\D/g, '');
          if (normEmail && bEmail === normEmail) return true;
          if (normPhone && normPhone.length >= 8 && bPhone === normPhone) return true;
          return false;
        });

        set({ orders: [...cleanDbOrders, ...cleanLocal] });
      },
    }),
    {
      name: 'pchub-orders',
      onRehydrateStorage: () => (state) => {
        if (state && Array.isArray(state.orders)) {
          state.orders = state.orders.filter((o) => !isLegacyExternalOrder(o));
        }
      },
    }
  )
);

// ==================== COMPARE STORE ====================
export interface ToggleCompareResult {
  success: boolean;
  categoryMismatch?: boolean;
  switchedCategory?: boolean;
  notice?: string;
  activeCategory?: string | null;
}

export function getCompareCategoryKey(cat?: string | null): string {
  if (!cat) return '';
  const c = cat.toLowerCase().trim();
  if (c.includes('cpu') || c.includes('vi xử lý') || c.includes('intel') || c.includes('ryzen') || c === 'cpu') return 'cpu';
  if (c.includes('vga') || c.includes('gpu') || c.includes('card màn hình') || c.includes('card đồ họa') || c.includes('geforce') || c.includes('radeon') || c === 'vga') return 'vga';
  if (c.includes('ram') || c.includes('bộ nhớ') || c === 'ram') return 'ram';
  if (c.includes('main') || c.includes('bo mạch') || c.includes('motherboard') || c === 'mainboard') return 'mainboard';
  if (c.includes('ssd') || c.includes('hdd') || c.includes('ổ đĩa') || c.includes('ổ cứng') || c.includes('cứng') || c.includes('storage') || c === 'storage') return 'storage';
  if (c.includes('psu') || c.includes('nguồn') || c.includes('power supply') || c === 'psu') return 'psu';
  if (c.includes('case') || c.includes('vỏ') || c.includes('thùng máy') || c === 'case') return 'case';
  if (c.includes('tản') || c.includes('cooling') || c.includes('cooler') || c === 'cooling') return 'cooling';
  if (c.includes('màn') || c.includes('monitor') || c === 'monitor') return 'monitor';
  return c;
}

interface CompareStore {
  items: string[];
  activeCategory: string | null;
  activeCategoryKey: string | null;
  addCompare: (slug: string, categoryName?: string, alternateId?: string, forceSwitch?: boolean) => ToggleCompareResult;
  removeCompare: (slug: string, alternateId?: string) => void;
  toggleCompare: (slug: string, categoryName?: string, alternateId?: string, forceSwitch?: boolean) => ToggleCompareResult;
  clearCompare: () => void;
}

export const useCompareStore = create<CompareStore>()(
  persist(
    (set, get) => ({
      items: [],
      activeCategory: null,
      activeCategoryKey: null,

      addCompare: (slug, categoryName, alternateId, forceSwitch = false) => {
        const currentItems = get().items;
        const catName = categoryName ? categoryName.trim() : null;
        const incomingKey = getCompareCategoryKey(catName);

        // If already in list by slug or alternateId
        const alreadyExists = currentItems.includes(slug) || (alternateId ? currentItems.includes(alternateId) : false);
        if (alreadyExists) {
          return { success: true, notice: 'Sản phẩm đã có trong danh sách so sánh' };
        }

        const currentActiveKey = get().activeCategoryKey || getCompareCategoryKey(get().activeCategory);

        // Enforce same category constraint if list already has items
        if (currentItems.length > 0 && currentActiveKey && incomingKey && currentActiveKey !== incomingKey) {
          if (forceSwitch) {
            set({
              items: [slug],
              activeCategory: catName,
              activeCategoryKey: incomingKey,
            });
            return {
              success: true,
              switchedCategory: true,
              notice: `Đã chuyển sang so sánh danh mục "${catName || 'mới'}"`,
            };
          }

          return {
            success: false,
            categoryMismatch: true,
            activeCategory: get().activeCategory,
            notice: `Chỉ được so sánh các sản phẩm trong cùng danh mục (${get().activeCategory || 'hiện tại'})`,
          };
        }

        // Append to compare list up to 3 items
        if (currentItems.length < 3) {
          const newItems = [...currentItems, slug];
          const newCatName = get().activeCategory || catName;
          const newCatKey = currentActiveKey || incomingKey;
          set({
            items: newItems,
            activeCategory: newCatName,
            activeCategoryKey: newCatKey,
          });
          return {
            success: true,
            notice: `Đã thêm sản phẩm vào danh sách so sánh (${newItems.length}/3)`,
          };
        }

        return {
          success: false,
          notice: 'Danh sách so sánh đã đạt tối đa 3 sản phẩm',
        };
      },

      removeCompare: (slug, alternateId) => {
        const remaining = get().items.filter(
          (item) => item !== slug && (alternateId ? item !== alternateId : true)
        );
        set({
          items: remaining,
          activeCategory: remaining.length === 0 ? null : get().activeCategory,
          activeCategoryKey: remaining.length === 0 ? null : get().activeCategoryKey,
        });
      },

      toggleCompare: (slug, categoryName, alternateId, forceSwitch = false) => {
        const exists = get().items.includes(slug) || (alternateId ? get().items.includes(alternateId) : false);
        if (exists) {
          get().removeCompare(slug, alternateId);
          return { success: true, notice: 'Đã bỏ sản phẩm khỏi so sánh' };
        } else {
          return get().addCompare(slug, categoryName, alternateId, forceSwitch);
        }
      },

      clearCompare: () => {
        set({ items: [], activeCategory: null, activeCategoryKey: null });
      },
    }),
    { name: 'pchub-compare' }
  )
);