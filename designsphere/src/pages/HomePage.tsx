import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { formatPrice } from '../utils/format';

export function HomePage() {
  const { navigate, settings, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<'trending' | 'new' | 'bestsellers'>('trending');
  const [products, setProducts] = useState<Product[]>([]);
  const [spotlightProduct, setSpotlightProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const param =
      activeTab === 'trending'
        ? 'trending=true&sort=popular'
        : activeTab === 'new'
        ? 'newArrival=true&sort=newest'
        : 'bestSeller=true&sort=best_selling';

    fetch(`/api/products?${param}&limit=6`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setProducts(data.products || []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  useEffect(() => {
    const slug = settings.spotlight_slug || 'architectural-disruption-back-print-tee';
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.product) setSpotlightProduct(data.product);
      })
      .catch(() => {});
  }, [settings.spotlight_slug]);

  const featuredCollections = [
    { label: 'Streetwear Essentials', slug: 'streetwear', note: 'Boxy 240 GSM cuts', swatch: '#C8432B' },
    { label: 'Minimalist Graphics', slug: 'minimalist', note: 'Architectural line work', swatch: '#23538A' },
    { label: 'Vintage Vibes', slug: 'vintage', note: 'Washed heritage jersey', swatch: '#B58322' },
    { label: 'Art & Illustration', slug: 'art-illustration', note: 'Fine-line ink editions', swatch: '#3C6E4E' },
    { label: 'Bold Typography', slug: 'typography', note: 'Expressive English type', swatch: '#141413' },
    { label: 'Nature Collection', slug: 'nature', note: 'Botanical & alpine studies', swatch: '#4A6B53' },
    { label: 'Inspirational Designs', slug: 'inspirational', note: 'Studio aphorisms', swatch: '#8C4A32' },
    { label: 'Retro Collection', slug: 'retro', note: 'Mid-century geometry', swatch: '#C97B2B' },
    { label: 'Dark Aesthetic', slug: 'dark-aesthetic', note: 'Nocturnal monochrome', swatch: '#3B324A' },
    { label: 'Funny Graphic Tees', slug: 'funny', note: 'Sharp designer humor', swatch: '#2B6E7D' },
  ];

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'Subscribed to DesignSphere dispatches.', 'success');
        setNewsletterEmail('');
      } else {
        showToast(data.error || 'Please enter a valid email.', 'error');
      }
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <main>
      {/* 1. Hero Section */}
      <section className="border-b border-[#E6E2DA] bg-[#FAF9F6]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between py-2 lg:py-6">
              <div className="space-y-5">
                <p className="text-xs uppercase tracking-[0.2em] text-[#C8432B] font-semibold">
                  DesignSphere · Art That Speaks. Style That Moves.
                </p>
                <h1 className="font-display text-4xl sm:text-5xl xl:text-[58px] font-bold tracking-tight leading-[1.03] text-[#141413] text-balance">
                  {settings.hero_headline || 'WEAR YOUR IDEAS.'}
                </h1>
                <p className="text-base sm:text-lg text-[#4A4843] leading-relaxed max-w-md">
                  {settings.hero_subheadline ||
                    'Original graphic tees designed for individuality, creativity, and everyday expression.'}
                </p>
                <div className="pt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/shop')}
                    className="h-12 px-7 bg-[#C8432B] hover:bg-[#AE3721] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Explore Collection
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/shop?filter=new-arrivals')}
                    className="h-12 px-7 bg-[#141413] hover:bg-[#2A2A28] text-[#FAF9F6] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Shop New Arrivals
                  </button>
                </div>
              </div>

              <div className="pt-10 mt-10 border-t border-[#E6E2DA] grid grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-[#141413]">Tees, Caps, Mugs &amp; Pillows</p>
                  <p className="text-[#6E6B65] mt-0.5">Wearable &amp; living studio art</p>
                </div>
                <div>
                  <p className="font-semibold text-[#141413]">All Ages · Kids to Seniors</p>
                  <p className="text-[#6E6B65] mt-0.5">Sized for every US generation</p>
                </div>
                <div>
                  <p className="font-semibold text-[#141413]">US &amp; Global Pay</p>
                  <p className="text-[#6E6B65] mt-0.5">Cards, PayPal &amp; Wallets</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[520px] bg-[#EAE6DD] overflow-hidden border border-[#E6E2DA]">
              <img
                src={settings.hero_image || '/src/assets/images/hero_fresh_all_ages_usa_1796138833867.jpg'}
                alt="Smiling multi-generational Americans of all ages outdoors in sunlit greenery wearing colorful DesignSphere graphic tees and caps"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 1B. Shop by Product Line & USA Age Group */}
      <section className="border-b border-[#E6E2DA] bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#3C6E4E] font-semibold">Built for Everyday Joy</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141413] mt-1">
                Tees, Caps, Mugs &amp; Throw Pillows
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#6E6B65] uppercase tracking-wider font-semibold mr-1">By Age:</span>
              {[
                { label: 'Kids', age: 'kids' },
                { label: 'Youth & Teens', age: 'youth' },
                { label: 'Adults', age: 'adults' },
                { label: 'Seniors', age: 'seniors' },
                { label: 'All Ages', age: 'all' },
              ].map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={() => navigate(a.age === 'all' ? '/shop' : `/shop?age=${a.age}`)}
                  className="px-3 py-1.5 border border-[#D5D0C7] hover:border-[#141413] hover:bg-[#141413] hover:text-white text-[#141413] font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                title: 'Graphic T-Shirts',
                sub: 'Youth S–L & Adult XS–XXXL · 240 GSM',
                img: '/src/assets/images/hero_fresh_all_ages_usa_1796138833867.jpg',
                to: '/shop?type=tshirt',
              },
              {
                title: 'Embroidered Caps & Hats',
                sub: 'Structured twill & dad hats · Adult & Youth',
                img: '/src/assets/images/product_graphic_cap_1796138833373.jpg',
                to: '/shop?type=cap',
              },
              {
                title: 'Ceramic Mugs & Cups',
                sub: '11oz & 15oz kiln-fired studio stoneware',
                img: '/src/assets/images/product_graphic_mug_1796138833907.jpg',
                to: '/shop?type=mug',
              },
              {
                title: 'Woven Throw Pillows',
                sub: '18×18" & 20×20" organic cotton cushions',
                img: '/src/assets/images/product_graphic_pillow_1796138833537.jpg',
                to: '/shop?type=pillow',
              },
            ].map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={() => navigate(card.to)}
                className="group text-left bg-[#FAF9F6] border border-[#E6E2DA] hover:border-[#141413] overflow-hidden cursor-pointer transition-colors"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE6DD]">
                  <img
                    src={card.img}
                    alt={card.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-base text-[#141413] group-hover:text-[#C8432B] transition-colors">
                      {card.title}
                    </p>
                    <p className="text-xs text-[#6E6B65] mt-0.5">{card.sub}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#141413] shrink-0" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Featured Collections Strip */}
      <section className="border-b border-[#E6E2DA] bg-[#F3F1EC]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#C8432B] font-semibold">Curated Themes</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141413] mt-1">
                Featured Collections
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop?view=collections')}
              className="text-sm font-medium text-[#141413] hover:underline underline-offset-4 inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              Browse All Categories <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {featuredCollections.map((col, idx) => (
              <button
                key={col.slug}
                type="button"
                onClick={() => navigate(`/collections/${col.slug}`)}
                className="group text-left p-5 bg-[#FAF9F6] hover:bg-white border border-[#E6E2DA] hover:border-[#141413] transition-colors cursor-pointer flex flex-col justify-between min-h-[118px]"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-[11px] text-[#8E8A82]">{idx + 1 < 10 ? `0${idx + 1}` : idx + 1}</span>
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: col.swatch }} />
                </div>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-[#141413] group-hover:text-[#C8432B] transition-colors">
                    {col.label}
                  </p>
                  <p className="text-xs text-[#6E6B65] mt-0.5">{col.note}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Trending / New Arrivals / Best Sellers Catalog Grid */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#23538A] font-semibold">Original Releases</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141413] mt-1">
              {activeTab === 'trending'
                ? 'Trending Designs'
                : activeTab === 'new'
                ? 'New Arrivals'
                : 'Best Sellers'}
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] border border-[#E6E2DA] self-start">
            <button
              type="button"
              onClick={() => setActiveTab('trending')}
              className={`px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'trending' ? 'bg-[#141413] text-[#FAF9F6]' : 'text-[#4A4843] hover:text-[#141413]'
              }`}
            >
              Trending Designs
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'new' ? 'bg-[#141413] text-[#FAF9F6]' : 'text-[#4A4843] hover:text-[#141413]'
              }`}
            >
              New Arrivals
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bestsellers')}
              className={`px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'bestsellers' ? 'bg-[#141413] text-[#FAF9F6]' : 'text-[#4A4843] hover:text-[#141413]'
              }`}
            >
              Best Sellers
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="space-y-3 animate-pulse">
                <div className="aspect-[4/5] bg-[#EAE6DD]" />
                <div className="h-3 w-24 bg-[#EAE6DD]" />
                <div className="h-5 w-3/4 bg-[#EAE6DD]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="h-12 px-8 border border-[#141413] text-sm font-medium text-[#141413] hover:bg-[#141413] hover:text-[#FAF9F6] transition-colors cursor-pointer"
          >
            Explore All Tees, Caps, Mugs &amp; Pillows
          </button>
        </div>
      </section>

      {/* 4. Design Spotlight */}
      {spotlightProduct && (
        <section className="bg-[#1B2335] text-[#FAF9F6]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
              <div className="lg:col-span-6 aspect-[3/4] max-h-[620px] w-full bg-[#121826] overflow-hidden border border-[#2D384F]">
                <img
                  src={
                    spotlightProduct.images[0]?.url ||
                    '/src/assets/images/spotlight_backprint_model_1796136372218.jpg'
                  }
                  alt={spotlightProduct.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                <p className="text-xs uppercase tracking-[0.2em] text-[#E6B95E] font-semibold">Design Spotlight</p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                  {spotlightProduct.name}
                </h2>
                <p className="text-sm font-mono text-[#D6D2CA] tracking-wider">
                  {spotlightProduct.design_name}
                </p>
                <p className="text-base text-[#D6D2CA] leading-relaxed max-w-lg">
                  {spotlightProduct.description}
                </p>

                <div className="flex items-baseline gap-3 tabular-nums pt-2">
                  <span className="text-2xl font-semibold text-white">
                    {formatPrice(spotlightProduct.sale_price_cents ?? spotlightProduct.price_cents)}
                  </span>
                  {spotlightProduct.sale_price_cents && (
                    <span className="text-sm text-[#9CA3AF] line-through">
                      {formatPrice(spotlightProduct.price_cents)}
                    </span>
                  )}
                </div>

                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${spotlightProduct.slug}`)}
                    className="h-12 px-8 bg-[#C8432B] hover:bg-[#E05238] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    Shop This Design
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. Brand Story & Studio Newsletter */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center pb-16 border-b border-[#E6E2DA]">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs uppercase tracking-[0.2em] text-[#3C6E4E] font-semibold">The Studio Ethos</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#141413] text-balance">
              {settings.brand_story_headline || 'More Than Just a T-Shirt.'}
            </h2>
            <p className="text-base text-[#4A4843] leading-relaxed">
              {settings.brand_story_body ||
                'DesignSphere transforms original English phrases, bold letterforms, and artistic illustrations into heavyweight organic cotton essentials built to outlast seasonal trends.'}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="text-sm font-semibold text-[#C8432B] hover:underline underline-offset-4 inline-flex items-center gap-1.5 cursor-pointer"
              >
                Read Our Story <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 aspect-[16/10] bg-[#EAE6DD] border border-[#E6E2DA] overflow-hidden">
            <img
              src={settings.brand_story_image || '/src/assets/images/brand_story_studio_1796136373220.jpg'}
              alt="Inside the DesignSphere silkscreen and graphic print studio"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Dedicated Newsletter Strip */}
        <div className="pt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <h3 className="font-display text-2xl font-semibold text-[#141413]">
              Receive New Design Drops &amp; Limited Editions
            </h3>
            <p className="text-sm text-[#6E6B65] mt-1">
              Early access to numbered graphic prints, seasonal capsules, and subscriber-only offers.
            </p>
          </div>
          <form onSubmit={handleNewsletter} className="lg:col-span-6 flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="you@domain.com"
              className="flex-1 h-12 px-4 bg-white border border-[#D5D0C7] text-sm text-[#141413] placeholder:text-[#8E8A82] focus:outline-none focus:border-[#141413]"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="h-12 px-8 bg-[#141413] hover:bg-[#C8432B] text-[#FAF9F6] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              {subscribing ? 'Subscribing...' : 'Join Studio List'}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
