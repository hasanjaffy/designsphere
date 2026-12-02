import React, { useEffect, useState } from 'react';
import { LogOut, Package, MapPin, Heart, User as UserIcon, Trash2, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Address, Order, Product } from '../types';
import { formatPrice } from '../utils/format';
import { ProductCard } from '../components/ProductCard';

export function AccountPage({ initialTab = 'orders' }: { initialTab?: 'orders' | 'wishlist' | 'addresses' | 'profile' }) {
  const {
    customerToken,
    customerUser,
    setCustomerAuth,
    logoutCustomer,
    refreshCart,
    wishlistIds,
    navigate,
    showToast,
  } = useStore();

  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [tab, setTab] = useState<'orders' | 'wishlist' | 'addresses' | 'profile'>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);

  // Address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrCountry, setAddrCountry] = useState('United States');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPostal, setAddrPostal] = useState('');

  // Profile / password edit
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!customerToken || !customerUser) return;
    setEditName(customerUser.full_name);
    setEditEmail(customerUser.email);
    setAddrName(customerUser.full_name);

    const headers = { Authorization: `Bearer ${customerToken}` };
    fetch('/api/account/orders', { headers })
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .catch(() => {});

    fetch('/api/account/addresses', { headers })
      .then((r) => r.json())
      .then((d) => setAddresses(d.addresses || []))
      .catch(() => {});

    fetch('/api/account/wishlist', { headers })
      .then((r) => r.json())
      .then((d) => setWishlistProducts(d.products || []))
      .catch(() => {});
  }, [customerToken, customerUser, wishlistIds]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');
    setSubmitting(true);
    try {
      if (authMode === 'forgot') {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        setAuthInfo(data.message || 'Check your inbox for recovery instructions.');
        return;
      }

      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = authMode === 'login' ? { email, password } : { email, password, full_name: fullName };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setCustomerAuth(data.token, data.user);
      await refreshCart();
      showToast(authMode === 'login' ? 'Welcome back to DesignSphere.' : 'Account created.', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  if (!customerToken || !customerUser) {
    return (
      <main className="max-w-md mx-auto px-4 py-16 lg:py-24">
        <div className="bg-white border border-[#E6E2DA] p-8 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">DesignSphere Member</p>
            <h1 className="font-display text-2xl font-bold text-[#141413] mt-1">
              {authMode === 'login' ? 'Sign In' : authMode === 'register' ? 'Create Account' : 'Reset Password'}
            </h1>
          </div>

          {authError && <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] p-3 border border-[#FECACA]">{authError}</p>}
          {authInfo && <p className="text-xs text-[#166534] bg-[#F0FDF4] p-3 border border-[#BBF7D0]">{authInfo}</p>}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3.5 border border-[#D5D0C7] text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3.5 border border-[#D5D0C7] text-sm"
              />
            </div>
            {authMode !== 'forgot' && (
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full h-11 px-3.5 border border-[#D5D0C7] text-sm"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 bg-[#141413] text-[#FAF9F6] text-xs font-semibold tracking-wide cursor-pointer"
            >
              {submitting
                ? 'Please wait...'
                : authMode === 'login'
                ? 'Sign In'
                : authMode === 'register'
                ? 'Create Account'
                : 'Send Reset Instructions'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#E6E2DA] flex flex-wrap justify-between gap-2 text-xs text-[#4A4843]">
            {authMode !== 'login' ? (
              <button type="button" onClick={() => setAuthMode('login')} className="hover:underline cursor-pointer">
                Back to Sign In
              </button>
            ) : (
              <button type="button" onClick={() => setAuthMode('register')} className="hover:underline cursor-pointer">
                New here? Create account
              </button>
            )}
            {authMode !== 'forgot' && (
              <button type="button" onClick={() => setAuthMode('forgot')} className="hover:underline cursor-pointer">
                Forgot password?
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-8">
      <div className="pb-6 border-b border-[#E6E2DA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">Customer Account</p>
          <h1 className="font-display text-3xl font-bold text-[#141413] mt-1">{customerUser.full_name}</h1>
          <div className="flex items-center gap-3 mt-1 text-xs text-[#6E6B65]">
            <span>{customerUser.email}</span>
            {customerUser.email_verified ? (
              <span className="text-[#166534] inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified Email
              </span>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch('/api/auth/verify-email', {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${customerToken}` },
                  });
                  if (res.ok) {
                    setCustomerAuth(customerToken, { ...customerUser, email_verified: true });
                    showToast('Email verified.', 'success');
                  }
                }}
                className="text-[#141413] underline cursor-pointer"
              >
                Verify Email Now
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={logoutCustomer}
          className="h-10 px-4 border border-[#D5D0C7] bg-white hover:bg-[#F3F1EC] text-xs font-medium inline-flex items-center gap-2 cursor-pointer self-start"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E6E2DA] pb-3">
        {[
          { id: 'orders', label: 'My Orders', icon: Package },
          { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
          { id: 'addresses', label: 'Address Book', icon: MapPin },
          { id: 'profile', label: 'Profile & Security', icon: UserIcon },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as any)}
              className={`px-4 py-2 text-xs font-medium inline-flex items-center gap-2 cursor-pointer ${
                tab === item.id ? 'bg-[#141413] text-[#FAF9F6]' : 'bg-[#F3F1EC] text-[#4A4843] hover:text-[#141413]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {item.label}
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <section className="space-y-4">
          {orders.length === 0 ? (
            <div className="p-10 bg-[#F3F1EC] border border-[#E6E2DA] text-center space-y-3">
              <p className="text-sm text-[#4A4843]">You haven&apos;t placed any orders yet.</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-6 py-2.5 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer"
              >
                Explore Graphic Tees
              </button>
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord.id} className="p-6 bg-white border border-[#E6E2DA] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#E6E2DA]">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#141413]">{ord.order_number}</p>
                    <p className="text-xs text-[#6E6B65]">
                      {ord.created_at} · Status: <span className="uppercase font-medium text-[#141413]">{ord.order_status}</span> · Shipment:{' '}
                      <span className="uppercase">{ord.shipment_status}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-semibold tabular-nums">{formatPrice(ord.total_cents)}</span>
                    <button
                      type="button"
                      onClick={() => navigate(`/order/${ord.order_number}`)}
                      className="px-3 py-1.5 border border-[#D5D0C7] text-xs hover:border-[#141413] cursor-pointer"
                    >
                      Details
                    </button>
                    {['pending', 'confirmed'].includes(ord.order_status) && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`/api/orders/${ord.order_number}/cancel`, {
                            method: 'POST',
                            headers: { Authorization: `Bearer ${customerToken}` },
                          });
                          if (res.ok) {
                            setOrders((prev) =>
                              prev.map((o) => (o.id === ord.id ? { ...o, order_status: 'cancelled', shipment_status: 'cancelled' } : o))
                            );
                            showToast('Order cancelled and stock restored.', 'info');
                          }
                        }}
                        className="px-3 py-1.5 border border-[#FECACA] text-[#B91C1C] text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-xs text-[#4A4843] space-y-1">
                  {(ord.items || []).map((it) => (
                    <div key={it.id} className="flex justify-between">
                      <span>
                        {it.product_name} ({it.color_name}, {it.size_code}) × {it.quantity}
                      </span>
                      <span className="font-mono tabular-nums">{formatPrice(it.unit_price_cents * it.quantity)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* Wishlist Tab */}
      {tab === 'wishlist' && (
        <section>
          {wishlistProducts.length === 0 ? (
            <div className="p-10 bg-[#F3F1EC] border border-[#E6E2DA] text-center space-y-3">
              <p className="text-sm text-[#4A4843]">Your wishlist is currently empty.</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-6 py-2.5 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer"
              >
                Discover Designs
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Address Book Tab */}
      {tab === 'addresses' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/account/addresses', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${customerToken}`,
                },
                body: JSON.stringify({
                  label: addrLabel,
                  full_name: addrName,
                  country: addrCountry,
                  address_line1: addrLine1,
                  city: addrCity,
                  state: addrState,
                  postal_code: addrPostal,
                  is_default: addresses.length === 0,
                }),
              });
              const data = await res.json();
              if (res.ok) {
                setAddresses((prev) => [data.address, ...prev]);
                setAddrLine1('');
                setAddrCity('');
                setAddrPostal('');
                showToast('Address saved.', 'success');
              }
            }}
            className="lg:col-span-5 p-6 bg-white border border-[#E6E2DA] space-y-3"
          >
            <h2 className="font-display text-lg font-semibold text-[#141413]">Add Shipping Address</h2>
            <input
              type="text"
              required
              placeholder="Label (Home, Studio)"
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              className="w-full h-10 px-3 border border-[#D5D0C7] text-sm"
            />
            <input
              type="text"
              required
              placeholder="Full Name"
              value={addrName}
              onChange={(e) => setAddrName(e.target.value)}
              className="w-full h-10 px-3 border border-[#D5D0C7] text-sm"
            />
            <input
              type="text"
              required
              placeholder="Country"
              value={addrCountry}
              onChange={(e) => setAddrCountry(e.target.value)}
              className="w-full h-10 px-3 border border-[#D5D0C7] text-sm"
            />
            <input
              type="text"
              required
              placeholder="Street Address"
              value={addrLine1}
              onChange={(e) => setAddrLine1(e.target.value)}
              className="w-full h-10 px-3 border border-[#D5D0C7] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="City"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                className="h-10 px-3 border border-[#D5D0C7] text-sm"
              />
              <input
                type="text"
                placeholder="State / Region"
                value={addrState}
                onChange={(e) => setAddrState(e.target.value)}
                className="h-10 px-3 border border-[#D5D0C7] text-sm"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Postal Code"
              value={addrPostal}
              onChange={(e) => setAddrPostal(e.target.value)}
              className="w-full h-10 px-3 border border-[#D5D0C7] text-sm"
            />
            <button type="submit" className="w-full h-10 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer">
              Save Address
            </button>
          </form>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((a) => (
              <div key={a.id} className="p-5 bg-white border border-[#E6E2DA] flex flex-col justify-between gap-3">
                <div className="text-sm space-y-1">
                  <p className="text-xs uppercase tracking-wider text-[#6E6B65] font-semibold">
                    {a.label} {a.is_default ? '· Default' : ''}
                  </p>
                  <p className="font-semibold text-[#141413]">{a.full_name}</p>
                  <p className="text-[#4A4843]">{a.address_line1}</p>
                  <p className="text-[#4A4843]">
                    {a.city}, {a.state} {a.postal_code}
                  </p>
                  <p className="text-[#4A4843]">{a.country}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/account/addresses/${a.id}`, {
                      method: 'DELETE',
                      headers: { Authorization: `Bearer ${customerToken}` },
                    });
                    setAddresses((prev) => prev.filter((x) => x.id !== a.id));
                  }}
                  className="text-xs text-[#B91C1C] inline-flex items-center gap-1 cursor-pointer self-start"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Profile & Security Tab */}
      {tab === 'profile' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/auth/profile', {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${customerToken}`,
                },
                body: JSON.stringify({ full_name: editName, email: editEmail }),
              });
              const data = await res.json();
              if (res.ok) {
                setCustomerAuth(customerToken, data.user);
                showToast('Profile updated.', 'success');
              }
            }}
            className="p-6 bg-white border border-[#E6E2DA] space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-[#141413]">Edit Profile</h2>
            <div>
              <label className="block text-xs text-[#4A4843] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-10 px-3 border border-[#D5D0C7] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#4A4843] mb-1">Email</label>
              <input
                type="email"
                required
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full h-10 px-3 border border-[#D5D0C7] text-sm"
              />
            </div>
            <button type="submit" className="h-10 px-6 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer">
              Save Changes
            </button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/auth/password', {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${customerToken}`,
                },
                body: JSON.stringify({ current_password: curPw, new_password: newPw }),
              });
              const data = await res.json();
              if (res.ok) {
                setCurPw('');
                setNewPw('');
                showToast('Password updated.', 'success');
              } else {
                showToast(data.error || 'Could not update password.', 'error');
              }
            }}
            className="p-6 bg-white border border-[#E6E2DA] space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-[#141413]">Change Password</h2>
            <div>
              <label className="block text-xs text-[#4A4843] mb-1">Current Password</label>
              <input
                type="password"
                required
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                className="w-full h-10 px-3 border border-[#D5D0C7] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#4A4843] mb-1">New Password (8+ chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="w-full h-10 px-3 border border-[#D5D0C7] text-sm"
              />
            </div>
            <button type="submit" className="h-10 px-6 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer">
              Update Password
            </button>
          </form>
        </section>
      )}
    </main>
  );
}

export function WishlistPage() {
  const { customerToken, wishlistIds, navigate } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    if (customerToken) {
      fetch('/api/account/wishlist', { headers: { Authorization: `Bearer ${customerToken}` } })
        .then((r) => r.json())
        .then((d) => {
          if (!cancelled) setProducts(d.products || []);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else if (wishlistIds.length > 0) {
      fetch('/api/products?limit=48')
        .then((r) => r.json())
        .then((d) => {
          if (!cancelled) {
            setProducts((d.products || []).filter((p: Product) => wishlistIds.includes(p.id)));
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      setProducts([]);
      setLoading(false);
    }
    return () => {
      cancelled = true;
    };
  }, [customerToken, wishlistIds]);

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-8">
      <div className="pb-6 border-b border-[#E6E2DA] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">Saved Designs</p>
          <h1 className="font-display text-3xl font-bold text-[#141413] mt-1">Wishlist ({products.length})</h1>
        </div>
        {!customerToken && (
          <button
            type="button"
            onClick={() => navigate('/account')}
            className="text-xs font-medium text-[#141413] underline cursor-pointer"
          >
            Sign in to sync wishlist across devices
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="aspect-[4/5] bg-[#EAE6DD] animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="py-20 text-center bg-[#F3F1EC] border border-[#E6E2DA] space-y-3">
          <p className="text-lg font-semibold text-[#141413]">No Saved Designs Yet</p>
          <p className="text-sm text-[#6E6B65]">Tap the heart icon on any graphic tee to save it here.</p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-2 px-7 py-3 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer"
          >
            Explore Catalog
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}
