import React, { useState, useRef } from 'react';
import { X, Upload, ArrowUp, ArrowDown, Trash2, Star } from 'lucide-react';
import type { Product, ProductImage, ProductVariant } from '../../types';
import { useStore } from '../../context/StoreContext';

interface Props {
  product: Product | null; // null = creating new
  adminToken: string;
  onClose: () => void;
  onSaved: () => void;
}

const ARTWORK_OPTIONS = [
  { key: 'echo-sphere', label: 'Echo State Sphere' },
  { key: 'arch-disruption', label: 'Architectural Disruption' },
  { key: 'botanical-arch', label: 'Botanical Archive' },
  { key: 'solstice-sun', label: 'Solstice Horizon' },
  { key: 'urban-architect', label: 'Urban Architect' },
  { key: 'quiet-momentum', label: 'Quiet Momentum' },
  { key: 'ctrl-z', label: 'Ctrl+Z Decision' },
  { key: 'lunar-orbit', label: 'Lunar Telemetry' },
  { key: 'nocturne-owl', label: 'Nocturne Owl' },
  { key: 'shadow-study', label: 'Shadow Study' },
  { key: 'alpine-contour', label: 'Alpine Contour' },
  { key: 'analog-wave', label: 'Analog Resonance' },
  { key: 'iso-quest', label: 'Isometric Quest' },
  { key: 'kinetic-tempo', label: 'Kinetic Tempo' },
  { key: 'meridian-travel', label: 'Global Meridian' },
  { key: 'manifesto-type', label: 'DesignSphere Manifesto' },
  { key: 'summer-vibes', label: 'Summer Vibes (All Ages)' },
  { key: 'live-bright', label: 'Live Bright (Seniors / Heritage)' },
  { key: 'family-always', label: 'Community & Joy (Family)' },
  { key: 'campus-horizon', label: 'Stay Curious (Youth)' },
  { key: 'rising-sun-cap', label: 'Rising Sun (Cap Emblem)' },
  { key: 'morning-brew-mug', label: 'Morning Brew (Ceramic Mug)' },
];

