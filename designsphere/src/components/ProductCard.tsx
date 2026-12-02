import React, { useState } from 'react';
import { Heart, Eye, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';
import { TeeMockup } from './TeeMockup';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, wishlistIds, toggleWishlist, setQuickViewProduct, addToCart } = useStore();
  const [imgError, setImgError] = useState(false);

  const uniqueColors = Array.from(
    new Map(product.variants.map((v) => [v.color_name, v.hex_code || '#141413'])).entries()
  );
  const [activeColor, setActiveColor] = useState<string>(uniqueColors[0]?.[0] || 'Black');
  const activeHex = uniqueColors.find(([c]) => c === activeColor)?.[1] || '#141413';

  const mainImage =
    product.images.find((i) => i.color_name === activeColor) ||
    product.images.find((i) => i.is_main) ||
    product.images[0];

  const usePhoto = Boolean(mainImage?.url) && !imgError && (activeColor === mainImage?.color_name || !mainImage?.color_name);
  const isWishlisted = wishlistIds.includes(product.id);

  const effectivePrice = product.sale_price_cents ?? product.price_cents;
  const hasDiscount = product.sale_price_cents !== null && product.sale_price_cents < product.price_cents;
  const discountPct = hasDiscount
    ? Math.round(((product.price_cents - product.sale_price_cents!) / product.price_cents) * 100)
    : 0;

  const firstAvailableVariant =
    product.variants.find((v) => v.color_name === activeColor && v.available && v.stock_qty > 0) ||
    product.variants.find((v) => v.available && v.stock_qty > 0);

  const singleTag = hasDiscount
    ? `Save ${discountPct}%`
    : product.new_arrival
    ? 'New Arrival'
    : product.best_seller
    ? 'Best Seller'
    : '';

  const typeLabel =
    product.product_type === 'cap'
      ? 'Cap'
      : product.product_type === 'mug'
      ? 'Mug'
      : product.product_type === 'pillow'
      ? 'Throw Pillow'
      : 'Graphic Tee';

  const ageLabel =
    product.age_group === 'kids'
      ? 'Kids'
      : product.age_group === 'youth'
      ? 'Youth'
      : product.age_group === 'seniors'
      ? 'Seniors'
      : product.age_group === 'adults'
      ? 'Adults'
      : 'All Ages';

  return (
    <article className="group flex flex-col">
      {/* Image / Interactive Mockup Container */}
      <div className="relative aspect-[4/5] w-full bg-[#F3F1EC] overflow-hidden border border-[#E6E2DA]/80 transition-transform duration-200 ease-out group-hover:-translate-y-0.5">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#141413]"
          aria-label={`View ${product.name}`}
        >
          {usePhoto ? (
            <img
              src={mainImage!.url}
              alt={mainImage!.alt_text || `${product.name} ${typeLabel.toLowerCase()}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <TeeMockup
              artworkKey={product.artwork_key}
              designName={product.design_name}
              shirtHex={activeHex}
              productType={product.product_type}
              className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          )}
        </button>

        {/* Quiet Single Editorial Text Tag (no pill spam) */}
        {singleTag && (
          <span
            className={`pointer-events-none absolute top-3 left-3 text-[11px] font-medium tracking-wider uppercase px-2 py-0.5 ${
              hasDiscount ? 'bg-[#B91C1C] text-white' : 'bg-[#FAF9F6]/90 text-[#141413]'
            }`}
          >
            {singleTag}
          </span>
        )}

        {/* Top-Right Wishlist Action */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center bg-[#FAF9F6]/90 hover:bg-white text-[#141413] border border-[#E6E2DA] transition-colors cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#B91C1C] text-[#B91C1C]' : ''}`} />
        </button>

        {/* Bottom Hover Action Strip */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="flex-1 h-10 bg-white/95 hover:bg-white text-[#141413] text-xs font-medium tracking-wide border border-[#E6E2DA] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            Quick View
          </button>
          <button
            type="button"
            disabled={!firstAvailableVariant}
            onClick={() => firstAvailableVariant && addToCart(firstAvailableVariant.id, 1, true)}
            className="flex-1 h-10 bg-[#141413] hover:bg-[#2A2A28] disabled:bg-[#9CA3AF] text-[#FAF9F6] text-xs font-medium tracking-wide flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {firstAvailableVariant ? 'Add to Bag' : 'Sold Out'}
          </button>
        </div>
      </div>

      {/* Product Metadata */}
      <div className="pt-3.5 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-widest text-[#6E6B65] truncate">
            {typeLabel} · {ageLabel}
          </span>
          {uniqueColors.length > 0 && (
            <div className="flex items-center gap-1.5" aria-label="Available colors">
              {uniqueColors.slice(0, 5).map(([colorName, hex]) => (
                <button
                  key={colorName}
                  type="button"
                  onClick={() => setActiveColor(colorName)}
                  title={colorName}
                  aria-label={`Preview ${colorName}`}
                  className={`w-3.5 h-3.5 rounded-full border cursor-pointer transition-transform ${
                    activeColor === colorName ? 'ring-1 ring-offset-1 ring-[#141413] scale-110' : 'border-[#D1CDC4]'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="text-left text-base font-semibold text-[#141413] hover:underline underline-offset-4 leading-snug cursor-pointer"
        >
          {product.name}
        </button>

        <div className="flex items-baseline gap-2.5 pt-0.5 tabular-nums">
          <span className="text-[15px] font-medium text-[#141413]">{formatPrice(effectivePrice)}</span>
          {hasDiscount && (
            <span className="text-xs text-[#6E6B65] line-through">{formatPrice(product.price_cents)}</span>
          )}
        </div>
      </div>
    </article>
  );
}
