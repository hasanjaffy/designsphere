import React, { useState, useEffect } from 'react';
import { X, Heart, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';
import { TeeMockup } from './TeeMockup';

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart, toggleWishlist, wishlistIds, navigate } = useStore();
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');

  useEffect(() => {
    if (!quickViewProduct) return;
    const avail = quickViewProduct.variants.find((v) => v.available && v.stock_qty > 0) || quickViewProduct.variants[0];
    setSelectedColor(avail?.color_name || 'Black');
    setSelectedSize(avail?.size_code || 'M');
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const colors = Array.from(
    new Map(quickViewProduct.variants.map((v) => [v.color_name, v.hex_code || '#141413'])).entries()
  );
  const sizesForColor = quickViewProduct.variants.filter((v) => v.color_name === selectedColor);
  const chosenVariant = quickViewProduct.variants.find(
    (v) => v.color_name === selectedColor && v.size_code === selectedSize
  );
  const activeHex = colors.find(([c]) => c === selectedColor)?.[1] || '#141413';
  const mainImg = quickViewProduct.images.find((i) => i.color_name === selectedColor) || quickViewProduct.images[0];
  const showPhoto = Boolean(mainImg?.url) && (selectedColor === mainImg?.color_name || !mainImg?.color_name);

  const price = quickViewProduct.sale_price_cents ?? quickViewProduct.price_cents;
  const isWishlisted = wishlistIds.includes(quickViewProduct.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={() => setQuickViewProduct(null)}
    >
      <div
        className="relative w-full max-w-3xl bg-[#FAF9F6] border border-[#E6E2DA] grid grid-cols-1 md:grid-cols-2 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-9 h-9 flex items-center justify-center bg-white border border-[#E6E2DA] text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-[4/5] bg-[#F3F1EC]">
          {showPhoto ? (
            <img
              src={mainImg!.url}
              alt={quickViewProduct.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <TeeMockup
              artworkKey={quickViewProduct.artwork_key}
              designName={quickViewProduct.design_name}
              shirtHex={activeHex}
              productType={quickViewProduct.product_type}
              className="w-full h-full"
            />
          )}
        </div>

        <div className="p-6 md:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#6E6B65]">
                {quickViewProduct.category_name} · {quickViewProduct.design_name}
              </p>
              <h2 className="text-2xl font-semibold text-[#141413] mt-1">{quickViewProduct.name}</h2>
              <div className="flex items-baseline gap-2.5 mt-2 tabular-nums">
                <span className="text-xl font-semibold text-[#141413]">{formatPrice(price)}</span>
                {quickViewProduct.sale_price_cents && (
                  <span className="text-sm text-[#6E6B65] line-through">
                    {formatPrice(quickViewProduct.price_cents)}
                  </span>
                )}
              </div>
            </div>

            <p className="text-sm text-[#4A4843] leading-relaxed">{quickViewProduct.short_description}</p>

            {/* Color selector */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-[#141413]">Color / Finish: {selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {colors.map(([cName, hex]) => (
                  <button
                    key={cName}
                    type="button"
                    onClick={() => setSelectedColor(cName)}
                    className={`w-7 h-7 rounded-full border cursor-pointer transition-all ${
                      selectedColor === cName ? 'ring-2 ring-offset-2 ring-[#141413]' : 'border-[#CFCAC0]'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={cName}
                    aria-label={`Select color ${cName}`}
                  />
                ))}
              </div>
            </div>

            {/* Size selector */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-[#141413]">Size: {selectedSize}</span>
                {chosenVariant && (
                  <span className="text-[#6E6B65]">
                    {chosenVariant.stock_qty > 0 ? `${chosenVariant.stock_qty} in stock` : 'Out of stock'}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {sizesForColor.map((v) => {
                  const disabled = !v.available || v.stock_qty <= 0;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedSize(v.size_code)}
                      className={`h-9 text-xs font-medium border transition-colors cursor-pointer ${
                        selectedSize === v.size_code
                          ? 'bg-[#141413] text-[#FAF9F6] border-[#141413]'
                          : disabled
                          ? 'bg-[#F3F1EC] text-[#B0ACA4] border-[#E6E2DA] line-through cursor-not-allowed'
                          : 'bg-white text-[#141413] border-[#D5D0C7] hover:border-[#141413]'
                      }`}
                    >
                      {v.size_code}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!chosenVariant || !chosenVariant.available || chosenVariant.stock_qty <= 0}
                onClick={async () => {
                  if (!chosenVariant) return;
                  const ok = await addToCart(chosenVariant.id, 1, true);
                  if (ok) setQuickViewProduct(null);
                }}
                className="flex-1 h-11 bg-[#141413] hover:bg-[#2A2A28] disabled:bg-[#9CA3AF] text-[#FAF9F6] text-sm font-medium cursor-pointer"
              >
                {chosenVariant && chosenVariant.stock_qty > 0 ? 'Add to Bag' : 'Unavailable'}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(quickViewProduct.id)}
                className="w-11 h-11 border border-[#D5D0C7] bg-white hover:bg-[#F3F1EC] flex items-center justify-center cursor-pointer"
                aria-label="Toggle wishlist"
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#B91C1C] text-[#B91C1C]' : ''}`} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const slug = quickViewProduct.slug;
                setQuickViewProduct(null);
                navigate(`/product/${slug}`);
              }}
              className="w-full py-2 text-xs font-medium text-[#141413] hover:underline flex items-center justify-center gap-1.5 cursor-pointer"
            >
              View Full Product Details <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
