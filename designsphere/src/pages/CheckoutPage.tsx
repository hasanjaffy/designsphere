import React, { useEffect, useState } from 'react';
import { Lock, AlertCircle, CheckCircle2, Tag, CreditCard, Wallet, Smartphone, Split, ShieldCheck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Address } from '../types';
import { formatPrice } from '../utils/format';
import { TeeMockup } from '../components/TeeMockup';

const COUNTRIES = [
  'United States',
  'Canada',
  'United Kingdom',
  'Germany',
  'France',
  'Netherlands',
  'Australia',
  'Japan',
  'Singapore',
  'United Arab Emirates',
  'South Korea',
  'Italy',
  'Spain',
  'Sweden',
  'Other',
];

export function CheckoutPage() {
  const {
    cart,
    customerToken,
    customerUser,
    guestToken,
    paymentProviders,
    settings,
    applyCoupon,
    removeCoupon,
    refreshCart,
    navigate,
    showToast,
  } = useStore();

  const [email, setEmail] = useState(customerUser?.email || '');
  const [fullName, setFullName] = useState(customerUser?.full_name || '');
  const [country, setCountry] = useState('United States');
  const [address1, setAddress1] = useState('');
  const [address2, setAddress2] = useState('');
  const [city, setCity] = useState('');
  const [stateRegion, setStateRegion] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [phone, setPhone] = useState('');
  const [billingSame, setBillingSame] = useState(true);
  const [billingAddress, setBillingAddress] = useState({ full_name: '', address_line1: '', city: '', country: 'United States', postal_code: '' });
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [orderNotes, setOrderNotes] = useState('');
  const canUseCardMethods = paymentProviders.stripeConfigured || paymentProviders.sandboxPaymentsEnabled;
  const canUsePaypal = paymentProviders.paypalConfigured || paymentProviders.sandboxPaymentsEnabled;
  const [paymentMethod, setPaymentMethod] = useState<
    'card' | 'paypal' | 'apple_google_pay' | 'klarna' | 'cod' | 'bank_transfer'
  >(
    canUseCardMethods
      ? 'card'
      : canUsePaypal
      ? 'paypal'
      : paymentProviders.bankTransferEnabled
      ? 'bank_transfer'
      : 'cod'
  );

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [shippingQuote, setShippingQuote] = useState({
    shipping_cents: 800,
    standard_rate_cents: 800,
    express_rate_cents: 2200,
    free_shipping_threshold_cents: 9500,
    estimated_days: '4–7 business days',
    zone_name: 'North America',
  });
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sandboxModal, setSandboxModal] = useState<{
    orderNumber: string;
    provider: string;
    totalCents: number;
    email: string;
  } | null>(null);
  const [authorizingSandbox, setAuthorizingSandbox] = useState(false);

  useEffect(() => {
    if (customerUser) {
      if (!email) setEmail(customerUser.email);
      if (!fullName) setFullName(customerUser.full_name);
    }
  }, [customerUser, email, fullName]);

  useEffect(() => {
    if (!customerToken) return;
    fetch('/api/account/addresses', { headers: { Authorization: `Bearer ${customerToken}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.addresses?.length) {
          setSavedAddresses(data.addresses);
          const def = data.addresses.find((a: Address) => a.is_default) || data.addresses[0];
          if (def && !address1) {
            setFullName(def.full_name);
            setCountry(def.country);
            setAddress1(def.address_line1);
            setAddress2(def.address_line2);
            setCity(def.city);
            setStateRegion(def.state);
            setPostalCode(def.postal_code);
            setPhone(def.phone);
          }
        }
      })
      .catch(() => {});
  }, [customerToken, address1]);

  useEffect(() => {
    fetch('/api/shipping/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        country,
        subtotal_cents: cart.subtotal_cents,
        shipping_method: shippingMethod,
        coupon_code: cart.coupon?.code,
      }),
    })
      .then((r) => r.json())
      .then((data) => setShippingQuote((prev) => ({ ...prev, ...data })))
      .catch(() => {});
  }, [country, cart.subtotal_cents, shippingMethod, cart.coupon]);

  if (cart.items.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#141413]">Your Bag Is Empty</h1>
        <p className="text-sm text-[#6E6B65]">Add original graphic T-shirts to your bag before proceeding to checkout.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-7 py-3 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer"
        >
          Browse Designs
        </button>
      </main>
    );
  }

  const taxRate = Math.max(0, Number(settings.tax_rate_percent || 0));
  const taxable = Math.max(0, cart.subtotal_cents - cart.discount_cents);
  const taxCents = Math.round((taxable * taxRate) / 100);
  const totalCents = taxable + shippingQuote.shipping_cents + taxCents;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-guest-token': guestToken,
      };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          email,
          full_name: fullName,
          country,
          address_line1: address1,
          address_line2: address2,
          city,
          state: stateRegion,
          postal_code: postalCode,
          phone,
          billing_same: billingSame,
          billing_address: billingSame ? {} : billingAddress,
          shipping_method: shippingMethod,
          payment_method: paymentMethod,
          coupon_code: cart.coupon?.code || null,
          order_notes: orderNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not complete checkout.');
        return;
      }

      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }

      if (data.sandboxFlow) {
        setSandboxModal({
          orderNumber: data.order.order_number,
          provider: data.provider || paymentMethod,
          totalCents: data.order.total_cents,
          email,
        });
        return;
      }

      await refreshCart();
      showToast(`Order ${data.order.order_number} confirmed.`, 'success');
      navigate(`/order/${data.order.order_number}?email=${encodeURIComponent(email)}`);
    } catch {
      setErrorMsg('Network error while submitting order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAuthorizeSandbox = async () => {
    if (!sandboxModal) return;
    setAuthorizingSandbox(true);
    setErrorMsg('');
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-guest-token': guestToken,
      };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;

      const res = await fetch('/api/payments/sandbox/authorize', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          orderNumber: sandboxModal.orderNumber,
          provider: sandboxModal.provider,
          email: sandboxModal.email,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to authorize sandbox payment.');
        setSandboxModal(null);
        return;
      }
      const confirmedNumber = sandboxModal.orderNumber;
      const confirmedEmail = sandboxModal.email;
      setSandboxModal(null);
      await refreshCart();
      showToast(`Payment verified — Order ${confirmedNumber} confirmed.`, 'success');
      navigate(`/order/${confirmedNumber}?email=${encodeURIComponent(confirmedEmail)}`);
    } catch {
      setErrorMsg('Network error while authorizing payment.');
      setSandboxModal(null);
    } finally {
      setAuthorizingSandbox(false);
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      <div className="pb-6 border-b border-[#E6E2DA] flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">DesignSphere Global Checkout</p>
          <h1 className="font-display text-3xl font-bold text-[#141413] mt-1">Checkout</h1>
        </div>
        {!customerUser && (
          <button
            type="button"
            onClick={() => navigate('/account')}
            className="text-xs font-medium text-[#141413] underline cursor-pointer"
          >
            Have an account? Sign in
          </button>
        )}
      </div>

      <form onSubmit={handlePlaceOrder} className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Shipping, Delivery, Payment */}
        <div className="lg:col-span-7 space-y-8">
          {errorMsg && (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Saved Address Quick Pick */}
          {savedAddresses.length > 0 && (
            <div className="p-4 bg-[#F3F1EC] border border-[#E6E2DA] space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#141413]">Saved Addresses</p>
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setFullName(addr.full_name);
                      setCountry(addr.country);
                      setAddress1(addr.address_line1);
                      setAddress2(addr.address_line2);
                      setCity(addr.city);
                      setStateRegion(addr.state);
                      setPostalCode(addr.postal_code);
                      setPhone(addr.phone);
                    }}
                    className="px-3 py-1.5 bg-white border border-[#D5D0C7] text-xs hover:border-[#141413] cursor-pointer"
                  >
                    {addr.label}: {addr.address_line1}, {addr.city}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Contact & Shipping Address */}
          <section className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#141413]">1. Contact &amp; Shipping Address</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="For order confirmation & tracking"
                  className="w-full h-11 px-3.5 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3.5 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Country *</label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full h-11 px-3 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Street Address *</label>
                <input
                  type="text"
                  required
                  value={address1}
                  onChange={(e) => setAddress1(e.target.value)}
                  className="w-full h-11 px-3.5 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Apartment, Suite, Unit (Optional)</label>
                <input
                  type="text"
                  value={address2}
                  onChange={(e) => setAddress2(e.target.value)}
                  className="w-full h-11 px-3.5 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-11 px-3.5 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">State / Region</label>
                <input
                  type="text"
                  value={stateRegion}
                  onChange={(e) => setStateRegion(e.target.value)}
                  className="w-full h-11 px-3.5 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Postal Code *</label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full h-11 px-3.5 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Phone (for courier updates)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-11 px-3.5 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#4A4843] pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={billingSame}
                onChange={(e) => setBillingSame(e.target.checked)}
                className="w-4 h-4 accent-[#141413]"
              />
              Billing address is the same as shipping address
            </label>

            {!billingSame && (
              <div className="p-4 bg-[#F3F1EC] border border-[#E6E2DA] grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Billing Full Name"
                  value={billingAddress.full_name}
                  onChange={(e) => setBillingAddress({ ...billingAddress, full_name: e.target.value })}
                  className="h-10 px-3 bg-white border border-[#D5D0C7] text-sm"
                />
                <input
                  type="text"
                  placeholder="Billing Street Address"
                  value={billingAddress.address_line1}
                  onChange={(e) => setBillingAddress({ ...billingAddress, address_line1: e.target.value })}
                  className="h-10 px-3 bg-white border border-[#D5D0C7] text-sm"
                />
                <input
                  type="text"
                  placeholder="Billing City"
                  value={billingAddress.city}
                  onChange={(e) => setBillingAddress({ ...billingAddress, city: e.target.value })}
                  className="h-10 px-3 bg-white border border-[#D5D0C7] text-sm"
                />
                <input
                  type="text"
                  placeholder="Billing Postal Code"
                  value={billingAddress.postal_code}
                  onChange={(e) => setBillingAddress({ ...billingAddress, postal_code: e.target.value })}
                  className="h-10 px-3 bg-white border border-[#D5D0C7] text-sm"
                />
              </div>
            )}
          </section>

          {/* Shipping Method */}
          <section className="space-y-3 pt-4 border-t border-[#E6E2DA]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#141413]">2. Shipping Method ({shippingQuote.zone_name})</h2>
              <span className="text-xs text-[#6E6B65]">
                Free Standard over {formatPrice(shippingQuote.free_shipping_threshold_cents)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`p-4 border cursor-pointer flex items-center justify-between ${
                  shippingMethod === 'standard' ? 'border-[#141413] bg-white' : 'border-[#E6E2DA] bg-[#F3F1EC]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={shippingMethod === 'standard'}
                    onChange={() => setShippingMethod('standard')}
                    className="accent-[#141413]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#141413]">Standard International</p>
                    <p className="text-xs text-[#6E6B65]">Est. 4–10 business days</p>
                  </div>
                </div>
                <span className="text-sm font-mono font-medium">
                  {cart.subtotal_cents >= shippingQuote.free_shipping_threshold_cents || cart.coupon?.discount_type === 'free_shipping'
                    ? 'FREE'
                    : formatPrice(shippingQuote.standard_rate_cents)}
                </span>
              </label>

              <label
                className={`p-4 border cursor-pointer flex items-center justify-between ${
                  shippingMethod === 'express' ? 'border-[#141413] bg-white' : 'border-[#E6E2DA] bg-[#F3F1EC]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={shippingMethod === 'express'}
                    onChange={() => setShippingMethod('express')}
                    className="accent-[#141413]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#141413]">Express Courier</p>
                    <p className="text-xs text-[#6E6B65]">Est. 2–5 business days</p>
                  </div>
                </div>
                <span className="text-sm font-mono font-medium">{formatPrice(shippingQuote.express_rate_cents)}</span>
              </label>
            </div>
          </section>

          {/* Payment Method */}
          <section className="space-y-3 pt-4 border-t border-[#E6E2DA]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#141413]">3. Payment Method (USD $)</h2>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#6E6B65]">
                US &amp; Global Methods Accepted
              </span>
            </div>

            <div className="space-y-2.5">
              {/* US & Global Credit / Debit Cards */}
              <label
                className={`p-4 border flex items-start justify-between gap-3 ${
                  !canUseCardMethods
                    ? 'border-[#E6E2DA] bg-[#F3F1EC]/70 opacity-75 cursor-not-allowed'
                    : paymentMethod === 'card'
                    ? 'border-[#141413] ring-1 ring-[#141413] bg-white cursor-pointer'
                    : 'border-[#E6E2DA] bg-white hover:border-[#9E998F] cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!canUseCardMethods}
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                    className="mt-1 accent-[#C8432B]"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#141413]" />
                      <p className="text-sm font-semibold text-[#141413]">Credit or Debit Card</p>
                    </div>
                    <p className="text-xs text-[#6E6B65] mt-1">
                      {paymentProviders.stripeConfigured
                        ? 'Secure hosted card checkout powered by Stripe.'
                        : 'All major US & international cards supported via hosted sandbox checkout.'}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {['VISA', 'MASTERCARD', 'AMEX', 'DISCOVER'].map((brand) => (
                        <span
                          key={brand}
                          className="px-2 py-0.5 text-[10px] font-mono font-semibold border border-[#D5D0C7] bg-[#FAF9F6] text-[#141413]"
                        >
                          {brand}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </label>

              {/* PayPal */}
              <label
                className={`p-4 border flex items-start justify-between gap-3 ${
                  !canUsePaypal
                    ? 'border-[#E6E2DA] bg-[#F3F1EC]/70 opacity-75 cursor-not-allowed'
                    : paymentMethod === 'paypal'
                    ? 'border-[#003087] ring-1 ring-[#003087] bg-white cursor-pointer'
                    : 'border-[#E6E2DA] bg-white hover:border-[#9E998F] cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!canUsePaypal}
                    checked={paymentMethod === 'paypal'}
                    onChange={() => setPaymentMethod('paypal')}
                    className="mt-1 accent-[#003087]"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Wallet className="w-4 h-4 text-[#003087]" />
                      <p className="text-sm font-semibold text-[#141413]">PayPal</p>
                      <span className="px-2 py-0.5 text-[10px] font-mono font-semibold border border-[#0070BA]/30 bg-[#F0F7FF] text-[#003087]">
                        PayPal · Pay in 4
                      </span>
                    </div>
                    <p className="text-xs text-[#6E6B65] mt-1">
                      {paymentProviders.paypalConfigured
                        ? 'Pay securely with your PayPal balance, US bank, or linked card.'
                        : 'Pay with PayPal Wallet or US Pay in 4 (sandbox preview ready).'}
                    </p>
                  </div>
                </div>
              </label>

              {/* Apple Pay & Google Pay */}
              <label
                className={`p-4 border flex items-start justify-between gap-3 ${
                  !canUseCardMethods
                    ? 'border-[#E6E2DA] bg-[#F3F1EC]/70 opacity-75 cursor-not-allowed'
                    : paymentMethod === 'apple_google_pay'
                    ? 'border-[#141413] ring-1 ring-[#141413] bg-white cursor-pointer'
                    : 'border-[#E6E2DA] bg-white hover:border-[#9E998F] cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!canUseCardMethods}
                    checked={paymentMethod === 'apple_google_pay'}
                    onChange={() => setPaymentMethod('apple_google_pay')}
                    className="mt-1 accent-[#C8432B]"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Smartphone className="w-4 h-4 text-[#141413]" />
                      <p className="text-sm font-semibold text-[#141413]">Apple Pay &amp; Google Pay</p>
                      <span className="px-2 py-0.5 text-[10px] font-mono font-semibold border border-[#D5D0C7] bg-[#141413] text-[#FAF9F6]">
                        Express Wallet
                      </span>
                    </div>
                    <p className="text-xs text-[#6E6B65] mt-1">
                      Fast one-tap encrypted US digital wallet checkout without typing card numbers.
                    </p>
                  </div>
                </div>
              </label>

              {/* Klarna Pay in 4 */}
              <label
                className={`p-4 border flex items-start justify-between gap-3 ${
                  !canUseCardMethods
                    ? 'border-[#E6E2DA] bg-[#F3F1EC]/70 opacity-75 cursor-not-allowed'
                    : paymentMethod === 'klarna'
                    ? 'border-[#141413] ring-1 ring-[#141413] bg-white cursor-pointer'
                    : 'border-[#E6E2DA] bg-white hover:border-[#9E998F] cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!canUseCardMethods}
                    checked={paymentMethod === 'klarna'}
                    onChange={() => setPaymentMethod('klarna')}
                    className="mt-1 accent-[#C8432B]"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Split className="w-4 h-4 text-[#141413]" />
                      <p className="text-sm font-semibold text-[#141413]">Klarna — 4 Interest-Free Payments</p>
                      <span className="px-2 py-0.5 text-[10px] font-mono font-semibold border border-[#F4B6C2] bg-[#FFF0F4] text-[#141413]">
                        4 × {formatPrice(Math.round(totalCents / 4))}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E6B65] mt-1">
                      Split your US order into 4 interest-free biweekly installments with zero hidden fees.
                    </p>
                  </div>
                </div>
              </label>

              {/* Direct Bank Transfer */}
              {paymentProviders.bankTransferEnabled && (
                <label
                  className={`p-4 border flex items-start gap-3 cursor-pointer ${
                    paymentMethod === 'bank_transfer'
                      ? 'border-[#141413] ring-1 ring-[#141413] bg-white'
                      : 'border-[#E6E2DA] bg-white hover:border-[#9E998F]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'bank_transfer'}
                    onChange={() => setPaymentMethod('bank_transfer')}
                    className="mt-1 accent-[#141413]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#141413]">Direct Bank Transfer / ACH Invoice</p>
                    <p className="text-xs text-[#6E6B65] mt-0.5">
                      Reserves inventory immediately. Transfer instructions appear on your order confirmation.
                    </p>
                  </div>
                </label>
              )}

              {/* Cash on Delivery */}
              {paymentProviders.codEnabled && (
                <label
                  className={`p-4 border flex items-start gap-3 cursor-pointer ${
                    paymentMethod === 'cod'
                      ? 'border-[#141413] ring-1 ring-[#141413] bg-white'
                      : 'border-[#E6E2DA] bg-white hover:border-[#9E998F]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-[#141413]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#141413]">Cash on Delivery (COD)</p>
                    <p className="text-xs text-[#6E6B65] mt-0.5">
                      Pay in cash upon courier arrival. Total due at delivery: {formatPrice(totalCents)}.
                    </p>
                  </div>
                </label>
              )}
            </div>
          </section>

          {/* Order Notes */}
          <section className="space-y-2 pt-2">
            <label className="block text-xs font-medium text-[#4A4843]">Order Notes (Optional)</label>
            <textarea
              rows={2}
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder="Delivery instructions or gift note..."
              className="w-full p-3 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
            />
          </section>
        </div>

        {/* Right: Sticky Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 p-6 sm:p-8 bg-white border border-[#E6E2DA] space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#141413] pb-3 border-b border-[#E6E2DA]">
            Order Summary ({cart.items.reduce((s, i) => s + i.quantity, 0)} items)
          </h2>

          <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
            {cart.items.map((item) => (
              <div key={item.variant_id} className="flex gap-3">
                <div className="w-16 h-20 bg-[#F3F1EC] border border-[#E6E2DA] shrink-0 overflow-hidden">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.product_name} className="w-full h-full object-cover" />
                  ) : (
                    <TeeMockup
                      artworkKey={item.artwork_key}
                      designName={item.design_name}
                      shirtHex={item.hex_code}
                      productType={item.product_type}
                      className="w-full h-full"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#141413] truncate">{item.product_name}</p>
                  <p className="text-xs text-[#6E6B65]">
                    {item.color_name} · {item.size_code} · Qty {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-mono tabular-nums text-[#141413]">
                  {formatPrice(item.unit_price_cents * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon */}
          <div className="pt-3 border-t border-[#E6E2DA]">
            {cart.coupon ? (
              <div className="flex items-center justify-between text-xs bg-[#F3F1EC] px-3 py-2">
                <span className="flex items-center gap-1.5 font-medium">
                  <Tag className="w-3.5 h-3.5" /> {cart.coupon.code} applied
                </span>
                <button type="button" onClick={removeCoupon} className="text-[#B91C1C] cursor-pointer">
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Coupon code (WELCOME15)"
                  className="flex-1 h-9 px-3 border border-[#D5D0C7] text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    setCouponMsg('');
                    const res = await applyCoupon(couponInput);
                    if (!res.ok) setCouponMsg(res.error || 'Invalid coupon');
                    else setCouponInput('');
                  }}
                  className="h-9 px-4 border border-[#141413] text-xs font-medium cursor-pointer"
                >
                  Apply
                </button>
              </div>
            )}
            {couponMsg && <p className="text-xs text-[#B91C1C] mt-1">{couponMsg}</p>}
          </div>

          {/* Totals */}
          <div className="pt-3 border-t border-[#E6E2DA] space-y-2 text-sm">
            <div className="flex justify-between text-[#4A4843]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatPrice(cart.subtotal_cents)}</span>
            </div>
            {cart.discount_cents > 0 && (
              <div className="flex justify-between text-[#166534]">
                <span>Coupon Discount</span>
                <span className="font-mono tabular-nums">−{formatPrice(cart.discount_cents)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#4A4843]">
              <span>Shipping ({shippingMethod})</span>
              <span className="font-mono tabular-nums">
                {shippingQuote.shipping_cents === 0 ? 'FREE' : formatPrice(shippingQuote.shipping_cents)}
              </span>
            </div>
            {taxCents > 0 && (
              <div className="flex justify-between text-[#4A4843]">
                <span>Estimated Tax ({taxRate}%)</span>
                <span className="font-mono tabular-nums">{formatPrice(taxCents)}</span>
              </div>
            )}
            <div className="flex justify-between pt-3 border-t border-[#E6E2DA] text-lg font-semibold text-[#141413]">
              <span>Total (USD)</span>
              <span className="font-mono tabular-nums">{formatPrice(totalCents)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 bg-[#C8432B] hover:bg-[#A93520] disabled:bg-[#8E8A82] text-[#FAF9F6] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Lock className="w-4 h-4" />
            {submitting ? 'Processing Order...' : `Complete Order — ${formatPrice(totalCents)}`}
          </button>

          <p className="text-[11px] text-[#6E6B65] flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#166534]" />
            Server-verified inventory &amp; encrypted checkout
          </p>
        </aside>
      </form>

      {/* Sandbox Payment Authorization Modal (No raw card numbers collected) */}
      {sandboxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md bg-white border border-[#E6E2DA] p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E6E2DA] pb-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#166534]" />
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#6E6B65]">
                    Hosted Sandbox Gateway
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#141413]">
                    {sandboxModal.provider === 'paypal'
                      ? 'PayPal Express Sandbox'
                      : sandboxModal.provider === 'apple_google_pay'
                      ? 'Apple Pay / Google Pay Sandbox'
                      : sandboxModal.provider === 'klarna'
                      ? 'Klarna Pay-in-4 Sandbox'
                      : 'US Card Checkout Sandbox'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSandboxModal(null)}
                className="p-1 text-[#6E6B65] hover:text-[#141413] cursor-pointer"
                aria-label="Close payment authorization"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#FAF9F6] border border-[#E6E2DA] p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6E6B65]">Order Reference</span>
                <span className="font-mono font-semibold text-[#141413]">{sandboxModal.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E6B65]">Customer Email</span>
                <span className="text-[#141413]">{sandboxModal.email}</span>
              </div>
              {sandboxModal.provider === 'card' && (
                <div className="flex justify-between">
                  <span className="text-[#6E6B65]">Accepted Networks</span>
                  <span className="font-mono text-[#141413]">Visa · MC · Amex · Discover</span>
                </div>
              )}
              {sandboxModal.provider === 'klarna' && (
                <div className="flex justify-between">
                  <span className="text-[#6E6B65]">Installment Plan</span>
                  <span className="font-mono text-[#141413]">
                    4 × {formatPrice(Math.round(sandboxModal.totalCents / 4))} (0% APR)
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#E6E2DA] text-sm font-bold text-[#141413]">
                <span>Amount to Authorize</span>
                <span className="font-mono">{formatPrice(sandboxModal.totalCents)}</span>
              </div>
            </div>

            <p className="text-[11px] text-[#6E6B65] leading-relaxed">
              Sandbox mode lets you test the complete checkout, inventory deduction, and order confirmation workflow without entering real card numbers. Add live Stripe or PayPal secrets in environment configuration before production launch.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => setSandboxModal(null)}
                className="sm:w-1/3 h-11 border border-[#D5D0C7] text-xs font-medium text-[#141413] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={authorizingSandbox}
                onClick={handleAuthorizeSandbox}
                className={`sm:w-2/3 h-11 text-xs font-semibold text-white cursor-pointer flex items-center justify-center gap-2 ${
                  sandboxModal.provider === 'paypal'
                    ? 'bg-[#003087] hover:bg-[#002266]'
                    : 'bg-[#C8432B] hover:bg-[#A93520]'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                {authorizingSandbox
                  ? 'Authorizing...'
                  : `Authorize & Complete Payment (${formatPrice(sandboxModal.totalCents)})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
