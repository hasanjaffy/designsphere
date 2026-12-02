import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';

export function ShopPage({ collectionSlug }: { collectionSlug?: string }) {
  const { currentPath, navigate, categories, colors, sizes } = useStore();
  const searchParams = new URLSearchParams(currentPath.split('?')[1] || '');

  const initialFilter = searchParams.get('filter') || '';
  const initialSearch = searchParams.get('search') || '';
  const initialType = searchParams.get('type') || 'all';
  const initialAge = searchParams.get('age') || 'all';
  const viewMode = searchParams.get('view') || '';

  const [selectedCategory, setSelectedCategory] = useState(collectionSlug || 'all');
  const [selectedProductType, setSelectedProductType] = useState(initialType);
  const [selectedAgeGroup, setSelectedAgeGroup] = useState(initialAge);
  const [selectedColor, setSelectedColor] = useState('all');
  const [selectedSize, setSelectedSize] = useState('all');
  const [priceRange, setPriceRange] = useState<'all' | 'under45' | '45to50' | 'over50'>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState(
    initialFilter === 'new-arrivals'
      ? 'newest'
      : initialFilter === 'best-sellers'
      ? 'best_selling'
      : 'featured'
  );
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [page, setPage] = useState(1);

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(collectionSlug || 'all');
    setPage(1);
  }, [collectionSlug]);

  useEffect(() => {
    const sp = new URLSearchParams(currentPath.split('?')[1] || '');
    const f = sp.get('filter');
    const q = sp.get('search') || '';
    const t = sp.get('type') || 'all';
    const a = sp.get('age') || 'all';
    setSearchInput(q);
    setSelectedProductType(t);
    setSelectedAgeGroup(a);
    if (f === 'new-arrivals') setSort('newest');
    else if (f === 'best-sellers') setSort('best_selling');
    setPage(1);
  }, [currentPath]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const qs = new URLSearchParams();
    if (selectedCategory !== 'all') qs.set('category', selectedCategory);
    if (selectedProductType !== 'all') qs.set('productType', selectedProductType);
    if (selectedAgeGroup !== 'all') qs.set('ageGroup', selectedAgeGroup);
    if (selectedColor !== 'all') qs.set('color', selectedColor);
    if (selectedSize !== 'all') qs.set('size', selectedSize);
    if (searchInput.trim()) qs.set('search', searchInput.trim());
    if (inStockOnly) qs.set('inStock', 'true');
    if (initialFilter === 'new-arrivals') qs.set('newArrival', 'true');
    if (initialFilter === 'best-sellers') qs.set('bestSeller', 'true');

    if (priceRange === 'under45') qs.set('maxPrice', '44.99');
    else if (priceRange === '45to50') {
      qs.set('minPrice', '45');
      qs.set('maxPrice', '50');
    } else if (priceRange === 'over50') qs.set('minPrice', '50.01');

    qs.set('sort', sort);
    qs.set('page', String(page));
    qs.set('limit', '9');

    fetch(`/api/products?${qs.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (page === 1) setProducts(data.products || []);
        else setProducts((prev) => [...prev, ...(data.products || [])]);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCategory, selectedProductType, selectedAgeGroup, selectedColor, selectedSize, priceRange, inStockOnly, sort, searchInput, page, initialFilter]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedProductType('all');
    setSelectedAgeGroup('all');
    setSelectedColor('all');
    setSelectedSize('all');
    setPriceRange('all');
    setInStockOnly(false);
    setSearchInput('');
    setSort('featured');
    setPage(1);
    navigate('/shop');
  };

  const FilterPanel = (
    <div className="space-y-7 text-sm">
      {/* Search within catalog */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-[#6E6B65] font-semibold mb-2.5">
          Search Designs
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-[#8E8A82] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Tees, caps, mugs, pillows..."
            className="w-full h-10 pl-9 pr-3 bg-white border border-[#D5D0C7] text-sm focus:outline-none focus:border-[#141413]"
          />
        </div>
      </div>

      {/* Product Type */}
      <div>
        <h3 className="text-xs uppercase tracking-widest text-[#6E6B65] font-semibold mb-2.5">
          Product Type
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'all', label: 'All Items' },
            { id: 'tshirt', label: 'T-Shirts' },
            { id: 'cap', label: 'Caps & Hats' },
            { id: 'mug', label: 'Mugs & Cups' },
            { id: 'pillow', label: 'Throw Pillows' },
          ].map((pt) => (
            <button
              key={pt.id}
              type="button"
              onClick={() => {
                setSelectedProductType(pt.id);
                setPage(1);
              }}
              className={`px-2.5 py-1.5 text-xs font-medium border text-left cursor-pointer ${
                selectedProductType === pt.id
                  ? 'bg-[#141413] text-white border-[#141413]'
                  : 'bg-white text-[#4A4843] border-[#D5D0C7] hover:border-[#141413]'
              }`}
            >
              {pt.label}
            </button>
          ))}
        </div>
      </div>

      {/* USA Age Group */}
      <div>
        <h3 className="text-xs uppercase tracking-widest text-[#6E6B65] font-semibold mb-2.5">
          Age Group (USA)
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Every Age' },
            { id: 'kids', label: 'Kids' },
            { id: 'youth', label: 'Youth & Teens' },
            { id: 'adults', label: 'Adults' },
            { id: 'seniors', label: 'Seniors' },
          ].map((ag) => (
            <button
              key={ag.id}
              type="button"
              onClick={() => {
                setSelectedAgeGroup(ag.id);
                setPage(1);
              }}
              className={`px-2.5 py-1 text-xs font-medium border cursor-pointer ${
                selectedAgeGroup === ag.id
                  ? 'bg-[#C8432B] text-white border-[#C8432B]'
                  : 'bg-white text-[#4A4843] border-[#D5D0C7] hover:border-[#141413]'
              }`}
            >
              {ag.label}
            </button>
          ))}
        </div>
      </div>

      {/* Categories */}
      <div>
        <h3 className="text-xs uppercase tracking-widest text-[#6E6B65] font-semibold mb-2.5">
          Categories
        </h3>
        <div className="flex flex-col gap-1 max-h-64 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setPage(1);
            }}
            className={`text-left py-1.5 px-2 text-sm flex items-center justify-between cursor-pointer ${
              selectedCategory === 'all' ? 'bg-[#141413] text-[#FAF9F6] font-medium' : 'text-[#4A4843] hover:bg-[#F3F1EC]'
            }`}
          >
            <span>All Designs</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.slug);
                setPage(1);
              }}
              className={`text-left py-1.5 px-2 text-sm flex items-center justify-between cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#141413] text-[#FAF9F6] font-medium'
                  : 'text-[#4A4843] hover:bg-[#F3F1EC]'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              <span className="text-xs font-mono opacity-70">{cat.product_count ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Color / Finish */}
      <div>
        <h3 className="text-xs uppercase tracking-widest text-[#6E6B65] font-semibold mb-2.5">
          Color / Finish
        </h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedColor('all');
              setPage(1);
            }}
            className={`px-2.5 py-1 text-xs border cursor-pointer ${
              selectedColor === 'all'
                ? 'bg-[#141413] text-white border-[#141413]'
                : 'bg-white text-[#4A4843] border-[#D5D0C7]'
            }`}
          >
            All
          </button>
          {colors.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelectedColor(selectedColor === c.name ? 'all' : c.name);
                setPage(1);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs border cursor-pointer ${
                selectedColor === c.name
                  ? 'bg-[#141413] text-white border-[#141413]'
                  : 'bg-white text-[#141413] border-[#D5D0C7]'
              }`}
            >
              <span
                className="w-3 h-3 rounded-full border border-black/15"
                style={{ backgroundColor: c.hex_code }}
              />
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Size */}
      <div>
        <h3 className="text-xs uppercase tracking-widest text-[#6E6B65] font-semibold mb-2.5">
          Size
        </h3>
        <div className="grid grid-cols-4 gap-1.5">
          {sizes.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSelectedSize(selectedSize === s.code ? 'all' : s.code);
                setPage(1);
              }}
              className={`h-8 text-xs font-medium border cursor-pointer ${
                selectedSize === s.code
                  ? 'bg-[#141413] text-white border-[#141413]'
                  : 'bg-white text-[#141413] border-[#D5D0C7] hover:border-[#141413]'
              }`}
            >
              {s.code}
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div>
        <h3 className="text-xs uppercase tracking-widest text-[#6E6B65] font-semibold mb-2.5">
          Price (USD)
        </h3>
        <div className="space-y-1.5">
          {[
            { id: 'all', label: 'All Prices' },
            { id: 'under45', label: 'Under $45' },
            { id: '45to50', label: '$45 – $50' },
            { id: 'over50', label: '$50+' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setPriceRange(opt.id as any);
                setPage(1);
              }}
              className={`w-full text-left px-2.5 py-1.5 text-xs border cursor-pointer ${
                priceRange === opt.id
                  ? 'bg-[#141413] text-white border-[#141413]'
                  : 'bg-white text-[#4A4843] border-[#E6E2DA]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <label className="flex items-center gap-2.5 text-sm text-[#141413] cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => {
            setInStockOnly(e.target.checked);
            setPage(1);
          }}
          className="w-4 h-4 accent-[#141413]"
        />
        <span>In Stock Only</span>
      </label>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full h-9 border border-[#D5D0C7] text-xs font-medium text-[#4A4843] hover:text-[#141413] hover:border-[#141413] cursor-pointer"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      {/* Page Header */}
      <div className="pb-8 border-b border-[#E6E2DA] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">DesignSphere Catalog</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141413] mt-1">
            {activeCategoryObj
              ? activeCategoryObj.name
              : selectedProductType === 'cap'
              ? 'Graphic Caps & Hats'
              : selectedProductType === 'mug'
              ? 'Graphic Ceramic Mugs & Cups'
              : selectedProductType === 'pillow'
              ? 'Artistic Throw Pillows'
              : selectedProductType === 'tshirt'
              ? 'Graphic T-Shirts'
              : selectedAgeGroup === 'kids'
              ? 'Kids Collection (USA)'
              : selectedAgeGroup === 'youth'
              ? 'Youth & Teens Collection'
              : selectedAgeGroup === 'seniors'
              ? 'Seniors & Heritage Comfort'
              : selectedAgeGroup === 'adults'
              ? 'Adults Studio Collection'
              : initialFilter === 'new-arrivals'
              ? 'New Arrivals'
              : initialFilter === 'best-sellers'
              ? 'Best Sellers'
              : viewMode === 'collections'
              ? 'All DesignSphere Collections'
              : 'Tees, Caps, Mugs & Throw Pillows'}
          </h1>
          <p className="text-sm text-[#6E6B65] mt-1.5 max-w-2xl">
            {activeCategoryObj?.description ||
              'Original studio artwork across graphic T-shirts, structured caps, ceramic coffee mugs, and woven throw pillows — thoughtfully designed for kids, youth, adults, and seniors.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-10 px-4 bg-white border border-[#D5D0C7] text-xs font-medium flex items-center gap-2 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort graphic tees"
            className="h-10 px-3 bg-white border border-[#D5D0C7] text-xs font-medium text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="popular">Sort: Popular</option>
            <option value="best_selling">Sort: Best Selling</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Collections Directory Grid when ?view=collections */}
      {viewMode === 'collections' && (
        <div className="py-8 border-b border-[#E6E2DA] grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.slug);
                navigate(`/collections/${cat.slug}`);
              }}
              className="p-4 text-left bg-[#F3F1EC] hover:bg-white border border-[#E6E2DA] hover:border-[#141413] transition-colors cursor-pointer"
            >
              <p className="text-sm font-semibold text-[#141413]">{cat.name}</p>
              <p className="text-xs text-[#6E6B65] mt-1 font-mono">{cat.product_count ?? 0} designs</p>
            </button>
          ))}
        </div>
      )}

      {/* Main Content Layout */}
      <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        <aside className="hidden lg:block lg:col-span-3">{FilterPanel}</aside>

        <div className="lg:col-span-9">
          <div className="flex items-center justify-between text-xs text-[#6E6B65] mb-6">
            <span className="font-mono tabular-nums">
              Showing {products.length} of {total} designs
            </span>
          </div>

          {loading && page === 1 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="space-y-3 animate-pulse">
                  <div className="aspect-[4/5] bg-[#EAE6DD]" />
                  <div className="h-4 w-2/3 bg-[#EAE6DD]" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-20 text-center border border-[#E6E2DA] bg-[#F3F1EC]">
              <p className="text-lg font-semibold text-[#141413]">No graphic tees match those filters</p>
              <p className="text-sm text-[#6E6B65] mt-1">
                Try clearing your size, color, or search term to see more designs.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 px-6 py-2.5 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Load More & Pagination Controls */}
              {page < totalPages && (
                <div className="mt-12 flex flex-col items-center gap-3">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setPage((p) => p + 1)}
                    className="h-11 px-8 bg-[#141413] hover:bg-[#2A2A28] text-[#FAF9F6] text-xs font-medium tracking-wide cursor-pointer"
                  >
                    {loading ? 'Loading...' : `Load More Designs (${total - products.length} remaining)`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative z-10 w-80 max-w-[90vw] bg-[#FAF9F6] h-full overflow-y-auto p-6 border-r border-[#E6E2DA]">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E6E2DA]">
              <h2 className="font-display text-lg font-semibold text-[#141413]">Filter Designs</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 text-[#141413] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </main>
  );
}
