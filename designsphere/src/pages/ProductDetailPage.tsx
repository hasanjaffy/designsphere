import React, { useEffect, useState } from 'react';
import { Heart, Ruler, Star, Check, ShieldCheck, Truck, RotateCcw, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product, Review } from '../types';
import { formatPrice } from '../utils/format';
import { TeeMockup } from '../components/TeeMockup';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    navigate,
    addToCart,
    toggleWishlist,
    wishlistIds,
    recordRecentlyViewed,
    recentlyViewed,
    customerUser,
    customerToken,
    showToast,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Review form state
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    if (customerUser && !revName) setRevName(customerUser.full_name);
  }, [customerUser, revName]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setActiveGalleryIdx(0);
    setQuantity(1);

    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((r) => {
        if (!r.ok) throw new Error('Not found');
        return r.json();
      })
      .then((data) => {
        if (cancelled) return;
        const prod: Product = data.product;
        setProduct(prod);
        setReviews(data.reviews || []);
        setRelated(data.related || []);
        recordRecentlyViewed(prod);

        const firstAvail = prod.variants.find((v) => v.available && v.stock_qty > 0) || prod.variants[0];
        setSelectedColor(firstAvail?.color_name || 'Black');
        setSelectedSize(firstAvail?.size_code || 'M');
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, recordRecentlyViewed]);

  if (loading) {
    return (
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/5] bg-[#EAE6DD]" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-32 bg-[#EAE6DD]" />
            <div className="h-9 w-3/4 bg-[#EAE6DD]" />
            <div className="h-6 w-24 bg-[#EAE6DD]" />
            <div className="h-32 w-full bg-[#EAE6DD]" />
          </div>
        </div>
      </main>
    );
  }

  if (notFound || !product) {
    return (
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#141413]">Design Not Found</h1>
        <p className="text-sm text-[#6E6B65] mt-2">This graphic T-shirt design is unavailable or has moved.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-7 py-3 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer"
        >
          Return to Catalog
        </button>
      </main>
    );
  }

  const colors = Array.from(
    new Map(product.variants.map((v) => [v.color_name, v.hex_code || '#141413'])).entries()
  );
  const activeHex = colors.find(([c]) => c === selectedColor)?.[1] || '#141413';
  const variantsForColor = product.variants.filter((v) => v.color_name === selectedColor);
  const selectedVariant = product.variants.find(
    (v) => v.color_name === selectedColor && v.size_code === selectedSize
  );

  // Build hybrid gallery: real photos matching color/all + interactive Front, (Back for tees), Close-up views
  type GalleryItem =
    | { kind: 'photo'; url: string; label: string; alt: string }
    | { kind: 'mockup'; view: 'front' | 'back' | 'closeup'; label: string };

  const galleryItems: GalleryItem[] = [];
  product.images.forEach((img) => {
    if (!img.color_name || img.color_name === selectedColor) {
      galleryItems.push({ kind: 'photo', url: img.url, label: img.view_type.toUpperCase(), alt: img.alt_text || product.name });
    }
  });
  galleryItems.push({ kind: 'mockup', view: 'front', label: `FRONT (${selectedColor.toUpperCase()})` });
  if (product.product_type === 'tshirt') {
    galleryItems.push({ kind: 'mockup', view: 'back', label: 'BACK VIEW' });
  }
  galleryItems.push({ kind: 'mockup', view: 'closeup', label: 'ARTWORK CLOSE-UP' });

  const colorLabel =
    product.product_type === 'cap'
      ? 'Cap Color'
      : product.product_type === 'mug'
      ? 'Mug Glaze'
      : product.product_type === 'pillow'
      ? 'Pillow Fabric'
      : 'Shirt Color';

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

  const activeSlide = galleryItems[activeGalleryIdx] || galleryItems[0];
  const price = product.sale_price_cents ?? product.price_cents;
  const hasDiscount = product.sale_price_cents !== null && product.sale_price_cents < product.price_cents;
  const isWishlisted = wishlistIds.includes(product.id);
  const inStock = Boolean(selectedVariant && selectedVariant.available && selectedVariant.stock_qty > 0);

  const handleBuyNow = async () => {
    if (!selectedVariant || !inStock) return;
    const ok = await addToCart(selectedVariant.id, quantity, false);
    if (ok) navigate('/checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRev(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          author_name: revName,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not submit review.', 'error');
        return;
      }
      if (data.pendingModeration) {
        showToast('Review submitted and pending studio moderation.', 'info');
      } else {
        setReviews((prev) => [data.review, ...prev]);
        showToast('Verified review published.', 'success');
      }
      setRevTitle('');
      setRevComment('');
    } finally {
      setSubmittingRev(false);
    }
  };

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    sku: product.sku,
    brand: { '@type': 'Brand', name: 'DesignSphere' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      price: (price / 100).toFixed(2),
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-14">
      <script type="application/ld+json">{JSON.stringify(productSchema)}</script>

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[#6E6B65] mb-6" aria-label="Breadcrumb">
        <button type="button" onClick={() => navigate('/')} className="hover:text-[#141413] cursor-pointer">
          Home
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => navigate(`/collections/${product.category_slug || ''}`)}
          className="hover:text-[#141413] cursor-pointer"
        >
          {product.category_name}
        </button>
        <span>/</span>
        <span className="text-[#141413] font-medium truncate">{product.name}</span>
      </nav>

      {/* Contiguous Purchase Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Sticky Mockup & Photo Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/5] w-full bg-[#F3F1EC] border border-[#E6E2DA] overflow-hidden relative">
            {activeSlide.kind === 'photo' ? (
              <img
                src={activeSlide.url}
                alt={activeSlide.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <TeeMockup
                artworkKey={product.artwork_key}
                designName={product.design_name}
                shirtHex={activeHex}
                productType={product.product_type}
                view={activeSlide.view}
                className="w-full h-full"
              />
            )}
            <span className="absolute bottom-3 left-3 bg-[#FAF9F6]/90 px-2.5 py-1 text-[10px] font-mono tracking-widest text-[#141413]">
              {activeSlide.label}
            </span>
          </div>

          {/* Thumbnails */}
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
            {galleryItems.map((item, idx) => (
              <button
                key={`${item.label}-${idx}`}
                type="button"
                onClick={() => setActiveGalleryIdx(idx)}
                className={`aspect-square border overflow-hidden cursor-pointer bg-[#F3F1EC] ${
                  activeGalleryIdx === idx ? 'border-[#141413] ring-1 ring-[#141413]' : 'border-[#E6E2DA]'
                }`}
              >
                {item.kind === 'photo' ? (
                  <img
                    src={item.url}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <TeeMockup
                    artworkKey={product.artwork_key}
                    designName={product.design_name}
                    shirtHex={activeHex}
                    productType={product.product_type}
                    view={item.view}
                    className="w-full h-full"
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6">
          <div className="pb-5 border-b border-[#E6E2DA]">
            <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">
              {product.category_name} · {ageLabel} · {product.design_name}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141413] mt-1.5 text-balance">
              {product.name}
            </h1>

            <div className="mt-3 flex items-center justify-between gap-4">
              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-semibold text-[#141413]">{formatPrice(price)}</span>
                {hasDiscount && (
                  <span className="text-base text-[#8E8A82] line-through">
                    {formatPrice(product.price_cents)}
                  </span>
                )}
              </div>

              {reviews.length > 0 && (
                <a href="#reviews" className="flex items-center gap-1.5 text-xs text-[#4A4843] hover:text-[#141413]">
                  <Star className="w-3.5 h-3.5 fill-[#141413] text-[#141413]" />
                  <span className="font-medium tabular-nums">{product.avg_rating || 5.0}</span>
                  <span>({reviews.length} reviews)</span>
                </a>
              )}
            </div>
          </div>

          <p className="text-sm text-[#4A4843] leading-relaxed">{product.description}</p>

          {/* Interactive Color Selector */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2.5">
              <span className="font-semibold uppercase tracking-wider text-[#141413]">
                {colorLabel}: <span className="font-normal text-[#4A4843]">{selectedColor}</span>
              </span>
              <span className="text-[#6E6B65]">Interactive Preview</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {colors.map(([cName, hex]) => (
                <button
                  key={cName}
                  type="button"
                  onClick={() => {
                    setSelectedColor(cName);
                    setActiveGalleryIdx(0);
                  }}
                  aria-label={`Select color ${cName}`}
                  title={cName}
                  className={`w-9 h-9 rounded-full border cursor-pointer transition-all ${
                    selectedColor === cName ? 'ring-2 ring-offset-2 ring-[#141413]' : 'border-[#CFCAC0] hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Size Selector */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2.5">
              <span className="font-semibold uppercase tracking-wider text-[#141413]">
                Select Size: <span className="font-normal text-[#4A4843]">{selectedSize}</span>
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="flex items-center gap-1 text-[#141413] hover:underline cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5" />
                Size Guide
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {variantsForColor.map((v) => {
                const disabled = !v.available || v.stock_qty <= 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedSize(v.size_code)}
                    className={`h-10 text-xs font-medium border transition-colors cursor-pointer ${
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

          {/* Stock & Quantity */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <div className="flex items-center border border-[#D5D0C7] bg-white h-11">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-full text-sm hover:bg-[#F3F1EC] cursor-pointer"
              >
                −
              </button>
              <span className="w-10 text-center text-sm font-mono tabular-nums">{quantity}</span>
              <button
                type="button"
                disabled={!selectedVariant || quantity >= selectedVariant.stock_qty}
                onClick={() => setQuantity((q) => q + 1)}
                className="w-10 h-full text-sm hover:bg-[#F3F1EC] disabled:opacity-40 cursor-pointer"
              >
                +
              </button>
            </div>

            <div className="text-xs font-medium">
              {inStock ? (
                selectedVariant!.stock_qty <= 5 ? (
                  <span className="text-[#C2410C]">Low Stock — Only {selectedVariant!.stock_qty} left</span>
                ) : (
                  <span className="text-[#166534] inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> In Stock ({selectedVariant!.stock_qty} available)
                  </span>
                )
              ) : (
                <span className="text-[#B91C1C]">Out of Stock for this variant</span>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="space-y-2.5">
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={!inStock}
                onClick={() => selectedVariant && addToCart(selectedVariant.id, quantity, true)}
                className="flex-1 h-12 bg-[#141413] hover:bg-[#2A2A28] disabled:bg-[#9CA3AF] text-[#FAF9F6] text-sm font-semibold tracking-wide transition-colors cursor-pointer"
              >
                {inStock ? `Add to Bag — ${formatPrice(price * quantity)}` : 'Variant Unavailable'}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className="w-12 h-12 border border-[#D5D0C7] bg-white hover:bg-[#F3F1EC] flex items-center justify-center cursor-pointer"
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#B91C1C] text-[#B91C1C]' : ''}`} />
              </button>
            </div>
            <button
              type="button"
              disabled={!inStock}
              onClick={handleBuyNow}
              className="w-full h-11 border border-[#141413] bg-white hover:bg-[#F3F1EC] disabled:opacity-40 text-[#141413] text-sm font-medium transition-colors cursor-pointer"
            >
              Buy Now
            </button>
          </div>

          {/* Specs & Shipping Details */}
          <div className="pt-4 border-t border-[#E6E2DA] space-y-3 text-xs text-[#4A4843]">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#141413] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-[#141413]">Fabric &amp; Print:</span> {product.material} ·{' '}
                {product.print_type}
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#141413] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-[#141413]">Worldwide Shipping:</span> Dispatches in 1–2 business days. Free standard shipping on qualifying regional totals.
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <RotateCcw className="w-4 h-4 text-[#141413] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-[#141413]">30-Day Returns:</span> Unworn or unused items eligible for hassle-free return or exchange.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <section id="reviews" className="mt-20 pt-14 border-t border-[#E6E2DA]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-5">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">Community Feedback</p>
              <h2 className="font-display text-2xl font-semibold text-[#141413] mt-1">
                Customer Reviews ({reviews.length})
              </h2>
            </div>

            <form onSubmit={handleReviewSubmit} className="p-6 bg-[#F3F1EC] border border-[#E6E2DA] space-y-4">
              <h3 className="text-sm font-semibold text-[#141413]">Write a Review</h3>
              <div>
                <label className="block text-xs text-[#4A4843] mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  className="w-full h-10 px-3 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4A4843] mb-1">Rating</label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRevRating(r)}
                      className="p-1 cursor-pointer"
                      aria-label={`Rate ${r} stars`}
                    >
                      <Star className={`w-5 h-5 ${r <= revRating ? 'fill-[#141413] text-[#141413]' : 'text-[#B0ACA4]'}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#4A4843] mb-1">Headline</label>
                <input
                  type="text"
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Summary of fit and print quality"
                  className="w-full h-10 px-3 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4A4843] mb-1">Review</label>
                <textarea
                  required
                  rows={3}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="How does the 240 GSM jersey feel and fit?"
                  className="w-full p-3 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
              <button
                type="submit"
                disabled={submittingRev}
                className="h-10 px-6 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer"
              >
                {submittingRev ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-[#6E6B65] py-6">No reviews yet. Be the first to review this design.</p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="p-5 bg-white border border-[#E6E2DA] space-y-2">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#141413]">{rev.author_name}</span>
                      {rev.verified_purchase && (
                        <span className="text-[11px] font-medium text-[#166534]">· Verified Purchase</span>
                      )}
                    </div>
                    <span className="text-xs font-mono text-[#8E8A82]">{rev.created_at.slice(0, 10)}</span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${s <= rev.rating ? 'fill-[#141413] text-[#141413]' : 'text-[#D5D0C7]'}`}
                      />
                    ))}
                  </div>
                  {rev.title && <p className="text-sm font-medium text-[#141413]">{rev.title}</p>}
                  <p className="text-sm text-[#4A4843] leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Designs */}
      {related.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#E6E2DA]">
          <h2 className="font-display text-2xl font-semibold text-[#141413] mb-8">Related Designs</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.filter((p) => p.id !== product.id).length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E6E2DA]">
          <h2 className="font-display text-xl font-semibold text-[#141413] mb-6">Recently Viewed</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {recentlyViewed
              .filter((p) => p.id !== product.id)
              .map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
          </div>
        </section>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-[#FAF9F6] border border-[#E6E2DA] p-6 sm:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E6E2DA] pb-3">
              <h2 className="font-display text-xl font-semibold text-[#141413]">
                {product.product_type === 'cap'
                  ? 'Cap Sizing & Fit Guide'
                  : product.product_type === 'mug'
                  ? 'Ceramic Mug Dimensions'
                  : product.product_type === 'pillow'
                  ? 'Throw Pillow Dimensions'
                  : 'USA Apparel Size Guide (Inches)'}
              </h2>
              <button type="button" onClick={() => setSizeGuideOpen(false)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {product.product_type === 'cap' ? (
              <div className="text-xs text-[#4A4843] space-y-2 leading-relaxed">
                <p><strong className="text-[#141413]">One Size (Adult &amp; Teen):</strong> Fits head circumference 21.5&quot; – 23.8&quot; with antique brass buckle strap.</p>
                <p><strong className="text-[#141413]">Youth Fit:</strong> Fits head circumference 19.5&quot; – 21.3&quot; (ages 5–12) with soft cotton sweatband.</p>
              </div>
            ) : product.product_type === 'mug' ? (
              <div className="text-xs text-[#4A4843] space-y-2 leading-relaxed">
                <p><strong className="text-[#141413]">11oz Classic:</strong> 3.75&quot; H × 3.25&quot; Diameter · Dishwasher &amp; microwave safe.</p>
                <p><strong className="text-[#141413]">15oz Studio:</strong> 4.5&quot; H × 3.4&quot; Diameter · Extra generous morning pour.</p>
              </div>
            ) : product.product_type === 'pillow' ? (
              <div className="text-xs text-[#4A4843] space-y-2 leading-relaxed">
                <p><strong className="text-[#141413]">18×18&quot; Square:</strong> Standard accent cushion with hidden zipper &amp; removable insert.</p>
                <p><strong className="text-[#141413]">20×20&quot; Lounge:</strong> Generous sofa &amp; bedroom statement cushion.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E6E2DA] text-[#6E6B65]">
                        <th className="py-2 pr-4">Size</th>
                        <th className="py-2 pr-4">Chest Width</th>
                        <th className="py-2 pr-4">Body Length</th>
                        <th className="py-2">Sleeve</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono tabular-nums divide-y divide-[#E6E2DA]">
                      {[
                        ['Youth S', '15.5"', '20.5"', '6.0"'],
                        ['Youth M', '17.0"', '22.0"', '6.5"'],
                        ['Youth L', '18.5"', '23.5"', '7.0"'],
                        ['XS', '20.5"', '26.5"', '8.0"'],
                        ['S', '21.5"', '27.5"', '8.5"'],
                        ['M', '22.5"', '28.5"', '9.0"'],
                        ['L', '23.8"', '29.5"', '9.5"'],
                        ['XL', '25.0"', '30.5"', '10.0"'],
                        ['XXL', '26.2"', '31.5"', '10.5"'],
                        ['XXXL', '27.5"', '32.2"', '11.0"'],
                      ].map(([s, c, l, sl]) => (
                        <tr key={s}>
                          <td className="py-2 pr-4 font-semibold">{s}</td>
                          <td className="py-2 pr-4">{c}</td>
                          <td className="py-2 pr-4">{l}</td>
                          <td className="py-2">{sl}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-[#6E6B65]">
                  Pre-shrunk 240 GSM organic combed cotton. Sized comfortably for kids, teens, adults, and seniors across the USA.
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
