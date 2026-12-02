import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type {
  Category,
  ColorOption,
  SizeOption,
  ShippingZone,
  StoreSettings,
  CartItem,
  User,
  Product,
} from '../types';

interface PaymentProvidersStatus {
  stripeConfigured: boolean;
  paypalConfigured: boolean;
  codEnabled: boolean;
  bankTransferEnabled: boolean;
  sandboxPaymentsEnabled: boolean;
}

interface CartState {
  items: CartItem[];
  subtotal_cents: number;
  discount_cents: number;
  coupon: { code: string; discount_type: string; discount_value: number } | null;
}

interface ToastMessage {
  id: string;
  text: string;
  type: 'info' | 'success' | 'error';
}

interface StoreContextValue {
  currentPath: string;
  navigate: (to: string) => void;
  settings: StoreSettings;
  categories: Category[];
  colors: ColorOption[];
  sizes: SizeOption[];
  shippingZones: ShippingZone[];
  paymentProviders: PaymentProvidersStatus;
  loadingBootstrap: boolean;
  refreshBootstrap: () => Promise<void>;

  // Customer Auth (kept strictly in React memory)
  customerToken: string | null;
  customerUser: User | null;
  setCustomerAuth: (token: string | null, user: User | null) => void;
  logoutCustomer: () => Promise<void>;

  // Admin Auth (kept strictly in React memory)
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;

  // Cart
  cart: CartState;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  addToCart: (variantId: number, quantity?: number, openDrawer?: boolean) => Promise<boolean>;
  updateCartQty: (variantId: number, quantity: number) => Promise<void>;
  removeFromCart: (variantId: number) => Promise<void>;
  applyCoupon: (code: string) => Promise<{ ok: boolean; error?: string }>;
  removeCoupon: () => Promise<void>;
  guestToken: string;

  // Wishlist & Recently Viewed
  wishlistIds: number[];
  toggleWishlist: (productId: number) => Promise<void>;
  recentlyViewed: Product[];
  recordRecentlyViewed: (product: Product) => void;

  // Quick View & Search
  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  // Toasts
  showToast: (text: string, type?: 'info' | 'success' | 'error') => void;
}

const DEFAULT_SETTINGS: StoreSettings = {
  announcement_text: 'EXPRESS YOUR STYLE | WORLDWIDE SHIPPING',
  announcement_active: 'true',
  hero_headline: 'WEAR YOUR IDEAS.',
  hero_subheadline:
    'Original graphic tees, caps, ceramic mugs, and throw pillows crafted for every age across the USA.',
  hero_image: '/src/assets/images/hero_fresh_all_ages_usa_1796138833867.jpg',
  spotlight_slug: 'architectural-disruption-back-print-tee',
  brand_story_headline: 'More Than Just a T-Shirt.',
  brand_story_body: '',
  brand_story_image: '/src/assets/images/brand_story_studio_1796136373220.jpg',
  about_headline: 'Every Design Tells a Story.',
  about_body: '',
  contact_email: 'studio@designsphere.store',
  contact_phone: '',
  contact_address: '',
  social_instagram: '',
  social_tiktok: '',
  social_pinterest: '',
  social_x: '',
  shipping_policy: '',
  return_policy: '',
  privacy_policy: '',
  terms_of_service: '',
  faqs_json: '[]',
  cod_enabled: 'true',
  bank_transfer_enabled: 'true',
  sandbox_payments_enabled: 'true',
  tax_rate_percent: '0',
};

const StoreContext = createContext<StoreContextValue | null>(null);

