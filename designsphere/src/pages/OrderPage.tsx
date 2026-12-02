import React, { useEffect, useState } from 'react';
import { CheckCircle2, Package, Truck, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Order } from '../types';
import { formatPrice } from '../utils/format';

export function OrderPage({ orderNumberParam }: { orderNumberParam: string }) {
  const { currentPath, customerToken, refreshCart, navigate } = useStore();
  const params = new URLSearchParams(currentPath.split('?')[1] || '');
  const stripeSessionId = params.get('stripe_session_id');
  const paypalCapture = params.get('paypal');
  const paypalToken = params.get('token');
  const emailQuery = params.get('email') || '';

  const [lookupNumber, setLookupNumber] = useState(orderNumberParam === 'track' ? '' : orderNumberParam);
  const [lookupEmail, setLookupEmail] = useState(emailQuery);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(orderNumberParam !== 'track');
  const [error, setError] = useState('');

  useEffect(() => {
    async function verifyExternalAndFetch() {
      if (orderNumberParam === 'track') {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');

      if (stripeSessionId) {
        await fetch(`/api/payments/stripe/verify?session_id=${encodeURIComponent(stripeSessionId)}`).catch(() => {});
        await refreshCart();
      } else if (paypalCapture === 'capture' && paypalToken) {
        await fetch('/api/payments/paypal/capture', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paypalOrderId: paypalToken, orderNumber: orderNumberParam }),
        }).catch(() => {});
        await refreshCart();
      }

      const headers: Record<string, string> = {};
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
      const qs = lookupEmail ? `?email=${encodeURIComponent(lookupEmail)}` : '';
      const res = await fetch(`/api/orders/${encodeURIComponent(orderNumberParam)}${qs}`, { headers });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load order details.');
        setOrder(null);
      } else {
        setOrder(data.order);
      }
      setLoading(false);
    }

    verifyExternalAndFetch();
  }, [orderNumberParam, stripeSessionId, paypalCapture, paypalToken, customerToken, lookupEmail, refreshCart]);

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupNumber.trim()) return;
    navigate(`/order/${encodeURIComponent(lookupNumber.trim())}?email=${encodeURIComponent(lookupEmail.trim())}`);
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      {/* Order Lookup / Tracking Form */}
      {(orderNumberParam === 'track' || error) && (
        <div className="p-6 sm:p-8 bg-white border border-[#E6E2DA] space-y-4">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141413]">Track Your Order</h1>
          <p className="text-sm text-[#6E6B65]">
            Enter your DesignSphere order number and the email used at checkout to check shipment status.
          </p>
          <form onSubmit={handleTrackSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={lookupNumber}
              onChange={(e) => setLookupNumber(e.target.value)}
              placeholder="Order # (e.g. DS-2026-1041)"
              className="h-11 px-3.5 border border-[#D5D0C7] text-sm font-mono"
            />
            <input
              type="email"
              required
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="Checkout email"
              className="h-11 px-3.5 border border-[#D5D0C7] text-sm"
            />
            <button
              type="submit"
              className="h-11 bg-[#141413] text-[#FAF9F6] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              Find Order
            </button>
          </form>
          {error && <p className="text-xs text-[#B91C1C]">{error}</p>}
        </div>
      )}

      {loading && <div className="h-48 bg-[#EAE6DD] animate-pulse" />}

      {order && (
        <div className="bg-white border border-[#E6E2DA] p-6 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E6E2DA]">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#166534] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs uppercase tracking-widest text-[#6E6B65]">Order Confirmation</p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141413] font-mono">
                  {order.order_number}
                </h1>
                <p className="text-xs text-[#6E6B65] mt-1">
                  Placed on {order.created_at} · Status:{' '}
                  <span className="font-semibold text-[#141413] uppercase">{order.order_status}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-5 py-2.5 border border-[#141413] text-xs font-medium cursor-pointer self-start"
            >
              Continue Shopping
            </button>
          </div>

          {/* Shipment Tracking & Payment Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#F3F1EC] p-5 border border-[#E6E2DA] text-xs">
            <div className="space-y-1">
              <p className="text-[#6E6B65] uppercase tracking-wider flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" /> Shipping Destination
              </p>
              <p className="font-semibold text-[#141413]">{order.full_name}</p>
              <p className="text-[#4A4843]">
                {order.address_line1}, {order.city} {order.postal_code}, {order.country}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[#6E6B65] uppercase tracking-wider flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" /> Shipment Status
              </p>
              <p className="font-semibold text-[#141413] uppercase">{order.shipment_status}</p>
              <p className="text-[#4A4843]">
                {order.tracking_number
                  ? `${order.shipping_carrier || 'Carrier'}: ${order.tracking_number}`
                  : 'Tracking number will appear once dispatched.'}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[#6E6B65] uppercase tracking-wider">Payment</p>
              <p className="font-semibold text-[#141413] uppercase">
                {order.payment_method.replace(/_/g, ' ')} ({order.payment_status})
              </p>
              <p className="text-[#4A4843] font-mono">Total: {formatPrice(order.total_cents)}</p>
            </div>
          </div>

          {/* Order Items */}
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#141413]">Items</h2>
            <div className="divide-y divide-[#E6E2DA] border-t border-b border-[#E6E2DA]">
              {(order.items || []).map((item) => (
                <div key={item.id} className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#141413]">{item.product_name}</p>
                    <p className="text-xs text-[#6E6B65]">
                      {item.design_name} · {item.color_name} · Size {item.size_code} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-mono tabular-nums text-[#141413]">
                    {formatPrice(item.unit_price_cents * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="max-w-xs ml-auto space-y-1.5 text-sm">
            <div className="flex justify-between text-[#4A4843]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatPrice(order.subtotal_cents)}</span>
            </div>
            {order.discount_cents > 0 && (
              <div className="flex justify-between text-[#166534]">
                <span>Discount</span>
                <span className="font-mono tabular-nums">−{formatPrice(order.discount_cents)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#4A4843]">
              <span>Shipping</span>
              <span className="font-mono tabular-nums">{formatPrice(order.shipping_cents)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E6E2DA] font-semibold text-[#141413]">
              <span>Total (USD)</span>
              <span className="font-mono tabular-nums">{formatPrice(order.total_cents)}</span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
