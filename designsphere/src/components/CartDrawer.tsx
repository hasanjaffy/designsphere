import React, { useState } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, Tag, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';
import { TeeMockup } from './TeeMockup';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    applyCoupon,
    removeCoupon,
    navigate,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  if (!cartOpen) return null;

  const estimatedTotal = Math.max(0, cart.subtotal_cents - cart.discount_cents);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    if (!couponInput.trim()) return;
    const res = await applyCoupon(couponInput.trim());
    if (!res.ok) {
      setCouponError(res.error || 'Invalid coupon');
    } else {
      setCouponInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/50" onClick={() => setCartOpen(false)} />
      <aside className="relative z-10 w-full max-w-md bg-[#FAF9F6] h-full flex flex-col border-l border-[#E6E2DA] shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E6E2DA] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#141413]" />
            <h2 className="font-display text-lg font-semibold text-[#141413]">
              Shopping Bag ({cart.items.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="p-2 text-[#4A4843] hover:text-[#141413] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {cart.items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#B0ACA4] mb-3" />
              <p className="text-base font-medium text-[#141413]">Your bag is empty</p>
              <p className="text-sm text-[#6E6B65] mt-1 max-w-xs">
                Explore original graphic tees, caps, ceramic mugs, and throw pillows for every age.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="mt-6 px-6 py-2.5 bg-[#141413] text-[#FAF9F6] text-xs font-medium tracking-wide cursor-pointer"
              >
                Explore Designs
              </button>
            </div>
          ) : (
            cart.items.map((item) => (
              <div key={item.variant_id} className="flex gap-4 pb-5 border-b border-[#E6E2DA]">
                <div className="w-20 h-24 bg-[#F3F1EC] border border-[#E6E2DA] shrink-0 overflow-hidden">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.product_name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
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

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCartOpen(false);
                          navigate(`/product/${item.product_slug}`);
                        }}
                        className="text-sm font-semibold text-[#141413] hover:underline text-left truncate cursor-pointer"
                      >
                        {item.product_name}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.variant_id)}
                        aria-label={`Remove ${item.product_name}`}
                        className="text-[#8E8A82] hover:text-[#B91C1C] p-0.5 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#6E6B65] mt-0.5">
                      {item.color_name} · Size {item.size_code}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center border border-[#D5D0C7] bg-white">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.variant_id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-mono tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.max_stock}
                        onClick={() => updateCartQty(item.variant_id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#141413] hover:bg-[#F3F1EC] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-medium text-[#141413] tabular-nums">
                      {formatPrice(item.unit_price_cents * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer / Coupon / Subtotal */}
        {cart.items.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E6E2DA] space-y-4">
            {/* Coupon Form */}
            {cart.coupon ? (
              <div className="flex items-center justify-between bg-[#F3F1EC] px-3 py-2 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-[#141413]">
                  <Tag className="w-3.5 h-3.5" />
                  Code <span className="font-mono">{cart.coupon.code}</span> applied
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-[#B91C1C] hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Promo code (e.g. WELCOME15)"
                    className="flex-1 h-9 px-3 border border-[#D5D0C7] text-xs bg-[#FAF9F6] focus:outline-none focus:border-[#141413]"
                  />
                  <button
                    type="submit"
                    className="h-9 px-4 border border-[#141413] text-xs font-medium text-[#141413] hover:bg-[#141413] hover:text-white transition-colors cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-xs text-[#B91C1C]">{couponError}</p>}
              </form>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#4A4843]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#141413]">{formatPrice(cart.subtotal_cents)}</span>
              </div>
              {cart.discount_cents > 0 && (
                <div className="flex justify-between text-[#166534]">
                  <span>Discount</span>
                  <span className="tabular-nums font-medium">−{formatPrice(cart.discount_cents)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-[#6E6B65]">
                <span>Shipping &amp; Taxes</span>
                <span>Calculated at checkout</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E6E2DA] text-base font-semibold text-[#141413]">
                <span>Estimated Total</span>
                <span className="tabular-nums">{formatPrice(estimatedTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                navigate('/checkout');
              }}
              className="w-full h-12 bg-[#141413] hover:bg-[#2A2A28] text-[#FAF9F6] text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