function getOrCreateGuestCartId(): string {
  try {
    const key = 'ds_guest_cart_ref';
    let existing = window.localStorage.getItem(key);
    if (!existing) {
      existing = crypto.randomUUID ? crypto.randomUUID() : `g-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      window.localStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return `g-${Date.now()}`;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname + window.location.search);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [colors, setColors] = useState<ColorOption[]>([]);
  const [sizes, setSizes] = useState<SizeOption[]>([]);
  const [shippingZones, setShippingZones] = useState<ShippingZone[]>([]);
  const [paymentProviders, setPaymentProviders] = useState<PaymentProvidersStatus>({
    stripeConfigured: false,
    paypalConfigured: false,
    codEnabled: true,
    bankTransferEnabled: true,
    sandboxPaymentsEnabled: true,
  });
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);

  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerUser, setCustomerUser] = useState<User | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [guestToken] = useState(() => getOrCreateGuestCartId());
  const [cart, setCart] = useState<CartState>({ items: [], subtotal_cents: 0, discount_cents: 0, coupon: null });
  const [cartOpen, setCartOpen] = useState(false);

  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setCurrentPath(to);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setCurrentPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (res.ok) {
        const data = await res.json();
        setSettings({ ...DEFAULT_SETTINGS, ...(data.settings || {}) });
        setCategories(data.categories || []);
        setColors(data.colors || []);
        setSizes(data.sizes || []);
        setShippingZones(data.shippingZones || []);
        if (data.paymentProviders) setPaymentProviders(data.paymentProviders);
      }
    } catch {
      // handled gracefully
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const headers: Record<string, string> = { 'x-guest-token': guestToken };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
      const res = await fetch('/api/cart', { headers });
      if (res.ok) {
        const data = await res.json();
        setCart(data);
      }
    } catch {
      // ignore
    }
  }, [customerToken, guestToken]);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  // Sync wishlist when customer signs in
  useEffect(() => {
    if (!customerToken) return;
    fetch('/api/account/wishlist', {
      headers: { Authorization: `Bearer ${customerToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.products) {
          setWishlistIds(data.products.map((p: Product) => p.id));
        }
      })
      .catch(() => {});
  }, [customerToken]);

  const setCustomerAuth = useCallback((token: string | null, user: User | null) => {
    setCustomerToken(token);
    setCustomerUser(user);
  }, []);

  const logoutCustomer = useCallback(async () => {
    if (customerToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${customerToken}` },
      }).catch(() => {});
    }
    setCustomerToken(null);
    setCustomerUser(null);
    setWishlistIds([]);
    showToast('Signed out of your DesignSphere account.', 'info');
  }, [customerToken, showToast]);

  const addToCart = useCallback(
    async (variantId: number, quantity = 1, openDrawer = true): Promise<boolean> => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'x-guest-token': guestToken,
        };
        if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
        const res = await fetch('/api/cart/items', {
          method: 'POST',
          headers,
          body: JSON.stringify({ variant_id: variantId, quantity }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Could not add item to bag.', 'error');
          return false;
        }
        setCart(data);
        if (openDrawer) setCartOpen(true);
        else showToast('Added to shopping bag.', 'success');
        return true;
      } catch {
        showToast('Network error while adding to bag.', 'error');
        return false;
      }
    },
    [customerToken, guestToken, showToast]
  );

  const updateCartQty = useCallback(
    async (variantId: number, quantity: number) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-guest-token': guestToken,
      };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
      const res = await fetch(`/api/cart/items/${variantId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Unable to update quantity.', 'error');
        return;
      }
      setCart(data);
    },
    [customerToken, guestToken, showToast]
  );

  const removeFromCart = useCallback(
    async (variantId: number) => {
      const headers: Record<string, string> = { 'x-guest-token': guestToken };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
      const res = await fetch(`/api/cart/items/${variantId}`, { method: 'DELETE', headers });
      if (res.ok) setCart(await res.json());
    },
    [customerToken, guestToken]
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-guest-token': guestToken,
      };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
      const res = await fetch('/api/cart/coupon', {
        method: 'POST',
        headers,
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error || 'Invalid coupon code.' };
      setCart(data);
      return { ok: true };
    },
    [customerToken, guestToken]
  );

  const removeCoupon = useCallback(async () => {
    const headers: Record<string, string> = { 'x-guest-token': guestToken };
    if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
    const res = await fetch('/api/cart/coupon', { method: 'DELETE', headers });
    if (res.ok) setCart(await res.json());
  }, [customerToken, guestToken]);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      const exists = wishlistIds.includes(productId);
      setWishlistIds((prev) => (exists ? prev.filter((id) => id !== productId) : [...prev, productId]));
      if (customerToken) {
        await fetch(`/api/account/wishlist/${productId}`, {
          method: exists ? 'DELETE' : 'POST',
          headers: { Authorization: `Bearer ${customerToken}` },
        }).catch(() => {});
      }
      showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
    },
    [customerToken, wishlistIds, showToast]
  );

  const recordRecentlyViewed = useCallback((product: Product) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      return [product, ...filtered].slice(0, 4);
    });
  }, []);

  return (
    <StoreContext.Provider
      value={{
        currentPath,
        navigate,
        settings,
        categories,
        colors,
        sizes,
        shippingZones,
        paymentProviders,
        loadingBootstrap,
        refreshBootstrap,
        customerToken,
        customerUser,
        setCustomerAuth,
        logoutCustomer,
        adminToken,
        setAdminToken,
        cart,
        cartOpen,
        setCartOpen,
        refreshCart,
        addToCart,
        updateCartQty,
        removeFromCart,
        applyCoupon,
        removeCoupon,
        guestToken,
        wishlistIds,
        toggleWishlist,
        recentlyViewed,
        recordRecentlyViewed,
        quickViewProduct,
        setQuickViewProduct,
        searchOpen,
        setSearchOpen,
        showToast,
      }}
    >
      {children}
      {/* Toast Notification Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-3 text-sm font-medium border shadow-lg transition-all ${
                t.type === 'error'
                  ? 'bg-[#B91C1C] text-white border-[#991B1B]'
                  : t.type === 'success'
                  ? 'bg-[#141413] text-[#FAF9F6] border-[#141413]'
                  : 'bg-white text-[#141413] border-[#E6E2DA]'
              }`}
              role="status"
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
