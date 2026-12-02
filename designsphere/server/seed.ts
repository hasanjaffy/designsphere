import { db, hashPassword, runTransaction } from './db.ts';

export function seedDatabaseIfEmpty() {
  const existingCats = db.prepare('SELECT COUNT(*) as cnt FROM categories').get() as { cnt: number };
  if (existingCats.cnt > 0) {
    ensureMultiProductCatalog();
    return;
  }

  runTransaction(() => {
    // 1. Sizes (Apparel XS-XXXL, Youth, Caps, Mugs, Throw Pillows)
    const sizes = [
      'Youth S',
      'Youth M',
      'Youth L',
      'XS',
      'S',
      'M',
      'L',
      'XL',
      'XXL',
      'XXXL',
      'One Size',
      '11oz',
      '15oz',
      '18x18"',
      '20x20"',
    ];
    const insertSize = db.prepare('INSERT INTO sizes (code, sort_order) VALUES (?, ?)');
    sizes.forEach((code, idx) => insertSize.run(code, idx + 1));

    // 2. Colors
    const colors: Array<[string, string]> = [
      ['Black', '#141413'],
      ['White', '#FFFFFF'],
      ['Cream', '#F3EFE6'],
      ['Beige', '#D8CBB8'],
      ['Grey', '#6E7073'],
      ['Navy', '#1C2538'],
      ['Sage', '#6F7D6C'],
      ['Charcoal', '#323336'],
    ];
    const insertColor = db.prepare('INSERT INTO colors (name, hex_code, sort_order) VALUES (?, ?, ?)');
    colors.forEach(([name, hex], idx) => insertColor.run(name, hex, idx + 1));

    // 3. Categories (all 20 requested categories)
    const categoryData: Array<[string, string, string, number, string]> = [
      ['Typography', 'typography', 'Bold English lettering, Swiss grid compositions, and expressive type.', 1, '/src/assets/images/tee_typography_black_1796136369879.jpg'],
      ['Minimalist', 'minimalist', 'Clean architectural lines, negative space, and quiet restraint.', 1, '/src/assets/images/hero_editorial_tees_1796136370831.jpg'],
      ['Streetwear', 'streetwear', 'Boxy heavyweight silhouettes with oversized statement back prints.', 1, '/src/assets/images/spotlight_backprint_model_1796136372218.jpg'],
      ['Vintage', 'vintage', 'Washed finishes and heritage serif graphic badges.', 1, '/src/assets/images/tee_retro_vintage_1796136371190.jpg'],
      ['Retro', 'retro', 'Mid-century geometry, analog sun emblems, and nostalgic warmth.', 1, '/src/assets/images/tee_retro_vintage_1796136371190.jpg'],
      ['Art & Illustration', 'art-illustration', 'Fine-line botanicals, ink studies, and gallery-grade printmaking.', 1, '/src/assets/images/tee_illustration_cream_1796136370828.jpg'],
      ['Nature', 'nature', 'Mountain contours, alpine flora, and organic earth studies.', 1, '/src/assets/images/tee_illustration_cream_1796136370828.jpg'],
      ['Inspirational', 'inspirational', 'Thoughtful English mottos crafted for creative momentum.', 1, ''],
      ['Dark Aesthetic', 'dark-aesthetic', 'High-contrast monochrome ink work and nocturnal symbolism.', 1, ''],
      ['Funny', 'funny', 'Dry wit, designer humor, and clever understated wordplay.', 1, ''],
      ['Aesthetic', 'aesthetic', 'Balanced tonal compositions and poetic visual frames.', 0, ''],
      ['Animals', 'animals', 'Stylized wildlife studies and minimalist fauna line art.', 0, ''],
      ['Space', 'space', 'Orbital diagrams, lunar phases, and celestial cartography.', 0, ''],
      ['Abstract', 'abstract', 'Fluid ink gestures, geometric tensions, and kinetic shapes.', 0, ''],
      ['Gaming Inspired', 'gaming-inspired', 'Original pixel geometry and tabletop lore emblems.', 0, ''],
      ['Music Inspired', 'music-inspired', 'Acoustic waveforms, vinyl sleeves, and rhythm studies.', 0, ''],
      ['Fitness', 'fitness', 'Disciplined athletic typography and endurance mottos.', 0, ''],
      ['Travel', 'travel', 'Coordinates, topographic lines, and passport studio marks.', 0, ''],
      ['Creative Quotes', 'creative-quotes', 'Original studio aphorisms set in timeless editorial type.', 0, ''],
      ['Trending', 'trending', 'Most-collected designs across our global community.', 0, ''],
    ];

    const insertCategory = db.prepare(
      'INSERT INTO categories (name, slug, description, sort_order, featured, image_url) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const catIds: Record<string, number> = {};
    categoryData.forEach(([name, slug, desc, featured, img], idx) => {
      const info = insertCategory.run(name, slug, desc, idx + 1, featured, img);
      catIds[slug] = Number(info.lastInsertRowid);
    });

    // 4. Products (16 original graphic T-shirts)
    interface SeedProduct {
      name: string;
      slug: string;
      sku: string;
      categorySlug: string;
      design_name: string;
      artwork_key: string;
      short_description: string;
      description: string;
      tags: string;
      keywords: string;
      price_cents: number;
      sale_price_cents: number | null;
      featured: number;
      best_seller: number;
      new_arrival: number;
      trending: number;
      sales_count: number;
      images: Array<{ url: string; alt: string; view_type: string; color_name: string; is_main: number }>;
      colors: string[];
      lowStockFirst?: boolean;
    }

    const products: SeedProduct[] = [
      {
        name: 'Echo State Geometric Sphere Tee',
        slug: 'echo-state-geometric-sphere-tee',
        sku: 'DS-TYP-001',
        categorySlug: 'typography',
        design_name: 'ECHO STATE // SPHERE 01',
        artwork_key: 'echo-sphere',
        short_description: 'Boxy 240 GSM heavyweight tee featuring our signature orbital sphere and bold Swiss sans typography.',
        description: 'Screen-printed by hand with breathable water-based ink on 100% organic combed cotton. Designed for an effortless boxy drape with dropped shoulders and a thick ribbed collar that holds its shape wash after wash.',
        tags: 'typography,streetwear,geometric,monochrome,bestseller',
        keywords: 'graphic t-shirt, typography tee, geometric sphere shirt, heavyweight cotton',
        price_cents: 4800,
        sale_price_cents: null,
        featured: 1,
        best_seller: 1,
        new_arrival: 0,
        trending: 1,
        sales_count: 148,
        images: [
          { url: '/src/assets/images/tee_typography_black_1796136369879.jpg', alt: 'Echo State Geometric Sphere Black Graphic T-Shirt', view_type: 'front', color_name: 'Black', is_main: 1 },
          { url: '/src/assets/images/hero_editorial_tees_1796136370831.jpg', alt: 'Echo State Tee Studio Editorial View', view_type: 'lifestyle', color_name: 'Black', is_main: 0 },
        ],
        colors: ['Black', 'White', 'Cream', 'Grey', 'Navy'],
      },
      {
        name: 'Architectural Disruption Back-Print Tee',
        slug: 'architectural-disruption-back-print-tee',
        sku: 'DS-STR-002',
        categorySlug: 'streetwear',
        design_name: 'STRUCTURE / DISRUPTION',
        artwork_key: 'arch-disruption',
        short_description: 'Oversized gallery tee with expressive ink-wash architecture and kinetic back typography.',
        description: 'Our signature Design Spotlight release. Combines hand-brushed sumi ink textures with sharp structural type across an expansive back canvas, paired with a subtle chest mark on the front.',
        tags: 'streetwear,abstract,art,back-print,spotlight',
        keywords: 'oversized graphic tee, back print streetwear t-shirt, architectural print',
        price_cents: 5400,
        sale_price_cents: 4600,
        featured: 1,
        best_seller: 1,
        new_arrival: 1,
        trending: 1,
        sales_count: 132,
        images: [
          { url: '/src/assets/images/spotlight_backprint_model_1796136372218.jpg', alt: 'Architectural Disruption Back Print Streetwear Tee', view_type: 'back', color_name: 'Cream', is_main: 1 },
          { url: '/src/assets/images/hero_editorial_tees_1796136370831.jpg', alt: 'Architectural Tee Lifestyle Fit', view_type: 'lifestyle', color_name: 'Cream', is_main: 0 },
        ],
        colors: ['Cream', 'Black', 'White', 'Beige', 'Charcoal'],
      },
      {
        name: 'Cloister Botanical Arch Illustration Tee',
        slug: 'cloister-botanical-arch-illustration-tee',
        sku: 'DS-ART-003',
        categorySlug: 'art-illustration',
        design_name: 'BOTANICAL ARCHIVE IV',
        artwork_key: 'botanical-arch',
        short_description: 'Intricate fine-line ink engraving of wild ferns framing a classical stone archway.',
        description: 'Drawn pen-on-paper at 600 DPI before transferring onto fine-mesh screens, this artwork captures delicate botanical shading over warm unbleached cotton.',
        tags: 'art,illustration,nature,botanical,aesthetic',
        keywords: 'botanical illustration t-shirt, fine line art tee, cream graphic shirt',
        price_cents: 4900,
        sale_price_cents: null,
        featured: 1,
        best_seller: 1,
        new_arrival: 1,
        trending: 1,
        sales_count: 114,
        images: [
          { url: '/src/assets/images/tee_illustration_cream_1796136370828.jpg', alt: 'Cloister Botanical Arch Cream Graphic T-Shirt', view_type: 'front', color_name: 'Cream', is_main: 1 },
        ],
        colors: ['Cream', 'White', 'Beige', 'Sage', 'Black'],
      },
      {
        name: 'Solstice Horizon Vintage Washed Tee',
        slug: 'solstice-horizon-vintage-washed-tee',
        sku: 'DS-RET-004',
        categorySlug: 'retro',
        design_name: 'SOLSTICE HORIZON 1978',
        artwork_key: 'solstice-sun',
        short_description: 'Garment-dyed charcoal tee with a crisp geometric coastal sun and wave emblem.',
        description: 'Stone-washed for a lived-in vintage handfeel from day one. Features an original geometric horizon emblem in bone-cream soft-hand ink.',
        tags: 'retro,vintage,nature,travel,summer',
        keywords: 'vintage washed graphic tee, retro sun t-shirt, charcoal cotton tee',
        price_cents: 4600,
        sale_price_cents: 3900,
        featured: 1,
        best_seller: 1,
        new_arrival: 0,
        trending: 1,
        sales_count: 121,
        images: [
          { url: '/src/assets/images/tee_retro_vintage_1796136371190.jpg', alt: 'Solstice Horizon Vintage Charcoal Graphic T-Shirt', view_type: 'front', color_name: 'Charcoal', is_main: 1 },
        ],
        colors: ['Charcoal', 'Black', 'Navy', 'Grey', 'Cream'],
      },
      {
        name: 'Urban Architect Form & Flow Tee',
        slug: 'urban-architect-form-flow-tee',
        sku: 'DS-MIN-005',
        categorySlug: 'minimalist',
        design_name: 'URBAN ARCHITECT // FORM & FLOW',
        artwork_key: 'urban-architect',
        short_description: 'Grid-based modernist architectural line work paired with crisp geometric display type.',
        description: 'Inspired by brutalist concrete grids and Bauhaus proportion studies. Printed with zero-handfeel discharge ink so the fabric remains airy and breathable.',
        tags: 'minimalist,typography,streetwear,architecture',
        keywords: 'minimalist graphic tee, architectural line art shirt, bauhaus t-shirt',
        price_cents: 4800,
        sale_price_cents: null,
        featured: 1,
        best_seller: 0,
        new_arrival: 1,
        trending: 1,
        sales_count: 89,
        images: [
          { url: '/src/assets/images/hero_editorial_tees_1796136370831.jpg', alt: 'Urban Architect Form and Flow Graphic Tee', view_type: 'lifestyle', color_name: 'Cream', is_main: 1 },
        ],
        colors: ['Cream', 'Black', 'White', 'Grey', 'Beige'],
      },
      {
        name: 'Quiet Momentum Editorial Quote Tee',
        slug: 'quiet-momentum-editorial-quote-tee',
        sku: 'DS-INS-006',
        categorySlug: 'inspirational',
        design_name: 'BUILD IN SILENCE. MOVE WITH PURPOSE.',
        artwork_key: 'quiet-momentum',
        short_description: 'Typographic statement tee celebrating deliberate creative discipline.',
        description: 'Set in stacked Swiss grotesque numerals and crisp editorial alignment. A subtle daily reminder for designers, builders, and thinkers.',
        tags: 'inspirational,creative-quotes,typography,minimalist',
        keywords: 'inspirational quote t-shirt, minimalist motivational tee',
        price_cents: 4400,
        sale_price_cents: null,
        featured: 0,
        best_seller: 1,
        new_arrival: 1,
        trending: 0,
        sales_count: 96,
        images: [],
        colors: ['Black', 'White', 'Cream', 'Navy', 'Sage'],
      },
      {
        name: 'Ctrl+Z Reality Funny Studio Tee',
        slug: 'ctrl-z-reality-funny-studio-tee',
        sku: 'DS-FUN-007',
        categorySlug: 'funny',
        design_name: 'UNDO LAST DECISION [CTRL+Z]',
        artwork_key: 'ctrl-z',
        short_description: 'Dry designer humor printed cleanly in crisp monospace and technical callout lines.',
        description: 'For late-night creators who wish real life had a version history. Minimalist layout keeps the joke sharp without loud novelty clutter.',
        tags: 'funny,typography,minimalist,creative-quotes',
        keywords: 'funny designer t-shirt, minimalist humor tee, ctrl z shirt',
        price_cents: 4200,
        sale_price_cents: 3600,
        featured: 0,
        best_seller: 0,
        new_arrival: 1,
        trending: 1,
        sales_count: 74,
        images: [],
        colors: ['White', 'Black', 'Grey', 'Cream'],
        lowStockFirst: true,
      },
      {
        name: 'Lunar Telemetry Orbital Space Tee',
        slug: 'lunar-telemetry-orbital-space-tee',
        sku: 'DS-SPC-008',
        categorySlug: 'space',
        design_name: 'APOLLON ORBIT // PHASE 04',
        artwork_key: 'lunar-orbit',
        short_description: 'Celestial trajectory diagram with lunar phase engravings and fine technical coordinates.',
        description: 'Combines astronomical ellipse geometry with crisp silver-white ink on deep obsidian and midnight navy heavy cotton.',
        tags: 'space,minimalist,dark-aesthetic,science',
        keywords: 'space graphic t-shirt, lunar phase shirt, orbital line art tee',
        price_cents: 4700,
        sale_price_cents: null,
        featured: 1,
        best_seller: 0,
        new_arrival: 1,
        trending: 1,
        sales_count: 68,
        images: [],
        colors: ['Black', 'Navy', 'Charcoal', 'White'],
      },
      {
        name: 'Nocturne Owl Monochrome Study Tee',
        slug: 'nocturne-owl-monochrome-study-tee',
        sku: 'DS-ANM-009',
        categorySlug: 'animals',
        design_name: 'NOCTURNE AVIAN STUDY',
        artwork_key: 'nocturne-owl',
        short_description: 'Single-weight geometric wildlife illustration of a perched night owl.',
        description: 'Crafted from 140 precision vector arcs that honor natural symmetry. Printed in high-opacity matte ink on organic heavyweight jersey.',
        tags: 'animals,nature,dark-aesthetic,art-illustration',
        keywords: 'animal illustration t-shirt, owl line art shirt, wildlife tee',
        price_cents: 4600,
        sale_price_cents: null,
        featured: 0,
        best_seller: 0,
        new_arrival: 0,
        trending: 0,
        sales_count: 52,
        images: [],
        colors: ['Black', 'Cream', 'Sage', 'Charcoal'],
      },
      {
        name: 'Midnight Ink Obsidian Abstract Tee',
        slug: 'midnight-ink-obsidian-abstract-tee',
        sku: 'DS-DRK-010',
        categorySlug: 'dark-aesthetic',
        design_name: 'SHADOW STUDY // NO. 09',
        artwork_key: 'shadow-study',
        short_description: 'Moody high-contrast eclipse and fractured prism artwork for dark minimalists.',
        description: 'Explores tension between light and shadow through sharp stippled gradients and bold gothic-modern lettering.',
        tags: 'dark-aesthetic,abstract,streetwear,monochrome',
        keywords: 'dark aesthetic t-shirt, gothic minimalist graphic tee',
        price_cents: 4900,
        sale_price_cents: null,
        featured: 0,
        best_seller: 1,
        new_arrival: 0,
        trending: 1,
        sales_count: 83,
        images: [],
        colors: ['Black', 'Charcoal', 'Grey'],
        lowStockFirst: true,
      },
      {
        name: 'Alpine Contour Elevation Nature Tee',
        slug: 'alpine-contour-elevation-nature-tee',
        sku: 'DS-NAT-011',
        categorySlug: 'nature',
        design_name: 'ALTITUDE 3,420M // ALPINE',
        artwork_key: 'alpine-contour',
        short_description: 'Topographic ridge contours and clean elevation typography for outdoor minimalists.',
        description: 'Drawn from clean vector elevation rings and paired with sage and bone cotton tones. Built to transition seamlessly from trail to studio.',
        tags: 'nature,travel,minimalist,vintage',
        keywords: 'mountain topographic t-shirt, nature graphic tee, sage cotton shirt',
        price_cents: 4500,
        sale_price_cents: null,
        featured: 0,
        best_seller: 0,
        new_arrival: 1,
        trending: 0,
        sales_count: 61,
        images: [],
        colors: ['Sage', 'Cream', 'Beige', 'Black'],
      },
      {
        name: 'Analog Resonance Waveform Music Tee',
        slug: 'analog-resonance-waveform-music-tee',
        sku: 'DS-MUS-012',
        categorySlug: 'music-inspired',
        design_name: 'ANALOG RESONANCE // 33 RPM',
        artwork_key: 'analog-wave',
        short_description: 'Harmonic frequency bars and vinyl concentric grooves in crisp editorial layout.',
        description: 'A tribute to tactile sound, warm analog synthesizers, and late-night listening sessions.',
        tags: 'music-inspired,retro,typography,aesthetic',
        keywords: 'music graphic t-shirt, vinyl waveform tee, audio aesthetic shirt',
        price_cents: 4500,
        sale_price_cents: 3800,
        featured: 0,
        best_seller: 0,
        new_arrival: 0,
        trending: 0,
        sales_count: 47,
        images: [],
        colors: ['Black', 'White', 'Grey', 'Navy'],
      },
      {
        name: 'Isometric Quest Grid Gaming Tee',
        slug: 'isometric-quest-grid-gaming-tee',
        sku: 'DS-GAM-013',
        categorySlug: 'gaming-inspired',
        design_name: 'LEVEL ZERO // ISOMETRIC',
        artwork_key: 'iso-quest',
        short_description: 'Clean isometric architectural dungeon grid and crisp geometric dice emblem.',
        description: 'Original tabletop and indie-game inspired design that skips loud neon tropes in favor of refined architectural line work.',
        tags: 'gaming-inspired,minimalist,abstract,retro',
        keywords: 'minimalist gaming t-shirt, isometric grid graphic tee',
        price_cents: 4400,
        sale_price_cents: null,
        featured: 0,
        best_seller: 0,
        new_arrival: 1,
        trending: 0,
        sales_count: 42,
        images: [],
        colors: ['Black', 'Charcoal', 'White', 'Navy'],
      },
      {
        name: 'Kinetic Discipline Tempo Fitness Tee',
        slug: 'kinetic-discipline-tempo-fitness-tee',
        sku: 'DS-FIT-014',
        categorySlug: 'fitness',
        design_name: 'CONSISTENCY OVER INTENSITY',
        artwork_key: 'kinetic-tempo',
        short_description: 'Athletic condensed typography and pulse cadence bars on breathable combed cotton.',
        description: 'Designed for runners, lifters, and movement practitioners who prefer sharp understated type over loud gym slogans.',
        tags: 'fitness,inspirational,typography,minimalist',
        keywords: 'minimalist fitness t-shirt, athletic typography tee',
        price_cents: 4300,
        sale_price_cents: null,
        featured: 0,
        best_seller: 0,
        new_arrival: 0,
        trending: 0,
        sales_count: 55,
        images: [],
        colors: ['Black', 'Grey', 'White', 'Navy'],
      },
      {
        name: 'Meridian Passport Stamp Travel Tee',
        slug: 'meridian-passport-stamp-travel-tee',
        sku: 'DS-TRV-015',
        categorySlug: 'travel',
        design_name: 'GLOBAL MERIDIAN // 00° LON',
        artwork_key: 'meridian-travel',
        short_description: 'Modernist cartography globe grid and clean international transit typography.',
        description: 'Celebrating borderless creativity with crisp meridian arcs and coordinates printed on soft-washed heavyweight cotton.',
        tags: 'travel,vintage,typography,aesthetic',
        keywords: 'travel graphic t-shirt, cartography globe tee',
        price_cents: 4600,
        sale_price_cents: null,
        featured: 0,
        best_seller: 0,
        new_arrival: 1,
        trending: 0,
        sales_count: 63,
        images: [],
        colors: ['Cream', 'Beige', 'Navy', 'Black'],
      },
      {
        name: 'Art That Speaks Signature Manifesto Tee',
        slug: 'art-that-speaks-signature-manifesto-tee',
        sku: 'DS-QUO-016',
        categorySlug: 'creative-quotes',
        design_name: 'ART THAT SPEAKS. STYLE THAT MOVES.',
        artwork_key: 'manifesto-type',
        short_description: 'Our foundational DesignSphere manifesto printed in bold high-contrast studio lettering.',
        description: 'Where the brand began. Heavyweight 240 GSM organic cotton canvas carrying our core ethos across the chest and a woven studio mark at the hem.',
        tags: 'creative-quotes,typography,streetwear,bestseller',
        keywords: 'DesignSphere signature t-shirt, creative quote graphic tee',
        price_cents: 5000,
        sale_price_cents: null,
        featured: 1,
        best_seller: 1,
        new_arrival: 1,
        trending: 1,
        sales_count: 139,
        images: [],
        colors: ['Black', 'Cream', 'White', 'Charcoal'],
      },
    ];

    const insertProduct = db.prepare(`
      INSERT INTO products (
        name, slug, sku, category_id, design_name, artwork_key, short_description, description,
        tags, keywords, price_cents, sale_price_cents, featured, best_seller, new_arrival, trending,
        seo_title, seo_description, sales_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertImage = db.prepare(`
      INSERT INTO product_images (product_id, url, alt_text, view_type, color_name, sort_order, is_main)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const insertVariant = db.prepare(`
      INSERT INTO product_variants (product_id, size_code, color_name, sku, stock_qty, available)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const variantIds: Array<{ productId: number; variantId: number; name: string; design: string; size: string; color: string; price: number }> = [];

    products.forEach((p, idx) => {
      const catId = catIds[p.categorySlug] || catIds['typography'];
      const res = insertProduct.run(
        p.name,
        p.slug,
        p.sku,
        catId,
        p.design_name,
        p.artwork_key,
        p.short_description,
        p.description,
        p.tags,
        p.keywords,
        p.price_cents,
        p.sale_price_cents,
        p.featured,
        p.best_seller,
        p.new_arrival,
        p.trending,
        `${p.name} | DesignSphere Graphic Tees`,
        p.short_description,
        p.sales_count
      );
      const productId = Number(res.lastInsertRowid);

      p.images.forEach((img, imgIdx) => {
        insertImage.run(productId, img.url, img.alt, img.view_type, img.color_name, imgIdx, img.is_main);
      });

      p.colors.forEach((colorName, cIdx) => {
        ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'].forEach((sizeCode, sIdx) => {
          // Make some realistic stock variation including low-stock items
          let stock = 12 + ((idx + cIdx + sIdx) % 18);
          if (p.lowStockFirst && cIdx === 0 && (sizeCode === 'M' || sizeCode === 'L')) {
            stock = 3;
          }
          if (sizeCode === 'XXXL' && cIdx > 1) {
            stock = 4;
          }
          const vSku = `${p.sku}-${colorName.slice(0, 3).toUpperCase()}-${sizeCode}`;
          const vRes = insertVariant.run(productId, sizeCode, colorName, vSku, stock, 1);
          if (cIdx === 0 && sizeCode === 'M') {
            variantIds.push({
              productId,
              variantId: Number(vRes.lastInsertRowid),
              name: p.name,
              design: p.design_name,
              size: sizeCode,
              color: colorName,
              price: p.sale_price_cents ?? p.price_cents,
            });
          }
        });
      });
    });

    // 5. Shipping Zones
    const insertZone = db.prepare(`
      INSERT INTO shipping_zones (name, countries_csv, standard_rate_cents, express_rate_cents, free_shipping_threshold_cents, est_standard_days, est_express_days, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    insertZone.run('North America', 'United States,Canada,Mexico', 800, 2200, 9500, '4–7 business days', '2–3 business days');
    insertZone.run('Europe & UK', 'United Kingdom,Germany,France,Netherlands,Italy,Spain,Sweden,Switzerland', 1200, 2800, 12000, '5–9 business days', '2–4 business days');
    insertZone.run('Asia-Pacific', 'Japan,South Korea,Singapore,Australia,New Zealand,United Arab Emirates', 1400, 3200, 13000, '6–10 business days', '3–5 business days');
    insertZone.run('Rest of World', 'All Other Countries', 1800, 3800, 15000, '8–14 business days', '4–6 business days');

    // 6. Coupons
    const insertCoupon = db.prepare(`
      INSERT INTO coupons (code, discount_type, discount_value, min_order_cents, max_uses, used_count, per_customer_limit, expires_at, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    insertCoupon.run('WELCOME15', 'percentage', 15, 4000, 1000, 24, 1, '2027-12-31');
    insertCoupon.run('STUDIO10', 'fixed', 1000, 6000, 500, 11, 2, '2027-12-31');
    insertCoupon.run('FREESHIP', 'free_shipping', 0, 5000, 500, 18, 2, '2027-12-31');

    // 7. Sample Customer & Verified Orders (for realistic analytics & reviews)
    const sampleUserRes = db.prepare(`
      INSERT INTO users (email, full_name, password_hash, role, email_verified)
      VALUES (?, ?, ?, 'customer', 1)
    `).run('maya.lin@example.com', 'Maya Lin', hashPassword('CustomerDemo!2026'));
    const sampleUserId = Number(sampleUserRes.lastInsertRowid);

    db.prepare(`
      INSERT INTO addresses (user_id, label, full_name, country, address_line1, city, state, postal_code, phone, is_default)
      VALUES (?, 'Studio', 'Maya Lin', 'United States', '412 Mercer St', 'New York', 'NY', '10013', '+1 212 555 0148', 1)
    `).run(sampleUserId);

    const insertOrder = db.prepare(`
      INSERT INTO orders (
        order_number, user_id, guest_email, full_name, country, address_line1, city, state, postal_code, phone,
        shipping_method, shipping_carrier, tracking_number, shipment_status, payment_method, payment_status, order_status,
        subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertOrderItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, variant_id, product_name, design_name, size_code, color_name, unit_price_cents, quantity, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertPayment = db.prepare(`
      INSERT INTO payments (order_id, provider, provider_ref, amount_cents, currency, status)
      VALUES (?, ?, ?, ?, 'USD', ?)
    `);

    const seedOrders = [
      { num: 'DS-2026-1041', daysAgo: 25, status: 'completed', payStatus: 'paid', shipStatus: 'delivered', itemIdx: 0, qty: 2, country: 'United States' },
      { num: 'DS-2026-1042', daysAgo: 18, status: 'completed', payStatus: 'paid', shipStatus: 'delivered', itemIdx: 1, qty: 1, country: 'United Kingdom' },
      { num: 'DS-2026-1043', daysAgo: 11, status: 'shipped', payStatus: 'paid', shipStatus: 'shipped', itemIdx: 2, qty: 2, country: 'Canada' },
      { num: 'DS-2026-1044', daysAgo: 5, status: 'completed', payStatus: 'paid', shipStatus: 'delivered', itemIdx: 3, qty: 1, country: 'Germany' },
      { num: 'DS-2026-1045', daysAgo: 2, status: 'processing', payStatus: 'paid', shipStatus: 'processing', itemIdx: 4, qty: 2, country: 'Japan' },
      { num: 'DS-2026-1046', daysAgo: 0, status: 'pending', payStatus: 'pending', shipStatus: 'pending', itemIdx: 0, qty: 1, country: 'United States' },
    ];

    seedOrders.forEach((o, i) => {
      const v = variantIds[o.itemIdx % variantIds.length];
      const subtotal = v.price * o.qty;
      const shipping = subtotal >= 9500 ? 0 : 800;
      const total = subtotal + shipping;
      const createdAt = new Date(Date.now() - o.daysAgo * 86400000).toISOString().slice(0, 19).replace('T', ' ');
      const ordRes = insertOrder.run(
        o.num,
        i === 0 ? sampleUserId : null,
        i === 0 ? 'maya.lin@example.com' : `collector${i}@example.com`,
        i === 0 ? 'Maya Lin' : ['Liam Vance', 'Sora Takahashi', 'Elena Rostova', 'Noah Sterling', 'Aria Chen'][i - 1],
        o.country,
        `${120 + i * 15} Gallery Way`,
        ['New York', 'London', 'Toronto', 'Berlin', 'Tokyo', 'San Francisco'][i],
        '',
        '10013',
        '',
        'standard',
        o.shipStatus === 'pending' ? '' : 'DHL Express Global',
        o.shipStatus === 'shipped' || o.shipStatus === 'delivered' ? `DS-TRK-${8810 + i}` : '',
        o.shipStatus,
        'bank_transfer',
        o.payStatus,
        o.status,
        subtotal,
        0,
        shipping,
        0,
        total,
        createdAt
      );
      const orderId = Number(ordRes.lastInsertRowid);
      insertOrderItem.run(orderId, v.productId, v.variantId, v.name, v.design, v.size, v.color, v.price, o.qty, '');
      insertPayment.run(orderId, 'bank_transfer', `REF-${o.num}`, total, o.payStatus);
    });

    // 8. Sample Verified Reviews
    const insertReview = db.prepare(`
      INSERT INTO reviews (product_id, user_id, author_name, rating, title, comment, verified_purchase, approved)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    insertReview.run(1, sampleUserId, 'Maya Lin', 5, 'Heavyweight cotton feels unreal', 'The 240 GSM jersey drapes cleanly without feeling stiff, and the Echo Sphere print stays razor sharp after washing.', 1);
    insertReview.run(1, null, 'Julian K.', 5, 'Cleanest graphic tee in my rotation', 'Love that the artwork speaks for itself without tacky branding everywhere.', 1);
    insertReview.run(2, null, 'Elena R.', 5, 'Gallery-worthy back print', 'Gets compliments every single time I wear it out in Berlin. Boxy fit is spot on.', 1);
    insertReview.run(3, null, 'Noah S.', 5, 'Remarkable line detail', 'The botanical engraving on the cream cotton looks like an archival lithograph.', 1);
    insertReview.run(4, null, 'Sora T.', 4, 'Great washed charcoal tone', 'Soft vintage wash right out of the package and comfortable collar.', 1);

    // 9. Store Settings & CMS
    const defaultFaqs = JSON.stringify([
      {
        id: 'faq-1',
        category: 'Products & Sizing',
        question: 'How do DesignSphere T-shirts fit?',
        answer: 'Our tees feature a modern, slightly boxy unisex silhouette with dropped shoulders. Take your true size for a relaxed architectural drape, or size down for a closer standard fit. Full garment measurements are listed inside the Size Guide on every product page.',
      },
      {
        id: 'faq-2',
        category: 'Materials & Printing',
        question: 'What fabric and printing process do you use?',
        answer: 'Every shirt is cut from 100% organic combed ring-spun cotton (240 GSM heavyweight jersey). Designs are screen-printed using eco-certified water-based inks that bond into the fibers so graphics never crack or peel.',
      },
      {
        id: 'faq-3',
        category: 'Shipping & Delivery',
        question: 'Do you ship worldwide and how long does delivery take?',
        answer: 'Yes, DesignSphere ships globally across North America, Europe, UK, Asia-Pacific, and beyond. Standard international delivery arrives in 4–10 business days depending on region; Express arrives in 2–5 business days.',
      },
      {
        id: 'faq-4',
        category: 'Returns & Refunds',
        question: 'What is your return and exchange policy?',
        answer: 'Unworn, unwashed T-shirts with original tags can be returned or exchanged within 30 days of delivery. Verified refunds are processed back to your original payment method and inventory is automatically restored.',
      },
      {
        id: 'faq-5',
        category: 'Orders & Payments',
        question: 'Which payment methods are accepted?',
        answer: 'We support USD ($) checkout via configured payment providers (Stripe Checkout, PayPal) as well as Cash on Delivery / Direct Bank Transfer where enabled for your region.',
      },
    ]);

    const settings: Array<[string, string]> = [
      ['announcement_text', 'EXPRESS YOUR STYLE | WORLDWIDE SHIPPING — USE CODE WELCOME15 FOR 15% OFF'],
      ['announcement_active', 'true'],
      ['hero_headline', 'WEAR YOUR IDEAS.'],
      ['hero_subheadline', 'Original graphic tees, caps, ceramic mugs, and throw pillows crafted for every age across the USA.'],
      ['hero_image', '/src/assets/images/hero_fresh_all_ages_usa_1796138833867.jpg'],
      ['spotlight_slug', 'architectural-disruption-back-print-tee'],
      ['brand_story_headline', 'More Than Just a T-Shirt.'],
      ['brand_story_body', 'DesignSphere was founded on a simple conviction: the clothes we wear every day are our most visible canvas. We collaborate with independent typographers, illustrators, and visual thinkers to transform original English phrases, bold letterforms, and fine-line artwork into heavyweight 240 GSM organic cotton essentials built to outlast seasonal trends.'],
      ['brand_story_image', '/src/assets/images/brand_story_studio_1796136373220.jpg'],
      ['about_headline', 'Every Design Tells a Story.'],
      ['about_body', 'DesignSphere is a global independent graphic T-shirt studio dedicated to wearable art, expressive typography, and authentic self-expression. Every piece begins as an original studio concept—sketched, typeset, and proofed in small batches before being screen-printed onto heavyweight combed organic cotton.\n\nWe reject noisy fast-fashion clichés in favor of quiet precision: balanced proportions, breathable water-based inks, and original visual ideas that resonate across borders.'],
      ['contact_email', 'studio@designsphere.store'],
      ['contact_phone', '+1 (212) 555-0194'],
      ['contact_address', '88 Crosby Street, Studio 4B, New York, NY 10012'],
      ['social_instagram', 'https://instagram.com/designsphere'],
      ['social_tiktok', 'https://tiktok.com/@designsphere'],
      ['social_pinterest', 'https://pinterest.com/designsphere'],
      ['social_x', 'https://x.com/designsphere'],
      ['shipping_policy', 'All orders dispatch within 1–2 business days from our fulfillment studio. Tracking numbers are issued as soon as your parcel is scanned by the carrier. International duties and taxes are calculated transparently at checkout or handled by local customs depending on destination.'],
      ['return_policy', 'We accept returns and size exchanges within 30 days of delivery provided garments are unworn, unwashed, and in original condition. Contact our studio team with your order number to initiate a return authorization.'],
      ['privacy_policy', 'DesignSphere collects only the information necessary to fulfill your orders, manage your wishlist and account preferences, and send studio dispatches if you subscribe. Payment card numbers are never stored on DesignSphere servers.'],
      ['terms_of_service', 'All graphic designs, typography layouts, and illustrations sold on DesignSphere are original copyrighted works owned by DesignSphere Studio. Prices are listed in USD ($).'],
      ['faqs_json', defaultFaqs],
      ['cod_enabled', 'true'],
      ['bank_transfer_enabled', 'true'],
      ['sandbox_payments_enabled', 'true'],
      ['tax_rate_percent', '0'],
    ];

    const insertSetting = db.prepare('INSERT INTO store_settings (key, value) VALUES (?, ?)');
    settings.forEach(([k, v]) => insertSetting.run(k, v));
  });

  ensureMultiProductCatalog();
}

export function ensureMultiProductCatalog() {
  runTransaction(() => {
    // 1. Refresh hero photo & subheadline if still using initial monochrome studio image
    const currentHero = db.prepare("SELECT value FROM store_settings WHERE key = 'hero_image'").get() as { value: string } | undefined;
    if (!currentHero || currentHero.value === '/src/assets/images/hero_editorial_tees_1796136370831.jpg') {
      db.prepare("INSERT OR REPLACE INTO store_settings (key, value, updated_at) VALUES ('hero_image', ?, datetime('now'))").run(
        '/src/assets/images/hero_fresh_all_ages_usa_1796138833867.jpg'
      );
      db.prepare("INSERT OR REPLACE INTO store_settings (key, value, updated_at) VALUES ('hero_subheadline', ?, datetime('now'))").run(
        'Original graphic tees, caps, ceramic mugs, and throw pillows crafted for every age across the USA.'
      );
    }

    // 2. Ensure extended sizes exist for Youth, Caps, Mugs, and Throw Pillows
    const extraSizes: Array<[string, number]> = [
      ['Youth S', 0],
      ['Youth M', 0],
      ['Youth L', 0],
      ['One Size', 10],
      ['11oz', 11],
      ['15oz', 12],
      ['18x18"', 13],
      ['20x20"', 14],
    ];
    const insSize = db.prepare('INSERT OR IGNORE INTO sizes (code, sort_order) VALUES (?, ?)');
    extraSizes.forEach(([code, order]) => insSize.run(code, order));

    // 3. Ensure new categories exist for Caps, Mugs, Pillows, Kids/Youth, Family/Seniors
    const extraCategories: Array<[string, string, string, number, number, string]> = [
      ['Caps & Hats', 'caps-hats', 'Embroidered organic twill caps & sun-ready hats for kids, adults, and seniors.', 21, 1, '/src/assets/images/product_graphic_cap_1796138833373.jpg'],
      ['Mugs & Cups', 'mugs-cups', 'Heavyweight matte ceramic mugs & cups printed with joyful studio artwork.', 22, 1, '/src/assets/images/product_graphic_mug_1796138833907.jpg'],
      ['Throw Pillows', 'throw-pillows', 'Woven organic cotton square throw pillows & cushions for vibrant American homes.', 23, 1, '/src/assets/images/product_graphic_pillow_1796138833537.jpg'],
      ['Kids & Youth', 'kids-youth', 'Playful, colorful graphic tees, caps, and room pillows made for young creators.', 24, 1, '/src/assets/images/hero_fresh_all_ages_usa_1796138833867.jpg'],
      ['Family & Seniors', 'family-seniors', 'Timeless comfort-fit tees, heritage caps, and cozy home goods loved across generations.', 25, 1, '/src/assets/images/hero_fresh_all_ages_usa_1796138833867.jpg'],
    ];
    const insCat = db.prepare(
      'INSERT OR IGNORE INTO categories (name, slug, description, sort_order, featured, image_url) VALUES (?, ?, ?, ?, ?, ?)'
    );
    extraCategories.forEach((c) => insCat.run(...c));

    // Map category slugs to IDs
    const catRows = db.prepare('SELECT id, slug FROM categories').all() as Array<{ id: number; slug: string }>;
    const catMap: Record<string, number> = {};
    for (const row of catRows) catMap[row.slug] = row.id;

    // Give existing T-shirts varied USA age_group tags if still default
    const existingAgeAssignments: Array<[string, string]> = [
      ['echo-state-geometric-sphere-tee', 'youth'],
      ['architectural-disruption-back-print-tee', 'adults'],
      ['cloister-botanical-arch-illustration-tee', 'adults'],
      ['solstice-horizon-vintage-washed-tee', 'all-ages'],
      ['quiet-momentum-editorial-quote-tee', 'adults'],
      ['ctrl-z-reality-funny-studio-tee', 'youth'],
      ['lunar-telemetry-orbital-space-tee', 'youth'],
      ['alpine-contour-elevation-nature-tee', 'seniors'],
      ['meridian-passport-stamp-travel-tee', 'seniors'],
      ['art-that-speaks-signature-manifesto-tee', 'all-ages'],
    ];
    const updAge = db.prepare('UPDATE products SET age_group = ? WHERE slug = ? AND age_group = ?');
    existingAgeAssignments.forEach(([slug, age]) => updAge.run(age, slug, 'all-ages'));

    // 4. Seed Multi-Age Tees + Caps + Mugs + Throw Pillows if missing
    interface ExtraProduct {
      name: string;
      slug: string;
      sku: string;
      categorySlug: string;
      product_type: 'tshirt' | 'cap' | 'mug' | 'pillow';
      age_group: 'all-ages' | 'kids' | 'youth' | 'adults' | 'seniors';
      design_name: string;
      artwork_key: string;
      short_description: string;
      description: string;
      tags: string;
      keywords: string;
      price_cents: number;
      sale_price_cents: number | null;
      material: string;
      print_type: string;
      featured: number;
      best_seller: number;
      new_arrival: number;
      trending: number;
      sales_count: number;
      imageUrl?: string;
      imageColor?: string;
      colors: string[];
      sizes: string[];
    }

    const extraProducts: ExtraProduct[] = [
      // All-age USA T-shirts
      {
        name: 'Summer Vibes Junior Explorer Tee',
        slug: 'summer-vibes-junior-explorer-tee',
        sku: 'DS-KID-101',
        categorySlug: 'kids-youth',
        product_type: 'tshirt',
        age_group: 'kids',
        design_name: 'SUMMER VIBES // EST. 1997',
        artwork_key: 'summer-vibes',
        short_description: 'Bright coastal sunshine graphic tee tailored in soft combed cotton for kids.',
        description: 'Pre-shrunk ultra-soft 100% organic cotton crafted for active kids across the USA. Features vibrant teal and sunshine gold screenprint inks that stay joyful after every wash.',
        tags: 'kids,youth,summer,usa,colorful',
        keywords: 'kids graphic t-shirt, summer vibes youth tee, colorful kids shirt',
        price_cents: 2900,
        sale_price_cents: null,
        material: '100% Soft Combed Organic Cotton (Kids Comfort Knit)',
        print_type: 'Non-Toxic Water-Based Screen Print',
        featured: 1,
        best_seller: 1,
        new_arrival: 1,
        trending: 1,
        sales_count: 118,
        colors: ['Cream', 'White', 'Sage', 'Navy'],
        sizes: ['Youth S', 'Youth M', 'Youth L', 'XS'],
      },
      {
        name: 'Live Bright Heritage Classic Tee',
        slug: 'live-bright-heritage-classic-tee',
        sku: 'DS-SEN-102',
        categorySlug: 'family-seniors',
        product_type: 'tshirt',
        age_group: 'seniors',
        design_name: 'LIVE BRIGHT // GOLDEN YEARS',
        artwork_key: 'live-bright',
        short_description: 'Relaxed classic-fit coral & cream graphic tee celebrating joyful, vibrant living at every age.',
        description: 'Designed with an easy-movement classic American shoulder cut, tagless neckline, and cheerful warm typography for active older adults and grandparents.',
        tags: 'seniors,family,inspirational,classic,usa',
        keywords: 'senior graphic t-shirt, live bright shirt, family lifestyle tee',
        price_cents: 4400,
        sale_price_cents: 3800,
        material: '100% Combed Ring-Spun Organic Cotton (220 GSM)',
        print_type: 'Breathable Soft-Hand Screen Print',
        featured: 1,
        best_seller: 1,
        new_arrival: 1,
        trending: 1,
        sales_count: 94,
        colors: ['Cream', 'Sage', 'Navy', 'White', 'Black'],
        sizes: ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
      },
      {
        name: 'Community & Joy Gathering Tee',
        slug: 'community-joy-gathering-tee',
        sku: 'DS-FAM-103',
        categorySlug: 'family-seniors',
        product_type: 'tshirt',
        age_group: 'all-ages',
        design_name: 'COMMUNITY & JOY // TOGETHER',
        artwork_key: 'family-always',
        short_description: 'All-ages matching USA studio tee celebrating warmth, neighborhood spirit, and togetherness.',
        description: 'Available from Youth M to XXXL so families, reunions, and friend groups across generations can wear uplifting studio art together.',
        tags: 'family,all-ages,community,usa,gift',
        keywords: 'family matching graphic t-shirt, all ages tee, community joy shirt',
        price_cents: 4200,
        sale_price_cents: null,
        material: '100% Organic Cotton Unisex Jersey',
        print_type: 'Water-Based Eco Screen Print',
        featured: 1,
        best_seller: 0,
        new_arrival: 1,
        trending: 1,
        sales_count: 87,
        colors: ['Navy', 'Sage', 'Cream', 'Black', 'White'],
        sizes: ['Youth M', 'Youth L', 'S', 'M', 'L', 'XL', 'XXL'],
      },
      {
        name: 'Campus Horizon Creative Youth Tee',
        slug: 'campus-horizon-creative-youth-tee',
        sku: 'DS-YTH-104',
        categorySlug: 'kids-youth',
        product_type: 'tshirt',
        age_group: 'youth',
        design_name: 'STAY CURIOUS // CAMPUS STUDIO',
        artwork_key: 'campus-horizon',
        short_description: 'Expressive collegiate-inspired graphic tee crafted for US teens, students, and young artists.',
        description: 'Clean arched serif lettering meets bold cobalt and coral geometry on a relaxed everyday heavyweight tee.',
        tags: 'youth,teens,typography,college,usa',
        keywords: 'teen graphic tee, youth streetwear t-shirt, stay curious shirt',
        price_cents: 3800,
        sale_price_cents: null,
        material: '100% Combed Ring-Spun Cotton (240 GSM)',
        print_type: 'Multi-Ink Screen Print',
        featured: 0,
        best_seller: 1,
        new_arrival: 1,
        trending: 1,
        sales_count: 105,
        colors: ['White', 'Cream', 'Navy', 'Black', 'Sage'],
        sizes: ['Youth L', 'XS', 'S', 'M', 'L', 'XL'],
      },

      // Graphic Caps / Hats
      {
        name: 'Rising Sun Embroidered Organic Twill Cap',
        slug: 'rising-sun-embroidered-twill-cap',
        sku: 'DS-CAP-201',
        categorySlug: 'caps-hats',
        product_type: 'cap',
        age_group: 'all-ages',
        design_name: 'RISING SUN // ORGANIC TWILL',
        artwork_key: 'rising-sun-cap',
        short_description: 'Structured 6-panel organic cotton twill cap with vibrant sunburst embroidery and brass strap.',
        description: 'Fresh two-tone cream and deep navy silhouette built for sunny American weekends. Features high-density multi-color crest work, breathable eyelets, and an adjustable solid brass slider.',
        tags: 'cap,hat,headwear,all-ages,sun,outdoor',
        keywords: 'graphic baseball cap, embroidered sun hat, organic cotton dad cap',
        price_cents: 3400,
        sale_price_cents: null,
        material: '100% Organic Brushed Cotton Twill with Brass Buckle',
        print_type: 'High-Density Multi-Thread Embroidery & Patch',
        featured: 1,
        best_seller: 1,
        new_arrival: 1,
        trending: 1,
        sales_count: 136,
        imageUrl: '/src/assets/images/product_graphic_cap_1796138833373.jpg',
        imageColor: 'Cream',
        colors: ['Cream', 'Navy', 'Sage', 'Black'],
        sizes: ['Youth M', 'One Size'],
      },
      {
        name: 'Echo State Structured Studio Cap',
        slug: 'echo-state-structured-studio-cap',
        sku: 'DS-CAP-202',
        categorySlug: 'caps-hats',
        product_type: 'cap',
        age_group: 'adults',
        design_name: 'ECHO STATE // STUDIO CAP',
        artwork_key: 'echo-sphere',
        short_description: 'Low-profile studio cap topped with our multi-ink Echo Sphere crest.',
        description: 'Curved pre-shaped visor with crisp orbital graphic mark on brushed cotton canvas. Pairs effortlessly with our Echo State tee.',
        tags: 'cap,hat,streetwear,adults,typography',
        keywords: 'graphic studio cap, streetwear baseball hat',
        price_cents: 3200,
        sale_price_cents: 2800,
        material: '100% Heavyweight Washed Cotton Twill',
        print_type: 'Woven Crest & Screen Print Crown',
        featured: 0,
        best_seller: 0,
        new_arrival: 1,
        trending: 1,
        sales_count: 72,
        colors: ['Black', 'Navy', 'Beige', 'Charcoal'],
        sizes: ['One Size'],
      },
      {
        name: 'Alpine Ridge Heritage Dad Hat',
        slug: 'alpine-ridge-heritage-dad-hat',
        sku: 'DS-CAP-203',
        categorySlug: 'caps-hats',
        product_type: 'cap',
        age_group: 'seniors',
        design_name: 'ALTITUDE 3,420M // HERITAGE',
        artwork_key: 'alpine-contour',
        short_description: 'Relaxed sun-shielding cotton dad cap with alpine elevation art—loved by walkers and travelers.',
        description: 'Soft unstructured crown with moisture-wicking cotton sweatband and easy-adjust metal clasp for comfortable all-day outdoor wear.',
        tags: 'cap,hat,seniors,nature,outdoor,travel',
        keywords: 'heritage dad hat, comfortable walking cap, alpine graphic hat',
        price_cents: 3200,
        sale_price_cents: null,
        material: '100% Breathable Washed Cotton Chino',
        print_type: 'Direct-to-Crown Graphic Embroidery',
        featured: 0,
        best_seller: 1,
        new_arrival: 0,
        trending: 0,
        sales_count: 84,
        colors: ['Sage', 'Beige', 'Navy', 'Grey'],
        sizes: ['One Size'],
      },
      {
        name: 'Junior Explorer Sunshine Youth Cap',
        slug: 'junior-explorer-sunshine-youth-cap',
        sku: 'DS-CAP-204',
        categorySlug: 'caps-hats',
        product_type: 'cap',
        age_group: 'kids',
        design_name: 'SUMMER VIBES // YOUTH CAP',
        artwork_key: 'summer-vibes',
        short_description: 'Kid-sized adjustable sun cap with bright Summer Vibes graphic artwork.',
        description: 'Built specifically for younger head proportions with soft padded sweatband, curved UV-shading brim, and colorful cheerful artwork.',
        tags: 'cap,kids,youth,summer,gift',
        keywords: 'kids graphic cap, youth baseball hat, summer kids cap',
        price_cents: 2600,
        sale_price_cents: null,
        material: '100% Soft Organic Cotton Twill',
        print_type: 'Vibrant Soft-Touch Crest Print',
        featured: 0,
        best_seller: 0,
        new_arrival: 1,
        trending: 1,
        sales_count: 64,
        colors: ['Sage', 'Cream', 'Navy', 'White'],
        sizes: ['Youth S', 'Youth M'],
      },

      // Graphic Cups / Mugs
      {
        name: 'Morning Brew Bauhaus Ceramic Mug',
        slug: 'morning-brew-bauhaus-ceramic-mug',
        sku: 'DS-MUG-301',
        categorySlug: 'mugs-cups',
        product_type: 'mug',
        age_group: 'all-ages',
        design_name: 'MORNING BREW // BAUHAUS ART',
        artwork_key: 'morning-brew-mug',
        short_description: 'Matte off-white ceramic mug wrapped in bold coral and cobalt mid-century graphic shapes.',
        description: 'Dishwasher- and microwave-safe stoneware cup crafted for morning coffee, cocoa, or afternoon tea. High-definition kiln-fired glaze keeps colors fresh for years.',
        tags: 'mug,cup,coffee,bauhaus,all-ages,gift',
        keywords: 'graphic ceramic mug, bauhaus coffee cup, designer gift mug',
        price_cents: 2400,
        sale_price_cents: null,
        material: 'Heavy-Wall Matte Glazed Stoneware Ceramic',
        print_type: 'Kiln-Fired Permanent Wrap Print',
        featured: 1,
        best_seller: 1,
        new_arrival: 1,
        trending: 1,
        sales_count: 152,
        imageUrl: '/src/assets/images/product_graphic_mug_1796138833907.jpg',
        imageColor: 'Cream',
        colors: ['Cream', 'White', 'Black', 'Navy'],
        sizes: ['11oz', '15oz'],
      },
      {
        name: 'Ctrl+Z Studio Coffee Cup',
        slug: 'ctrl-z-studio-coffee-cup',
        sku: 'DS-MUG-302',
        categorySlug: 'mugs-cups',
        product_type: 'mug',
        age_group: 'adults',
        design_name: 'UNDO LAST DECISION [CTRL+Z]',
        artwork_key: 'ctrl-z',
        short_description: 'Crisp studio desk mug with playful Ctrl+Z designer humor—a favorite US office gift.',
        description: 'Ergonomic C-handle ceramic cup built for long creative mornings. Lead-free glossy finish inside and crisp satin graphic exterior.',
        tags: 'mug,cup,funny,adults,office,gift',
        keywords: 'funny coffee mug, ctrl z cup, designer desk mug',
        price_cents: 2200,
        sale_price_cents: 1900,
        material: 'Premium Grade-A Ceramic',
        print_type: 'High-Contrast Sublimation Glaze',
        featured: 0,
        best_seller: 1,
        new_arrival: 0,
        trending: 1,
        sales_count: 112,
        colors: ['White', 'Black', 'Cream'],
        sizes: ['11oz', '15oz'],
      },
      {
        name: 'Botanical Archive Morning Tea Mug',
        slug: 'botanical-archive-morning-tea-mug',
        sku: 'DS-MUG-303',
        categorySlug: 'mugs-cups',
        product_type: 'mug',
        age_group: 'seniors',
        design_name: 'BOTANICAL ARCHIVE IV // CUP',
        artwork_key: 'botanical-arch',
        short_description: 'Generous easy-grip 11oz & 15oz ceramic tea mug featuring serene botanical arch artwork.',
        description: 'Thoughtfully proportioned large handle for comfortable holding, paired with delicate sage leaf illustration.',
        tags: 'mug,cup,tea,botanical,seniors,gift',
        keywords: 'botanical tea mug, ceramic coffee cup, floral art mug',
        price_cents: 2400,
        sale_price_cents: null,
        material: 'Lead-Free Stoneware Ceramic',
        print_type: 'Kiln-Fired Archival Illustration Print',
        featured: 0,
        best_seller: 0,
        new_arrival: 1,
        trending: 0,
        sales_count: 69,
        colors: ['Cream', 'Sage', 'White'],
        sizes: ['11oz', '15oz'],
      },

      // Graphic Throw Pillows
      {
        name: 'Botanical Living Woven Throw Pillow',
        slug: 'botanical-living-woven-throw-pillow',
        sku: 'DS-PIL-401',
        categorySlug: 'throw-pillows',
        product_type: 'pillow',
        age_group: 'all-ages',
        design_name: 'BOTANICAL LIVING // CUSHION',
        artwork_key: 'botanical-arch',
        short_description: 'Plush woven organic cotton square pillow bringing sunlit botanical color into any living room.',
        description: 'Removable hidden-zipper canvas cover woven from heavyweight organic cotton and paired with a supportive hypoallergenic plush insert. Crisp, vibrant artwork printed cleanly on both sides.',
        tags: 'pillow,cushion,home-decor,botanical,all-ages',
        keywords: 'graphic throw pillow, botanical sofa cushion, woven cotton pillow',
        price_cents: 3900,
        sale_price_cents: null,
        material: '100% Heavyweight Organic Cotton Canvas + Plush Insert',
        print_type: 'Double-Sided Eco Pigment Print',
        featured: 1,
        best_seller: 1,
        new_arrival: 1,
        trending: 1,
        sales_count: 109,
        imageUrl: '/src/assets/images/product_graphic_pillow_1796138833537.jpg',
        imageColor: 'Cream',
        colors: ['Cream', 'Sage', 'Beige', 'Charcoal'],
        sizes: ['18x18"', '20x20"'],
      },
      {
        name: 'Solstice Horizon Coastal Throw Pillow',
        slug: 'solstice-horizon-coastal-throw-pillow',
        sku: 'DS-PIL-402',
        categorySlug: 'throw-pillows',
        product_type: 'pillow',
        age_group: 'adults',
        design_name: 'SOLSTICE HORIZON // CUSHION',
        artwork_key: 'solstice-sun',
        short_description: 'Warm sunset & ocean wave graphic cushion engineered for reading nooks and sofas.',
        description: 'Machine-washable organic canvas cover with hidden brass zipper and rich vermilion-gold horizon print.',
        tags: 'pillow,cushion,retro,coastal,home-decor',
        keywords: 'retro sun throw pillow, coastal accent cushion',
        price_cents: 3800,
        sale_price_cents: 3300,
        material: '100% Woven Cotton Slub Canvas',
        print_type: 'Fade-Resistant Studio Ink Print',
        featured: 0,
        best_seller: 0,
        new_arrival: 1,
        trending: 1,
        sales_count: 66,
        colors: ['Cream', 'Navy', 'Beige', 'Charcoal'],
        sizes: ['18x18"', '20x20"'],
      },
      {
        name: 'Isometric Playroom Graphic Pillow',
        slug: 'isometric-playroom-graphic-pillow',
        sku: 'DS-PIL-403',
        categorySlug: 'throw-pillows',
        product_type: 'pillow',
        age_group: 'kids',
        design_name: 'LEVEL ZERO // PLAYROOM CUSHION',
        artwork_key: 'iso-quest',
        short_description: 'Soft colorful geometric cube throw pillow designed for kids bedrooms, dorms, and gaming dens.',
        description: 'Extra-gentle brushed cotton pillow cover with playful isometric geometry in bright cobalt, gold, and coral tones.',
        tags: 'pillow,kids,youth,gaming,bedroom',
        keywords: 'kids room throw pillow, colorful geometric cushion',
        price_cents: 3400,
        sale_price_cents: null,
        material: 'Soft Brushed Organic Cotton + Hypoallergenic Fill',
        print_type: 'Water-Based Kid-Safe Pigment Print',
        featured: 0,
        best_seller: 0,
        new_arrival: 1,
        trending: 0,
        sales_count: 58,
        colors: ['Cream', 'Navy', 'Grey', 'Black'],
        sizes: ['18x18"'],
      },
    ];

    const checkExist = db.prepare('SELECT id FROM products WHERE slug = ?');
    const insProd = db.prepare(`
      INSERT INTO products (
        name, slug, sku, category_id, product_type, age_group, design_name, artwork_key, short_description, description,
        tags, keywords, price_cents, sale_price_cents, material, print_type, featured, best_seller, new_arrival, trending,
        seo_title, seo_description, sales_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insImg = db.prepare(
      'INSERT INTO product_images (product_id, url, alt_text, view_type, color_name, sort_order, is_main) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const insVar = db.prepare(
      'INSERT INTO product_variants (product_id, size_code, color_name, sku, stock_qty, available) VALUES (?, ?, ?, ?, ?, ?)'
    );

    extraProducts.forEach((p, idx) => {
      if (checkExist.get(p.slug)) return;
      const catId = catMap[p.categorySlug] || catMap['typography'] || 1;
      const info = insProd.run(
        p.name,
        p.slug,
        p.sku,
        catId,
        p.product_type,
        p.age_group,
        p.design_name,
        p.artwork_key,
        p.short_description,
        p.description,
        p.tags,
        p.keywords,
        p.price_cents,
        p.sale_price_cents,
        p.material,
        p.print_type,
        p.featured,
        p.best_seller,
        p.new_arrival,
        p.trending,
        `${p.name} | DesignSphere`,
        p.short_description,
        p.sales_count
      );
      const pid = Number(info.lastInsertRowid);
      if (p.imageUrl) {
        insImg.run(pid, p.imageUrl, p.name, 'front', p.imageColor || p.colors[0], 0, 1);
      }
      p.colors.forEach((colorName, cIdx) => {
        p.sizes.forEach((sizeCode, sIdx) => {
          const cleanSize = sizeCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
          const vSku = `${p.sku}-${colorName.slice(0, 3).toUpperCase()}-${cleanSize}`;
          const stock = 16 + ((idx + cIdx + sIdx) % 16);
          insVar.run(pid, sizeCode, colorName, vSku, stock, 1);
        });
      });
    });
  });
}

