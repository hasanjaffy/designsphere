import React, { useEffect, useState, useCallback } from 'react';
import {
  BarChart3,
  Package,
  Boxes,
  FolderTree,
  ShoppingCart,
  Tag,
  Truck,
  MessageSquare,
  FileText,
  Star,
  Plus,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  LogOut,
  Shield,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product, Order, Coupon, ShippingZone, Review, FaqItem, StoreSettings } from '../types';
import { formatPrice } from '../utils/format';
import { AdminProductEditor } from './admin/AdminProductEditor';

type AdminTab =
  | 'overview'
  | 'products'
  | 'inventory'
  | 'categories'
  | 'orders'
  | 'coupons'
  | 'shipping'
  | 'reviews'
  | 'cms'
  | 'messages';

export function AdminPage() {
  const { adminToken, setAdminToken, categories, colors, refreshBootstrap, paymentProviders, showToast } = useStore();

  const [authStatus, setAuthStatus] = useState<{ configured: boolean; envConfigured: boolean; username: string } | null>(null);
  const [loginUser, setLoginUser] = useState('Hasan30');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');

  // Analytics state
  const [dateRange, setDateRange] = useState('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [analytics, setAnalytics] = useState<any>(null);

  // Admin datasets
  const [products, setProducts] = useState<Product[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined); // undefined=closed, null=new
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState<Product | null>(null);

  const [inventoryData, setInventoryData] = useState<{ variants: any[]; history: any[] }>({ variants: [], history: [] });
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [cmsSettings, setCmsSettings] = useState<Partial<StoreSettings>>({});
  const [messagesData, setMessagesData] = useState<{ messages: any[]; subscribers: any[] }>({ messages: [], subscribers: [] });

  // Category / Color quick add
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#2F3E46');

  // Coupon quick add
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discount_type: 'percentage',
    discount_value: '10',
    min_order_usd: '40',
    max_uses: '',
    expires_at: '2027-12-31',
  });

  // Check admin config status on mount
  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((d) => setAuthStatus(d))
      .catch(() => {});
  }, []);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    }),
    [adminToken]
  );

  const loadAnalytics = useCallback(async () => {
    if (!adminToken) return;
    const qs = new URLSearchParams({ range: dateRange });
    if (dateRange === 'custom' && customStart) {
      qs.set('start', customStart);
      if (customEnd) qs.set('end', customEnd);
    }
    const res = await fetch(`/api/admin/analytics?${qs.toString()}`, { headers: authHeaders() });
    if (res.ok) setAnalytics(await res.json());
  }, [adminToken, dateRange, customStart, customEnd, authHeaders]);

  const loadProducts = useCallback(async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/products', { headers: authHeaders() });
    if (res.ok) setProducts((await res.json()).products || []);
  }, [adminToken, authHeaders]);

  const loadInventory = useCallback(async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/inventory', { headers: authHeaders() });
    if (res.ok) setInventoryData(await res.json());
  }, [adminToken, authHeaders]);

  const loadOrders = useCallback(async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/orders', { headers: authHeaders() });
    if (res.ok) setOrders((await res.json()).orders || []);
  }, [adminToken, authHeaders]);

  const loadCoupons = useCallback(async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/coupons', { headers: authHeaders() });
    if (res.ok) setCoupons((await res.json()).coupons || []);
  }, [adminToken, authHeaders]);

  const loadZones = useCallback(async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/shipping-zones', { headers: authHeaders() });
    if (res.ok) setZones((await res.json()).zones || []);
  }, [adminToken, authHeaders]);

  const loadReviews = useCallback(async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/reviews', { headers: authHeaders() });
    if (res.ok) setReviews((await res.json()).reviews || []);
  }, [adminToken, authHeaders]);

  const loadCms = useCallback(async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/settings', { headers: authHeaders() });
    if (res.ok) setCmsSettings((await res.json()).settings || {});
  }, [adminToken, authHeaders]);

  const loadMessages = useCallback(async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/messages', { headers: authHeaders() });
    if (res.ok) setMessagesData(await res.json());
  }, [adminToken, authHeaders]);

  useEffect(() => {
    if (!adminToken) return;
    if (tab === 'overview') loadAnalytics();
    else if (tab === 'products') loadProducts();
    else if (tab === 'inventory') loadInventory();
    else if (tab === 'orders') loadOrders();
    else if (tab === 'coupons') loadCoupons();
    else if (tab === 'shipping') loadZones();
    else if (tab === 'reviews') loadReviews();
    else if (tab === 'cms') loadCms();
    else if (tab === 'messages') loadMessages();
  }, [adminToken, tab, loadAnalytics, loadProducts, loadInventory, loadOrders, loadCoupons, loadZones, loadReviews, loadCms, loadMessages]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authStatus?.configured && loginPassword !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      const endpoint = authStatus?.configured ? '/api/admin/auth/login' : '/api/admin/auth/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setAdminToken(data.token);
      setAuthStatus((prev) => (prev ? { ...prev, configured: true } : prev));
      setLoginPassword('');
      setConfirmPassword('');
      showToast('Signed in to DesignSphere Admin.', 'success');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!adminToken) {
    return (
      <main className="max-w-md mx-auto px-4 py-16 lg:py-24">
        <div className="bg-white border border-[#E6E2DA] p-8 space-y-6">
          <div className="flex items-start gap-3">
            <Shield className="w-6 h-6 text-[#141413] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">Protected Console</p>
              <h1 className="font-display text-2xl font-bold text-[#141413] mt-0.5">
                {authStatus && !authStatus.configured ? 'First-Run Admin Setup' : 'DesignSphere Admin Login'}
              </h1>
            </div>
          </div>

          {authStatus && !authStatus.configured && (
            <p className="text-xs text-[#4A4843] bg-[#F3F1EC] p-3 border border-[#E6E2DA] leading-relaxed">
              No <span className="font-mono">ADMIN_INITIAL_PASSWORD</span> environment variable is set. Claim the initial administrator password for username <span className="font-mono font-semibold">Hasan30</span> below (or set the secret in environment settings).
            </p>
          )}

          {authError && <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] p-3 border border-[#FECACA]">{authError}</p>}

          <form onSubmit={handleAdminAuth} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Admin Username</label>
              <input
                type="text"
                required
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                className="w-full h-11 px-3.5 border border-[#D5D0C7] text-sm font-mono bg-[#FAF9F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">
                {authStatus && !authStatus.configured ? 'Choose Admin Password (8+ chars)' : 'Password'}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full h-11 px-3.5 border border-[#D5D0C7] text-sm"
              />
            </div>
            {authStatus && !authStatus.configured && (
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Confirm Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-11 px-3.5 border border-[#D5D0C7] text-sm"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-11 bg-[#141413] text-[#FAF9F6] text-xs font-semibold tracking-wide cursor-pointer"
            >
              {authLoading
                ? 'Verifying...'
                : authStatus && !authStatus.configured
                ? 'Claim Admin Password & Enter'
                : 'Sign In to Admin'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: any }> = [
    { id: 'overview', label: 'Analytics', icon: BarChart3 },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'categories', label: 'Categories & Colors', icon: FolderTree },
    { id: 'orders', label: 'Orders & Shipping', icon: ShoppingCart },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'shipping', label: 'Shipping Zones', icon: Truck },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'cms', label: 'CMS & Policies', icon: FileText },
    { id: 'messages', label: 'Inbox & Subscribers', icon: MessageSquare },
  ];

  // Parse FAQs safely for CMS tab
  let cmsFaqs: FaqItem[] = [];
  try {
    cmsFaqs = JSON.parse(cmsSettings.faqs_json || '[]');
  } catch {
    cmsFaqs = [];
  }

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E6E2DA]">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">DesignSphere Studio Console</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141413]">
            Admin Dashboard · Hasan30
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setAdminToken(null)}
          className="h-10 px-4 border border-[#D5D0C7] bg-white hover:bg-[#F3F1EC] text-xs font-medium inline-flex items-center gap-2 cursor-pointer self-start"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out Admin
        </button>
      </div>

      <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Nav */}
        <aside className="lg:col-span-3 flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2.5 text-xs font-medium flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer text-left transition-colors ${
                  tab === item.id
                    ? 'bg-[#141413] text-[#FAF9F6]'
                    : 'bg-white border border-[#E6E2DA] text-[#4A4843] hover:text-[#141413]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </aside>

        {/* Main Panel */}
        <section className="lg:col-span-9 min-w-0 space-y-8">
          {/* 1. ANALYTICS OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-semibold text-[#141413]">Performance Overview</h2>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'today', label: 'Today' },
                    { id: '7d', label: '7 Days' },
                    { id: '30d', label: '30 Days' },
                    { id: 'month', label: 'This Month' },
                    { id: 'year', label: 'This Year' },
                    { id: 'custom', label: 'Custom' },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setDateRange(r.id)}
                      className={`px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                        dateRange === r.id
                          ? 'bg-[#141413] text-white border-[#141413]'
                          : 'bg-white text-[#4A4843] border-[#D5D0C7]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                  {dateRange === 'custom' && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="date"
                        value={customStart}
                        onChange={(e) => setCustomStart(e.target.value)}
                        className="h-8 px-2 border border-[#D5D0C7] text-xs bg-white"
                      />
                      <input
                        type="date"
                        value={customEnd}
                        onChange={(e) => setCustomEnd(e.target.value)}
                        className="h-8 px-2 border border-[#D5D0C7] text-xs bg-white"
                      />
                    </div>
                  )}
                </div>
              </div>

              {analytics && (
                <>
                  {/* KPI Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      { label: 'Total Revenue', val: formatPrice(analytics.kpis.totalRevenueCents) },
                      { label: 'Total Orders', val: analytics.kpis.totalOrders },
                      { label: 'Units Sold', val: analytics.kpis.totalSales },
                      { label: 'Active Products', val: analytics.kpis.totalProducts },
                      { label: 'Customers', val: analytics.kpis.totalCustomers },
                      { label: 'Pending Orders', val: analytics.kpis.pendingOrders },
                      { label: 'Completed Orders', val: analytics.kpis.completedOrders },
                      { label: 'Low-Stock Alerts', val: analytics.lowStock.length },
                    ].map((kpi) => (
                      <div key={kpi.label} className="p-4 bg-white border border-[#E6E2DA]">
                        <p className="text-[11px] uppercase tracking-wider text-[#6E6B65]">{kpi.label}</p>
                        <p className="font-mono text-2xl font-bold text-[#141413] mt-1 tabular-nums">{kpi.val}</p>
                      </div>
                    ))}
                  </div>

                  {/* Revenue & Sales Chart */}
                  <div className="p-6 bg-white border border-[#E6E2DA] space-y-4">
                    <h3 className="text-sm font-semibold text-[#141413]">Daily Revenue Trend (USD)</h3>
                    {analytics.chartSeries.length === 0 ? (
                      <p className="text-xs text-[#6E6B65] py-8 text-center">No order activity in selected date window.</p>
                    ) : (
                      <div className="h-48 flex items-end gap-2 pt-4 border-b border-[#E6E2DA] pb-2">
                        {analytics.chartSeries.map((pt: any) => {
                          const maxRev = Math.max(1, ...analytics.chartSeries.map((x: any) => x.revenue_cents));
                          const hPct = Math.max(8, Math.round((pt.revenue_cents / maxRev) * 100));
                          return (
                            <div key={pt.day} className="flex-1 flex flex-col items-center gap-1 group min-w-[20px]">
                              <span className="text-[10px] font-mono text-[#6E6B65] opacity-0 group-hover:opacity-100">
                                {formatPrice(pt.revenue_cents)}
                              </span>
                              <div
                                className="w-full max-w-[36px] bg-[#141413] transition-all"
                                style={{ height: `${hPct}%` }}
                                title={`${pt.day}: ${formatPrice(pt.revenue_cents)} (${pt.orders} orders)`}
                              />
                              <span className="text-[10px] font-mono text-[#6E6B65] truncate max-w-full">
                                {pt.day.slice(5)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Best-Selling Designs */}
                    <div className="p-5 bg-white border border-[#E6E2DA] space-y-3">
                      <h3 className="text-sm font-semibold text-[#141413]">Best-Selling Designs</h3>
                      <div className="divide-y divide-[#E6E2DA]">
                        {analytics.bestSellers.map((p: any) => (
                          <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                            <div>
                              <p className="font-medium text-[#141413]">{p.name}</p>
                              <p className="text-[#6E6B65]">{p.design_name}</p>
                            </div>
                            <span className="font-mono font-semibold tabular-nums">{p.sales_count} sold</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Low Stock Products */}
                    <div className="p-5 bg-white border border-[#E6E2DA] space-y-3">
                      <h3 className="text-sm font-semibold text-[#141413]">Low-Stock Alerts (≤ 5 units)</h3>
                      {analytics.lowStock.length === 0 ? (
                        <p className="text-xs text-[#6E6B65]">All variants are well stocked.</p>
                      ) : (
                        <div className="divide-y divide-[#E6E2DA]">
                          {analytics.lowStock.map((v: any) => (
                            <div key={v.variant_id} className="py-2 flex items-center justify-between text-xs">
                              <div>
                                <p className="font-medium text-[#141413]">{v.product_name}</p>
                                <p className="text-[#6E6B65] font-mono">
                                  {v.color_name} / {v.size_code} · {v.sku}
                                </p>
                              </div>
                              <span className="font-mono font-semibold text-[#B91C1C] tabular-nums">
                                {v.stock_qty} left
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 2. PRODUCTS CRUD */}
          {tab === 'products' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#141413]">
                  Graphic T-Shirts ({products.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="h-10 px-4 bg-[#141413] text-[#FAF9F6] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Product
                </button>
              </div>

              <div className="bg-white border border-[#E6E2DA] overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E2DA] bg-[#F3F1EC] text-[#6E6B65]">
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Price</th>
                      <th className="py-3 px-3">Stock</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E2DA]">
                    {products.map((p) => {
                      const totalStock = p.variants.reduce((s, v) => s + v.stock_qty, 0);
                      return (
                        <tr key={p.id}>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#141413]">{p.name}</p>
                            <p className="text-[#6E6B65] font-mono">{p.sku}</p>
                          </td>
                          <td className="py-3 px-3">{p.category_name}</td>
                          <td className="py-3 px-3 font-mono tabular-nums">
                            {formatPrice(p.sale_price_cents ?? p.price_cents)}
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums">{totalStock}</td>
                          <td className="py-3 px-3 uppercase font-medium">{p.status}</td>
                          <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setEditingProduct(p)}
                              className="p-1.5 border border-[#D5D0C7] hover:border-[#141413] cursor-pointer"
                              aria-label="Edit product"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmProduct(p)}
                              className="p-1.5 border border-[#FECACA] text-[#B91C1C] cursor-pointer"
                              aria-label="Delete product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. INVENTORY MANAGEMENT */}
          {tab === 'inventory' && (
            <div className="space-y-6">
              <h2 className="font-display text-xl font-semibold text-[#141413]">Inventory by Size &amp; Color</h2>
              <div className="bg-white border border-[#E6E2DA] overflow-x-auto max-h-[420px]">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="sticky top-0 bg-[#F3F1EC] border-b border-[#E6E2DA] text-[#6E6B65]">
                    <tr>
                      <th className="py-2.5 px-3">SKU</th>
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-3">Variant</th>
                      <th className="py-2.5 px-3">Stock</th>
                      <th className="py-2.5 px-3">Adjust</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E2DA]">
                    {inventoryData.variants.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2 px-3 font-mono">{v.sku}</td>
                        <td className="py-2 px-3 font-medium">{v.product_name}</td>
                        <td className="py-2 px-3">
                          {v.color_name} · {v.size_code}
                        </td>
                        <td className={`py-2 px-3 font-mono font-semibold tabular-nums ${v.stock_qty <= 5 ? 'text-[#B91C1C]' : ''}`}>
                          {v.stock_qty}
                        </td>
                        <td className="py-2 px-3 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch('/api/admin/inventory/adjust', {
                                method: 'POST',
                                headers: authHeaders(),
                                body: JSON.stringify({ variant_id: v.id, new_qty: v.stock_qty + 10, available: true, reason: 'restock_10' }),
                              });
                              loadInventory();
                              showToast('Stock +10 recorded.', 'success');
                            }}
                            className="px-2 py-1 border border-[#D5D0C7] bg-[#FAF9F6] hover:bg-[#141413] hover:text-white cursor-pointer"
                          >
                            +10 Restock
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch('/api/admin/inventory/adjust', {
                                method: 'POST',
                                headers: authHeaders(),
                                body: JSON.stringify({ variant_id: v.id, new_qty: Math.max(0, v.stock_qty - 1), available: v.available, reason: 'manual_audit' }),
                              });
                              loadInventory();
                            }}
                            className="px-2 py-1 border border-[#D5D0C7] cursor-pointer"
                          >
                            -1
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#141413]">Recent Inventory Audit Log</h3>
                <div className="bg-white border border-[#E6E2DA] divide-y divide-[#E6E2DA] max-h-64 overflow-y-auto text-xs">
                  {inventoryData.history.map((h) => (
                    <div key={h.id} className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <div>
                        <span className="font-medium">{h.product_name}</span> ({h.color_name}/{h.size_code}) ·{' '}
                        <span className="text-[#6E6B65]">{h.reason}</span>
                      </div>
                      <span className="font-mono tabular-nums">
                        {h.previous_qty} → {h.new_qty} ({h.delta > 0 ? `+${h.delta}` : h.delta})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4. CATEGORIES & COLORS */}
          {tab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h2 className="font-display text-xl font-semibold text-[#141413]">Categories ({categories.length})</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const slug = newCatName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                    const res = await fetch('/api/admin/categories', {
                      method: 'POST',
                      headers: authHeaders(),
                      body: JSON.stringify({ name: newCatName, slug, description: newCatDesc, featured: true }),
                    });
                    if (res.ok) {
                      setNewCatName('');
                      setNewCatDesc('');
                      await refreshBootstrap();
                      showToast('Category created.', 'success');
                    }
                  }}
                  className="p-4 bg-white border border-[#E6E2DA] space-y-2.5"
                >
                  <input
                    type="text"
                    required
                    placeholder="New Category Name"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="w-full h-9 px-3 border border-[#D5D0C7] text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Short description"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    className="w-full h-9 px-3 border border-[#D5D0C7] text-xs"
                  />
                  <button type="submit" className="h-9 px-4 bg-[#141413] text-white text-xs font-medium cursor-pointer">
                    Add Category
                  </button>
                </form>

                <div className="bg-white border border-[#E6E2DA] divide-y divide-[#E6E2DA] max-h-96 overflow-y-auto">
                  {categories.map((cat, idx) => (
                    <div key={cat.id} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold">{cat.name}</p>
                        <p className="text-[#6E6B65] font-mono">/{cat.slug} · {cat.product_count ?? 0} tees</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={async () => {
                            const ids = categories.map((c) => c.id);
                            [ids[idx - 1], ids[idx]] = [ids[idx], ids[idx - 1]];
                            await fetch('/api/admin/categories/reorder', {
                              method: 'POST',
                              headers: authHeaders(),
                              body: JSON.stringify({ orderedIds: ids }),
                            });
                            refreshBootstrap();
                          }}
                          className="p-1 border border-[#E6E2DA] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === categories.length - 1}
                          onClick={async () => {
                            const ids = categories.map((c) => c.id);
                            [ids[idx + 1], ids[idx]] = [ids[idx], ids[idx + 1]];
                            await fetch('/api/admin/categories/reorder', {
                              method: 'POST',
                              headers: authHeaders(),
                              body: JSON.stringify({ orderedIds: ids }),
                            });
                            refreshBootstrap();
                          }}
                          className="p-1 border border-[#E6E2DA] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(`/api/admin/categories/${cat.id}`, {
                              method: 'DELETE',
                              headers: authHeaders(),
                            });
                            const data = await res.json();
                            if (!res.ok) showToast(data.error, 'error');
                            else refreshBootstrap();
                          }}
                          className="p-1 text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="font-display text-xl font-semibold text-[#141413]">T-Shirt Colors</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch('/api/admin/colors', {
                      method: 'POST',
                      headers: authHeaders(),
                      body: JSON.stringify({ name: newColorName, hex_code: newColorHex }),
                    });
                    if (res.ok) {
                      setNewColorName('');
                      await refreshBootstrap();
                      showToast('Shirt color added.', 'success');
                    }
                  }}
                  className="p-4 bg-white border border-[#E6E2DA] flex gap-2 items-center"
                >
                  <input
                    type="text"
                    required
                    placeholder="Color Name (e.g. Olive)"
                    value={newColorName}
                    onChange={(e) => setNewColorName(e.target.value)}
                    className="flex-1 h-9 px-3 border border-[#D5D0C7] text-xs"
                  />
                  <input
                    type="color"
                    value={newColorHex}
                    onChange={(e) => setNewColorHex(e.target.value)}
                    className="w-10 h-9 border border-[#D5D0C7] cursor-pointer"
                  />
                  <button type="submit" className="h-9 px-4 bg-[#141413] text-white text-xs font-medium cursor-pointer">
                    Add
                  </button>
                </form>

                <div className="bg-white border border-[#E6E2DA] divide-y divide-[#E6E2DA]">
                  {colors.map((c) => (
                    <div key={c.id} className="p-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="w-5 h-5 rounded-full border border-black/15" style={{ backgroundColor: c.hex_code }} />
                        <span className="font-medium">{c.name}</span>
                      </div>
                      <span className="font-mono text-[#6E6B65]">{c.hex_code}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 5. ORDERS & SHIPMENTS */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#141413]">Orders &amp; Fulfillment ({orders.length})</h2>
              <div className="space-y-4">
                {orders.map((ord) => (
                  <div key={ord.id} className="p-5 bg-white border border-[#E6E2DA] space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E6E2DA]">
                      <div>
                        <p className="font-mono text-sm font-bold text-[#141413]">{ord.order_number}</p>
                        <p className="text-[#6E6B65]">
                          {ord.full_name} ({ord.guest_email}) · {ord.city}, {ord.country}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold tabular-nums">{formatPrice(ord.total_cents)}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#6E6B65] mb-1">Order Status</label>
                        <select
                          value={ord.order_status}
                          onChange={async (e) => {
                            await fetch(`/api/admin/orders/${ord.id}`, {
                              method: 'PATCH',
                              headers: authHeaders(),
                              body: JSON.stringify({ order_status: e.target.value }),
                            });
                            loadOrders();
                            showToast('Order status updated.', 'success');
                          }}
                          className="w-full h-9 px-2 border border-[#D5D0C7] bg-white"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled (Restores Stock)</option>
                          <option value="refunded">Refunded (Restores Stock)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#6E6B65] mb-1">Payment Status</label>
                        <select
                          value={ord.payment_status}
                          onChange={async (e) => {
                            await fetch(`/api/admin/orders/${ord.id}`, {
                              method: 'PATCH',
                              headers: authHeaders(),
                              body: JSON.stringify({ payment_status: e.target.value }),
                            });
                            loadOrders();
                          }}
                          className="w-full h-9 px-2 border border-[#D5D0C7] bg-white"
                        >
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="failed">Failed</option>
                          <option value="refunded">Refunded</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#6E6B65] mb-1">Shipment Status</label>
                        <select
                          value={ord.shipment_status}
                          onChange={async (e) => {
                            await fetch(`/api/admin/orders/${ord.id}`, {
                              method: 'PATCH',
                              headers: authHeaders(),
                              body: JSON.stringify({ shipment_status: e.target.value }),
                            });
                            loadOrders();
                          }}
                          className="w-full h-9 px-2 border border-[#D5D0C7] bg-white"
                        >
                          <option value="pending">Pending</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#6E6B65] mb-1">Tracking Number</label>
                        <input
                          type="text"
                          defaultValue={ord.tracking_number}
                          placeholder="Carrier tracking #"
                          onBlur={async (e) => {
                            if (e.target.value === ord.tracking_number) return;
                            await fetch(`/api/admin/orders/${ord.id}`, {
                              method: 'PATCH',
                              headers: authHeaders(),
                              body: JSON.stringify({
                                tracking_number: e.target.value,
                                shipping_carrier: ord.shipping_carrier || 'DHL Express Global',
                              }),
                            });
                            loadOrders();
                            showToast('Tracking updated.', 'success');
                          }}
                          className="w-full h-9 px-2 border border-[#D5D0C7] font-mono"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. COUPONS */}
          {tab === 'coupons' && (
            <div className="space-y-6">
              <h2 className="font-display text-xl font-semibold text-[#141413]">Discount Coupons</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const val =
                    newCoupon.discount_type === 'fixed'
                      ? Math.round(Number(newCoupon.discount_value) * 100)
                      : Number(newCoupon.discount_value);
                  const res = await fetch('/api/admin/coupons', {
                    method: 'POST',
                    headers: authHeaders(),
                    body: JSON.stringify({
                      code: newCoupon.code,
                      discount_type: newCoupon.discount_type,
                      discount_value: val,
                      min_order_cents: Math.round(Number(newCoupon.min_order_usd) * 100),
                      max_uses: newCoupon.max_uses ? Number(newCoupon.max_uses) : null,
                      expires_at: newCoupon.expires_at || null,
                    }),
                  });
                  if (res.ok) {
                    setNewCoupon({ ...newCoupon, code: '' });
                    loadCoupons();
                    showToast('Coupon created.', 'success');
                  }
                }}
                className="p-5 bg-white border border-[#E6E2DA] grid grid-cols-1 sm:grid-cols-6 gap-3 items-end text-xs"
              >
                <div>
                  <label className="block text-[#6E6B65] mb-1">Code</label>
                  <input
                    type="text"
                    required
                    value={newCoupon.code}
                    onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                    placeholder="SUMMER20"
                    className="w-full h-9 px-2.5 border border-[#D5D0C7] font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[#6E6B65] mb-1">Type</label>
                  <select
                    value={newCoupon.discount_type}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discount_type: e.target.value })}
                    className="w-full h-9 px-2 border border-[#D5D0C7] bg-white"
                  >
                    <option value="percentage">% Off</option>
                    <option value="fixed">$ Fixed Off</option>
                    <option value="free_shipping">Free Shipping</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#6E6B65] mb-1">Value (% or $)</label>
                  <input
                    type="number"
                    value={newCoupon.discount_value}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discount_value: e.target.value })}
                    className="w-full h-9 px-2.5 border border-[#D5D0C7] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#6E6B65] mb-1">Min Order ($)</label>
                  <input
                    type="number"
                    value={newCoupon.min_order_usd}
                    onChange={(e) => setNewCoupon({ ...newCoupon, min_order_usd: e.target.value })}
                    className="w-full h-9 px-2.5 border border-[#D5D0C7] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#6E6B65] mb-1">Expires</label>
                  <input
                    type="date"
                    value={newCoupon.expires_at}
                    onChange={(e) => setNewCoupon({ ...newCoupon, expires_at: e.target.value })}
                    className="w-full h-9 px-2 border border-[#D5D0C7]"
                  />
                </div>
                <button type="submit" className="h-9 bg-[#141413] text-white font-semibold cursor-pointer">
                  Create Coupon
                </button>
              </form>

              <div className="bg-white border border-[#E6E2DA] divide-y divide-[#E6E2DA] text-xs">
                {coupons.map((c) => (
                  <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-bold text-[#141413]">{c.code}</p>
                      <p className="text-[#6E6B65]">
                        {c.discount_type === 'percentage'
                          ? `${c.discount_value}% off`
                          : c.discount_type === 'fixed'
                          ? `${formatPrice(c.discount_value)} off`
                          : 'Free Standard Shipping'}{' '}
                        · Min {formatPrice(c.min_order_cents)} · Used {c.used_count} times
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/coupons/${c.id}`, {
                            method: 'PATCH',
                            headers: authHeaders(),
                            body: JSON.stringify({ active: !c.active }),
                          });
                          loadCoupons();
                        }}
                        className={`px-3 py-1 border cursor-pointer ${
                          c.active ? 'border-[#166534] text-[#166534]' : 'border-[#D5D0C7] text-[#6E6B65]'
                        }`}
                      >
                        {c.active ? 'Active' : 'Inactive'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE', headers: authHeaders() });
                          loadCoupons();
                        }}
                        className="p-1.5 text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. SHIPPING ZONES */}
          {tab === 'shipping' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#141413]">International Shipping Zones</h2>
              <div className="space-y-4">
                {zones.map((z) => (
                  <div key={z.id} className="p-5 bg-white border border-[#E6E2DA] space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#141413]">{z.name}</h3>
                      <span className="font-mono text-[#6E6B65]">
                        Free Standard ≥ {formatPrice(z.free_shipping_threshold_cents)}
                      </span>
                    </div>
                    <p className="text-[#4A4843]">Countries: {z.countries_csv}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[#6E6B65] mb-1">Standard Rate ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          defaultValue={(z.standard_rate_cents / 100).toFixed(2)}
                          onBlur={async (e) => {
                            await fetch(`/api/admin/shipping-zones/${z.id}`, {
                              method: 'PUT',
                              headers: authHeaders(),
                              body: JSON.stringify({ ...z, standard_rate_cents: Math.round(Number(e.target.value) * 100) }),
                            });
                            loadZones();
                            refreshBootstrap();
                            showToast('Shipping rate updated.', 'success');
                          }}
                          className="w-full h-9 px-2.5 border border-[#D5D0C7] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[#6E6B65] mb-1">Express Rate ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          defaultValue={(z.express_rate_cents / 100).toFixed(2)}
                          onBlur={async (e) => {
                            await fetch(`/api/admin/shipping-zones/${z.id}`, {
                              method: 'PUT',
                              headers: authHeaders(),
                              body: JSON.stringify({ ...z, express_rate_cents: Math.round(Number(e.target.value) * 100) }),
                            });
                            loadZones();
                            refreshBootstrap();
                          }}
                          className="w-full h-9 px-2.5 border border-[#D5D0C7] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[#6E6B65] mb-1">Free Threshold ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          defaultValue={(z.free_shipping_threshold_cents / 100).toFixed(2)}
                          onBlur={async (e) => {
                            await fetch(`/api/admin/shipping-zones/${z.id}`, {
                              method: 'PUT',
                              headers: authHeaders(),
                              body: JSON.stringify({
                                ...z,
                                free_shipping_threshold_cents: Math.round(Number(e.target.value) * 100),
                              }),
                            });
                            loadZones();
                            refreshBootstrap();
                          }}
                          className="w-full h-9 px-2.5 border border-[#D5D0C7] font-mono"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. REVIEWS MODERATION */}
          {tab === 'reviews' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#141413]">Customer Review Moderation</h2>
              <div className="bg-white border border-[#E6E2DA] divide-y divide-[#E6E2DA] text-xs">
                {reviews.map((r) => (
                  <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-semibold text-[#141413]">
                        {r.product_name} · {r.rating}/5 ★ by {r.author_name}{' '}
                        {r.verified_purchase ? <span className="text-[#166534]">· Verified Purchase</span> : ''}
                      </p>
                      <p className="text-[#4A4843]">{r.comment}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/reviews/${r.id}`, {
                            method: 'PATCH',
                            headers: authHeaders(),
                            body: JSON.stringify({ approved: !r.approved }),
                          });
                          loadReviews();
                        }}
                        className={`px-3 py-1 border cursor-pointer ${
                          r.approved ? 'border-[#166534] text-[#166534]' : 'border-[#D5D0C7] text-[#6E6B65]'
                        }`}
                      >
                        {r.approved ? 'Approved' : 'Pending / Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/reviews/${r.id}`, { method: 'DELETE', headers: authHeaders() });
                          loadReviews();
                        }}
                        className="p-1.5 text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. CMS, CONTENT, FAQS & PAYMENTS */}
          {tab === 'cms' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/admin/settings', {
                  method: 'PUT',
                  headers: authHeaders(),
                  body: JSON.stringify(cmsSettings),
                });
                if (res.ok) {
                  await refreshBootstrap();
                  showToast('Store content & settings published.', 'success');
                }
              }}
              className="space-y-6 bg-white border border-[#E6E2DA] p-6 text-xs"
            >
              <div className="flex items-center justify-between border-b border-[#E6E2DA] pb-3">
                <h2 className="font-display text-xl font-semibold text-[#141413]">Storefront Content &amp; Policies</h2>
                <button type="submit" className="h-9 px-5 bg-[#141413] text-white font-semibold cursor-pointer">
                  Save &amp; Publish CMS
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#4A4843] mb-1">Announcement Bar Text</label>
                  <input
                    type="text"
                    value={cmsSettings.announcement_text || ''}
                    onChange={(e) => setCmsSettings({ ...cmsSettings, announcement_text: e.target.value })}
                    className="w-full h-9 px-3 border border-[#D5D0C7]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4843] mb-1">Hero Headline</label>
                  <input
                    type="text"
                    value={cmsSettings.hero_headline || ''}
                    onChange={(e) => setCmsSettings({ ...cmsSettings, hero_headline: e.target.value })}
                    className="w-full h-9 px-3 border border-[#D5D0C7]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4843] mb-1">Spotlight Product Slug</label>
                  <input
                    type="text"
                    value={cmsSettings.spotlight_slug || ''}
                    onChange={(e) => setCmsSettings({ ...cmsSettings, spotlight_slug: e.target.value })}
                    className="w-full h-9 px-3 border border-[#D5D0C7] font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#4A4843] mb-1">Hero Subheadline</label>
                  <input
                    type="text"
                    value={cmsSettings.hero_subheadline || ''}
                    onChange={(e) => setCmsSettings({ ...cmsSettings, hero_subheadline: e.target.value })}
                    className="w-full h-9 px-3 border border-[#D5D0C7]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#4A4843] mb-1">Brand Story Headline</label>
                  <input
                    type="text"
                    value={cmsSettings.brand_story_headline || ''}
                    onChange={(e) => setCmsSettings({ ...cmsSettings, brand_story_headline: e.target.value })}
                    className="w-full h-9 px-3 border border-[#D5D0C7]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#4A4843] mb-1">Brand Story Copy</label>
                  <textarea
                    rows={3}
                    value={cmsSettings.brand_story_body || ''}
                    onChange={(e) => setCmsSettings({ ...cmsSettings, brand_story_body: e.target.value })}
                    className="w-full p-3 border border-[#D5D0C7]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4843] mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={cmsSettings.contact_email || ''}
                    onChange={(e) => setCmsSettings({ ...cmsSettings, contact_email: e.target.value })}
                    className="w-full h-9 px-3 border border-[#D5D0C7]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4843] mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={cmsSettings.contact_phone || ''}
                    onChange={(e) => setCmsSettings({ ...cmsSettings, contact_phone: e.target.value })}
                    className="w-full h-9 px-3 border border-[#D5D0C7]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#4A4843] mb-1">Shipping Policy</label>
                  <textarea
                    rows={2}
                    value={cmsSettings.shipping_policy || ''}
                    onChange={(e) => setCmsSettings({ ...cmsSettings, shipping_policy: e.target.value })}
                    className="w-full p-3 border border-[#D5D0C7]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#4A4843] mb-1">Return Policy</label>
                  <textarea
                    rows={2}
                    value={cmsSettings.return_policy || ''}
                    onChange={(e) => setCmsSettings({ ...cmsSettings, return_policy: e.target.value })}
                    className="w-full p-3 border border-[#D5D0C7]"
                  />
                </div>
              </div>

              {/* Payment Providers Status & Toggles */}
              <div className="pt-4 border-t border-[#E6E2DA] space-y-2">
                <h3 className="font-semibold text-[#141413]">Payment Providers Status</h3>
                <p className="text-[#6E6B65]">
                  Stripe Checkout (Visa / Mastercard / Amex / Discover / Apple Pay / Google Pay / Klarna):{' '}
                  {paymentProviders.stripeConfigured ? 'Live Keys Active' : 'Sandbox Preview Active (set STRIPE_SECRET_KEY for live)'} ·
                  PayPal: {paymentProviders.paypalConfigured ? 'Live Keys Active' : 'Sandbox Preview Active (set PAYPAL_CLIENT_ID & PAYPAL_CLIENT_SECRET for live)'}
                </p>
                <div className="flex flex-wrap gap-6 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cmsSettings.sandbox_payments_enabled !== 'false'}
                      onChange={(e) =>
                        setCmsSettings({ ...cmsSettings, sandbox_payments_enabled: e.target.checked ? 'true' : 'false' })
                      }
                      className="accent-[#C8432B]"
                    />
                    Enable Sandbox Checkout Mode (US Cards, PayPal, Apple/Google Pay, Klarna)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cmsSettings.cod_enabled === 'true'}
                      onChange={(e) => setCmsSettings({ ...cmsSettings, cod_enabled: e.target.checked ? 'true' : 'false' })}
                      className="accent-[#141413]"
                    />
                    Enable Cash on Delivery (COD)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cmsSettings.bank_transfer_enabled === 'true'}
                      onChange={(e) =>
                        setCmsSettings({ ...cmsSettings, bank_transfer_enabled: e.target.checked ? 'true' : 'false' })
                      }
                      className="accent-[#141413]"
                    />
                    Enable Direct Bank Transfer
                  </label>
                </div>
              </div>

              {/* FAQs Editor */}
              <div className="pt-4 border-t border-[#E6E2DA] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[#141413]">FAQ Items ({cmsFaqs.length})</h3>
                  <button
                    type="button"
                    onClick={() => {
                      const next = [
                        ...cmsFaqs,
                        { id: `faq-${Date.now()}`, category: 'General', question: 'New Question', answer: 'Answer text' },
                      ];
                      setCmsSettings({ ...cmsSettings, faqs_json: JSON.stringify(next) });
                    }}
                    className="px-3 py-1 border border-[#141413] cursor-pointer"
                  >
                    + Add FAQ
                  </button>
                </div>
                {cmsFaqs.map((faq, idx) => (
                  <div key={faq.id} className="p-3 bg-[#F3F1EC] border border-[#E6E2DA] space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) => {
                          const next = [...cmsFaqs];
                          next[idx] = { ...next[idx], question: e.target.value };
                          setCmsSettings({ ...cmsSettings, faqs_json: JSON.stringify(next) });
                        }}
                        className="flex-1 h-8 px-2 bg-white border border-[#D5D0C7]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = cmsFaqs.filter((_, i) => i !== idx);
                          setCmsSettings({ ...cmsSettings, faqs_json: JSON.stringify(next) });
                        }}
                        className="px-2 text-[#B91C1C] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...cmsFaqs];
                        next[idx] = { ...next[idx], answer: e.target.value };
                        setCmsSettings({ ...cmsSettings, faqs_json: JSON.stringify(next) });
                      }}
                      className="w-full p-2 bg-white border border-[#D5D0C7]"
                    />
                  </div>
                ))}
              </div>
            </form>
          )}

          {/* 10. CONTACT MESSAGES & SUBSCRIBERS */}
          {tab === 'messages' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
              <div className="lg:col-span-7 space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#141413]">
                  Contact Messages ({messagesData.messages.length})
                </h2>
                <div className="bg-white border border-[#E6E2DA] divide-y divide-[#E6E2DA]">
                  {messagesData.messages.length === 0 ? (
                    <p className="p-6 text-[#6E6B65]">No contact inquiries yet.</p>
                  ) : (
                    messagesData.messages.map((m) => (
                      <div key={m.id} className="p-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#141413]">
                            {m.subject} — {m.name} ({m.email})
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/messages/${m.id}`, {
                                method: 'PATCH',
                                headers: authHeaders(),
                                body: JSON.stringify({ status: m.status === 'new' ? 'replied' : 'read' }),
                              });
                              loadMessages();
                            }}
                            className="px-2 py-0.5 border border-[#D5D0C7] uppercase cursor-pointer"
                          >
                            {m.status}
                          </button>
                        </div>
                        <p className="text-[#4A4843]">{m.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#141413]">
                  Newsletter Subscribers ({messagesData.subscribers.length})
                </h2>
                <div className="bg-white border border-[#E6E2DA] divide-y divide-[#E6E2DA]">
                  {messagesData.subscribers.map((s) => (
                    <div key={s.id} className="px-4 py-2.5 flex justify-between">
                      <span className="font-mono">{s.email}</span>
                      <span className="text-[#6E6B65]">{s.created_at.slice(0, 10)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Product Editor Modal */}
      {editingProduct !== undefined && (
        <AdminProductEditor
          product={editingProduct}
          adminToken={adminToken}
          onClose={() => setEditingProduct(undefined)}
          onSaved={() => {
            loadProducts();
            refreshBootstrap();
          }}
        />
      )}

      {/* Product Delete Confirmation Dialog */}
      {deleteConfirmProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-sm bg-white border border-[#E6E2DA] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#141413]">Delete Design?</h3>
            <p className="text-xs text-[#4A4843]">
              Are you sure you want to permanently delete <strong>{deleteConfirmProduct.name}</strong>? This removes all variants and images.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmProduct(null)}
                className="h-9 px-4 border border-[#D5D0C7] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch(`/api/admin/products/${deleteConfirmProduct.id}`, {
                    method: 'DELETE',
                    headers: authHeaders(),
                  });
                  if (res.ok) {
                    setDeleteConfirmProduct(null);
                    loadProducts();
                    refreshBootstrap();
                    showToast('Product deleted.', 'info');
                  }
                }}
                className="h-9 px-4 bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
              >
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