export function AdminProductEditor({ product, adminToken, onClose, onSaved }: Props) {
  const { categories, colors, sizes, showToast } = useStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(product?.name || '');
  const [slug, setSlug] = useState(product?.slug || '');
  const [sku, setSku] = useState(product?.sku || `DS-PROD-${Math.floor(100 + Math.random() * 899)}`);
  const [categoryId, setCategoryId] = useState<number>(product?.category_id || categories[0]?.id || 1);
  const [productType, setProductType] = useState<Product['product_type']>(product?.product_type || 'tshirt');
  const [ageGroup, setAgeGroup] = useState<Product['age_group']>(product?.age_group || 'all-ages');
  const [designName, setDesignName] = useState(product?.design_name || '');
  const [artworkKey, setArtworkKey] = useState(product?.artwork_key || 'echo-sphere');
  const [shortDesc, setShortDesc] = useState(product?.short_description || '');
  const [description, setDescription] = useState(product?.description || '');
  const [tags, setTags] = useState(product?.tags || '');
  const [keywords, setKeywords] = useState(product?.keywords || '');
  const [priceUsd, setPriceUsd] = useState(product ? (product.price_cents / 100).toFixed(2) : '48.00');
  const [saleUsd, setSaleUsd] = useState(
    product?.sale_price_cents ? (product.sale_price_cents / 100).toFixed(2) : ''
  );
  const [material, setMaterial] = useState(
    product?.material || '100% Combed Ring-Spun Organic Cotton (240 GSM Heavyweight)'
  );
  const [printType, setPrintType] = useState(product?.print_type || 'Water-Based Eco Screen Print');
  const [status, setStatus] = useState<Product['status']>(product?.status || 'published');
  const [featured, setFeatured] = useState(Boolean(product?.featured));
  const [bestSeller, setBestSeller] = useState(Boolean(product?.best_seller));
  const [newArrival, setNewArrival] = useState(product ? Boolean(product.new_arrival) : true);
  const [trending, setTrending] = useState(Boolean(product?.trending));
  const [seoTitle, setSeoTitle] = useState(product?.seo_title || '');
  const [seoDesc, setSeoDesc] = useState(product?.seo_description || '');

  const [images, setImages] = useState<Partial<ProductImage>[]>(product?.images || []);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Build initial variant map
  const existingColors = Array.from(new Set((product?.variants || []).map((v) => v.color_name)));
  const [selectedColors, setSelectedColors] = useState<string[]>(
    existingColors.length ? existingColors : ['Black', 'White', 'Cream']
  );

  const [variantMatrix, setVariantMatrix] = useState<Record<string, { stock_qty: number; available: boolean }>>(() => {
    const map: Record<string, { stock_qty: number; available: boolean }> = {};
    (product?.variants || []).forEach((v) => {
      map[`${v.color_name}::${v.size_code}`] = { stock_qty: v.stock_qty, available: v.available };
    });
    return map;
  });

  const [saving, setSaving] = useState(false);

  const autoSlug = (val: string) =>
    val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(fileList)) {
        const dataBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ filename: file.name, dataBase64 }),
        });
        const data = await res.json();
        if (res.ok && data.url) {
          setImages((prev) => [
            ...prev,
            {
              url: data.url,
              alt_text: name || file.name,
              view_type: 'front',
              color_name: '',
              is_main: prev.length === 0,
            },
          ]);
        } else {
          showToast(data.error || `Upload failed for ${file.name}`, 'error');
        }
      }
    } finally {
      setUploading(false);
    }
  };

  const toggleColorInProduct = (colorName: string) => {
    setSelectedColors((prev) =>
      prev.includes(colorName) ? prev.filter((c) => c !== colorName) : [...prev, colorName]
    );
  };

  const getCell = (colorName: string, sizeCode: string) =>
    variantMatrix[`${colorName}::${sizeCode}`] || { stock_qty: 15, available: true };

  const setCell = (colorName: string, sizeCode: string, patch: Partial<{ stock_qty: number; available: boolean }>) => {
    const key = `${colorName}::${sizeCode}`;
    const cur = getCell(colorName, sizeCode);
    setVariantMatrix((prev) => ({ ...prev, [key]: { ...cur, ...patch } }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const variants: Partial<ProductVariant>[] = [];
      selectedColors.forEach((cName) => {
        sizes.forEach((sz) => {
          const cell = getCell(cName, sz.code);
          variants.push({
            color_name: cName,
            size_code: sz.code,
            sku: `${sku}-${cName.slice(0, 3).toUpperCase()}-${sz.code}`,
            stock_qty: cell.stock_qty,
            available: cell.available,
          });
        });
      });

      const payload = {
        name,
        slug: slug || autoSlug(name),
        sku,
        category_id: categoryId,
        product_type: productType,
        age_group: ageGroup,
        design_name: designName,
        artwork_key: artworkKey,
        short_description: shortDesc,
        description,
        tags,
        keywords,
        price_cents: Math.round(Number(priceUsd) * 100),
        sale_price_cents: saleUsd.trim() ? Math.round(Number(saleUsd) * 100) : null,
        material,
        print_type: printType,
        status,
        featured,
        best_seller: bestSeller,
        new_arrival: newArrival,
        trending,
        seo_title: seoTitle || `${name} | DesignSphere`,
        seo_description: seoDesc || shortDesc,
        images,
        variants,
      };

      const url = product ? `/api/admin/products/${product.id}` : '/api/admin/products';
      const method = product ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to save product.', 'error');
        return;
      }
      showToast(product ? 'Product updated.' : 'Product created.', 'success');
      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#FAF9F6] border border-[#E6E2DA] max-h-[92vh] flex flex-col shadow-2xl">
        <div className="px-6 py-4 bg-white border-b border-[#E6E2DA] flex items-center justify-between shrink-0">
          <h2 className="font-display text-xl font-bold text-[#141413]">
            {product ? `Edit Design: ${product.name}` : 'Add New Graphic T-Shirt'}
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 text-[#4A4843] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
          {/* Core Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!product) setSlug(autoSlug(e.target.value));
                }}
                className="w-full h-10 px-3 bg-white border border-[#D5D0C7]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">URL Slug *</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-[#D5D0C7] font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Design Title / Print Copy *</label>
              <input
                type="text"
                required
                value={designName}
                onChange={(e) => setDesignName(e.target.value)}
                placeholder="e.g. ECHO STATE // SPHERE 01"
                className="w-full h-10 px-3 bg-white border border-[#D5D0C7]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">SKU *</label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-[#D5D0C7] font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full h-10 px-3 bg-white border border-[#D5D0C7]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Product Type *</label>
              <select
                value={productType}
                onChange={(e) => setProductType(e.target.value as Product['product_type'])}
                className="w-full h-10 px-3 bg-white border border-[#D5D0C7]"
              >
                <option value="tshirt">Graphic T-Shirt</option>
                <option value="cap">Cap / Hat</option>
                <option value="mug">Ceramic Mug / Cup</option>
                <option value="pillow">Throw Pillow</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Age Group (USA) *</label>
              <select
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value as Product['age_group'])}
                className="w-full h-10 px-3 bg-white border border-[#D5D0C7]"
              >
                <option value="all-ages">All Ages</option>
                <option value="kids">Kids</option>
                <option value="youth">Youth &amp; Teens</option>
                <option value="adults">Adults</option>
                <option value="seniors">Seniors</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Interactive Mockup Artwork</label>
              <select
                value={artworkKey}
                onChange={(e) => setArtworkKey(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-[#D5D0C7]"
              >
                {ARTWORK_OPTIONS.map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Price (USD $) *</label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-[#D5D0C7] font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Sale Price (Optional USD $)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={saleUsd}
                onChange={(e) => setSaleUsd(e.target.value)}
                placeholder="Leave blank for regular price"
                className="w-full h-10 px-3 bg-white border border-[#D5D0C7] font-mono"
              />
            </div>
          </div>

          {/* Descriptions */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Short Description</label>
              <input
                type="text"
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-[#D5D0C7]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Full Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 bg-white border border-[#D5D0C7]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Material</label>
                <input
                  type="text"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  className="w-full h-10 px-3 bg-white border border-[#D5D0C7]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Print Type</label>
                <input
                  type="text"
                  value={printType}
                  onChange={(e) => setPrintType(e.target.value)}
                  className="w-full h-10 px-3 bg-white border border-[#D5D0C7]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="w-full h-10 px-3 bg-white border border-[#D5D0C7]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4843] mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full h-10 px-3 bg-white border border-[#D5D0C7]"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="out_of_stock">Out of Stock</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
          </div>

          {/* Merchandising Flags */}
          <div className="flex flex-wrap gap-6 p-4 bg-white border border-[#E6E2DA]">
            {[
              { label: 'Featured', val: featured, set: setFeatured },
              { label: 'Best Seller', val: bestSeller, set: setBestSeller },
              { label: 'New Arrival', val: newArrival, set: setNewArrival },
              { label: 'Trending', val: trending, set: setTrending },
            ].map((f) => (
              <label key={f.label} className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={f.val}
                  onChange={(e) => f.set(e.target.checked)}
                  className="w-4 h-4 accent-[#141413]"
                />
                {f.label}
              </label>
            ))}
          </div>

          {/* Drag & Drop Multi-Image Upload */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#141413]">
              Product Mockups &amp; Images (Drag &amp; Drop, Reorder, Set Main)
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
                dragActive ? 'border-[#141413] bg-white' : 'border-[#CFCAC0] bg-[#F3F1EC]'
              }`}
            >
              <Upload className="w-6 h-6 mx-auto text-[#4A4843] mb-2" />
              <p className="text-xs font-medium text-[#141413]">
                {uploading ? 'Uploading image...' : 'Drag & drop PNG/JPEG/WebP mockups here, or click to select'}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                onChange={(e) => handleFiles(e.target.files)}
                className="hidden"
              />
            </div>

            {images.length > 0 && (
              <div className="space-y-2">
                {images.map((img, idx) => (
                  <div key={`${img.url}-${idx}`} className="flex items-center gap-3 p-2.5 bg-white border border-[#E6E2DA]">
                    <img src={img.url} alt="" className="w-12 h-12 object-cover border border-[#E6E2DA]" />
                    <select
                      value={img.view_type || 'front'}
                      onChange={(e) =>
                        setImages((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, view_type: e.target.value as any } : item))
                        )
                      }
                      className="h-8 px-2 border border-[#D5D0C7] text-xs"
                    >
                      <option value="front">Front</option>
                      <option value="back">Back</option>
                      <option value="closeup">Close-up</option>
                      <option value="lifestyle">Lifestyle</option>
                    </select>
                    <select
                      value={img.color_name || ''}
                      onChange={(e) =>
                        setImages((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, color_name: e.target.value } : item))
                        )
                      }
                      className="h-8 px-2 border border-[#D5D0C7] text-xs"
                    >
                      <option value="">All Colors</option>
                      {colors.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.map((item, i) => ({ ...item, is_main: i === idx })))
                      }
                      className={`px-2 py-1 text-[11px] border cursor-pointer inline-flex items-center gap-1 ${
                        img.is_main ? 'bg-[#141413] text-white border-[#141413]' : 'border-[#D5D0C7] text-[#4A4843]'
                      }`}
                    >
                      <Star className="w-3 h-3" /> {img.is_main ? 'Main' : 'Set Main'}
                    </button>
                    <div className="ml-auto flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const next = [...images];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          setImages(next);
                        }}
                        className="p-1 border border-[#E6E2DA] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => {
                          const next = [...images];
                          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                          setImages(next);
                        }}
                        className="p-1 border border-[#E6E2DA] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* T-Shirt Variant Matrix (Colors x Sizes) */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#141413]">
              Colors &amp; Inventory by Size × Color
            </label>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleColorInProduct(c.name)}
                  className={`px-3 py-1.5 text-xs border inline-flex items-center gap-1.5 cursor-pointer ${
                    selectedColors.includes(c.name)
                      ? 'bg-[#141413] text-white border-[#141413]'
                      : 'bg-white text-[#4A4843] border-[#D5D0C7]'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full border border-white/30" style={{ backgroundColor: c.hex_code }} />
                  {c.name}
                </button>
              ))}
            </div>

            {selectedColors.length > 0 && (
              <div className="overflow-x-auto bg-white border border-[#E6E2DA]">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E2DA] bg-[#F3F1EC] text-[#6E6B65]">
                      <th className="py-2 px-3">Color</th>
                      {sizes.map((s) => (
                        <th key={s.id} className="py-2 px-2 text-center">
                          {s.code}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E2DA]">
                    {selectedColors.map((cName) => (
                      <tr key={cName}>
                        <td className="py-2 px-3 font-medium">{cName}</td>
                        {sizes.map((s) => {
                          const cell = getCell(cName, s.code);
                          return (
                            <td key={s.id} className="py-2 px-1.5 text-center">
                              <input
                                type="number"
                                min="0"
                                value={cell.stock_qty}
                                onChange={(e) =>
                                  setCell(cName, s.code, { stock_qty: Math.max(0, Number(e.target.value) || 0) })
                                }
                                className="w-14 h-7 px-1 text-center border border-[#D5D0C7] font-mono"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* SEO Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E6E2DA]">
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">SEO Title</label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="w-full h-9 px-3 bg-white border border-[#D5D0C7] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">SEO Keywords</label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                className="w-full h-9 px-3 bg-white border border-[#D5D0C7] text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#4A4843] mb-1">SEO Meta Description</label>
              <input
                type="text"
                value={seoDesc}
                onChange={(e) => setSeoDesc(e.target.value)}
                className="w-full h-9 px-3 bg-white border border-[#D5D0C7] text-xs"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E6E2DA] flex justify-end gap-3">
            <button type="button" onClick={onClose} className="h-10 px-5 border border-[#D5D0C7] bg-white text-xs cursor-pointer">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-6 bg-[#141413] text-[#FAF9F6] text-xs font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : product ? 'Save Product Changes' : 'Publish Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
