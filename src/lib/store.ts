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
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  addMultipleItems: (items: (Omit<CartItem, 'quantity'> & { quantity?: number })[]) => void;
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

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      
      total: () => {
        return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      },

      addItem: (item) => {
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
      },

      addMultipleItems: (newItems) => {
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
        }
      },
      logout: async () => {
        set({ user: null });
        if (typeof window !== 'undefined') {
          useWishlistStore.getState().clearWishlist();
          localStorage.removeItem('pchub-profile-extra');
          localStorage.removeItem('pchub-auth');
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
function getActiveWishlistUserKey(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const authStorage = localStorage.getItem('pchub-auth');
    if (authStorage) {
      const parsed = JSON.parse(authStorage);
      const user = parsed.state?.user;
      if (user?.id || user?.email) {
        return String(user.id || user.email).toLowerCase().trim();
      }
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
  addWishlist: (id: string) => boolean;
  removeWishlist: (id: string) => void;
  toggleWishlist: (id: string) => boolean;
  toggle: (id: string) => boolean;
  syncUserWishlist: (userKey?: string | null) => void;
  clearWishlist: () => void;
}

export const useWishlistStore = create<WishlistStore>()((set, get) => ({
  ids: [],
  syncUserWishlist: (userKey) => {
    const key = userKey ? String(userKey).toLowerCase().trim() : getActiveWishlistUserKey();
    if (!key) {
      set({ ids: [] });
      return;
    }
    const userIds = loadWishlistForUser(key);
    set({ ids: userIds });
  },
  clearWishlist: () => {
    set({ ids: [] });
  },
  addWishlist: (id) => {
    const key = getActiveWishlistUserKey();
    if (!key) {
      showWishlistLoginPrompt();
      return false;
    }
    const newIds = Array.from(new Set([...get().ids, id]));
    set({ ids: newIds });
    saveWishlistForUser(key, newIds);
    return true;
  },
  removeWishlist: (id) => {
    const key = getActiveWishlistUserKey();
    const newIds = get().ids.filter((item) => item !== id);
    set({ ids: newIds });
    if (key) {
      saveWishlistForUser(key, newIds);
    }
  },
  toggleWishlist: (id) => {
    const key = getActiveWishlistUserKey();
    if (!key) {
      showWishlistLoginPrompt();
      return false;
    }
    const exists = get().ids.includes(id);
    if (exists) {
      get().removeWishlist(id);
      return false;
    } else {
      return get().addWishlist(id);
    }
  },
  toggle: (id) => {
    return get().toggleWishlist(id);
  },
}));

if (typeof window !== 'undefined') {
  setTimeout(() => {
    useWishlistStore.getState().syncUserWishlist();
  }, 0);
}

// ==================== ORDER STORE ====================
interface OrderStore {
  orders: any[];
  addOrder: (order: any) => void;
  updateOrderStatus: (orderId: string, status: string, statusLabel: string) => void;
  updateOrderWooId: (orderId: string, wooOrderId: number) => void;
  syncWooOrders: (wooOrders: any[], currentUserEmail?: string, currentUserPhone?: string) => void;
}

export const useOrderStore = create<OrderStore>()(
  persist(
    (set, get) => ({
      orders: [],
      addOrder: (order) => set({ orders: [order, ...get().orders] }),
      updateOrderStatus: (orderId, status, statusLabel) =>
        set({
          orders: get().orders.map(o =>
            o.id === orderId ? { ...o, status, statusLabel } : o
          )
        }),
      updateOrderWooId: (orderId, wooOrderId) =>
        set({
          orders: get().orders.map(o =>
            o.id === orderId ? { ...o, wooOrderId } : o
          )
        }),
      syncWooOrders: (wooOrders: any[], currentUserEmail?: string, currentUserPhone?: string) => {
        const currentOrders = get().orders;
        const normEmail = (currentUserEmail || '').toLowerCase().trim();
        const normPhone = (currentUserPhone || '').replace(/\D/g, '');

        // 1. Purge foreign orders that explicitly belong to other users
        const validLocalOrders = (normEmail || normPhone)
          ? currentOrders.filter(o => {
              const bEmail = (o.buyer?.email || o.shippingAddress?.email || '').toLowerCase().trim();
              const bPhone = (o.buyer?.phone || o.shippingAddress?.phone || '').replace(/\D/g, '');
              
              if (normEmail && (bEmail === normEmail || bEmail.includes(normEmail))) return true;
              if (normPhone && normPhone.length >= 8 && (bPhone.includes(normPhone) || normPhone.includes(bPhone))) return true;
              if (!bEmail && !bPhone) return true; // Anonymous / local order
              return false;
            })
          : currentOrders;

        if (!Array.isArray(wooOrders) || wooOrders.length === 0) {
          set({ orders: validLocalOrders });
          return;
        }

        const matchedWooIds = new Set<number>();

        // 2. Update existing local orders with fresh WooCommerce status
        const updatedOrders = validLocalOrders.map(localOrder => {
          const localTotal = Math.round(Number(localOrder.total) || 0);
          const localFirstProduct = (localOrder.products?.[0]?.name || '').toLowerCase().trim();

          const match = wooOrders.find(w => {
            if (localOrder.wooOrderId && localOrder.wooOrderId === w.wooOrderId) return true;
            if (localOrder.id === w.id || localOrder.id === `ORD-${w.wooOrderId}`) return true;
            if (Math.abs(w.total - localTotal) < 1000) {
              if (localFirstProduct && w.productNames?.length > 0) {
                return w.productNames.some((pn: string) =>
                  pn.includes(localFirstProduct.substring(0, 10)) ||
                  localFirstProduct.includes(pn.substring(0, 10))
                );
              }
              return true;
            }
            return false;
          });

          if (match) {
            matchedWooIds.add(match.wooOrderId);
            return {
              ...localOrder,
              status: match.status,
              statusLabel: match.statusLabel,
              wooOrderId: match.wooOrderId,
              paymentMethodLabel: match.paymentMethodLabel || localOrder.paymentMethodLabel,
              buyer: localOrder.buyer || match.buyer,
              shippingAddress: localOrder.shippingAddress || match.shippingAddress
            };
          }
          return localOrder;
        });

        // 3. Append WooCommerce orders belonging to this user that aren't yet in local store
        const newWooOrders = wooOrders
          .filter(w => !matchedWooIds.has(w.wooOrderId) && !updatedOrders.some(o => o.wooOrderId === w.wooOrderId || o.id === w.id || o.id === `ORD-${w.wooOrderId}`))
          .map(w => ({
            id: w.id || `ORD-${w.wooOrderId}`,
            wooOrderId: w.wooOrderId,
            date: w.date,
            status: w.status,
            statusLabel: w.statusLabel,
            total: w.total,
            shippingFee: w.shippingFee || 0,
            paymentMethodLabel: w.paymentMethodLabel,
            buyer: w.buyer || {
              name: w.shippingAddress?.name || 'Khách hàng',
              phone: w.shippingAddress?.phone || '',
              email: w.shippingAddress?.email || normEmail,
            },
            shippingAddress: w.shippingAddress,
            products: w.products
          }));

        set({ orders: [...newWooOrders, ...updatedOrders] });
      },
    }),
    { name: 'pchub-orders' }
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