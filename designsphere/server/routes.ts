import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, hashPassword, verifyPassword, hashToken, runTransaction, UPLOADS_DIR } from './db.ts';

interface AuthSession {
  role: 'customer' | 'admin';
  userId?: number;
  adminUsername?: string;
  email?: string;
  fullName?: string;
}

interface AuthedRequest extends Request {
  session?: AuthSession;
}

// Simple in-memory rate limiter for auth & contact spam protection
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function resolveSession(req: Request): AuthSession | null {
  const token = getBearerToken(req);
  if (!token) return null;
  const tokenHash = hashToken(token);
  const now = Date.now();
  const row = db.prepare(`
    SELECT s.role, s.user_id, s.admin_username, u.email, u.full_name
    FROM sessions s
    LEFT JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?
  `).get(tokenHash, now) as any;
  if (!row) return null;
  return {
    role: row.role,
    userId: row.user_id ?? undefined,
    adminUsername: row.admin_username ?? undefined,
    email: row.email ?? undefined,
    fullName: row.full_name ?? undefined,
  };
}

function createSession(payload: { role: 'customer' | 'admin'; userId?: number; adminUsername?: string }): string {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
  db.prepare(`
    INSERT INTO sessions (token_hash, user_id, admin_username, role, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(tokenHash, payload.userId ?? null, payload.adminUsername ?? null, payload.role, expiresAt);
  return token;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const session = resolveSession(req);
  if (!session || !session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  req.session = session;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const session = resolveSession(req);
  if (!session || session.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  req.session = session;
  next();
}

function getSettingsMap(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM store_settings').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

function hydrateProducts(productRows: any[]) {
  if (!productRows.length) return [];
  const ids = productRows.map((p) => p.id);
  const placeholders = ids.map(() => '?').join(',');

  const images = db.prepare(`SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY is_main DESC, sort_order ASC, id ASC`).all(...ids) as any[];
  const variants = db.prepare(`
    SELECT pv.*, c.hex_code
    FROM product_variants pv
    LEFT JOIN colors c ON LOWER(c.name) = LOWER(pv.color_name)
    WHERE pv.product_id IN (${placeholders})
    ORDER BY pv.id ASC
  `).all(...ids) as any[];
  const reviewStats = db.prepare(`
    SELECT product_id, AVG(rating) as avg_rating, COUNT(*) as review_count
    FROM reviews
    WHERE approved = 1 AND product_id IN (${placeholders})
    GROUP BY product_id
  `).all(...ids) as any[];

  const imgMap = new Map<number, any[]>();
  for (const img of images) {
    const arr = imgMap.get(img.product_id) || [];
    arr.push({ ...img, is_main: Boolean(img.is_main) });
    imgMap.set(img.product_id, arr);
  }

  const varMap = new Map<number, any[]>();
  for (const v of variants) {
    const arr = varMap.get(v.product_id) || [];
    arr.push({ ...v, available: Boolean(v.available), hex_code: v.hex_code || '#141413' });
    varMap.set(v.product_id, arr);
  }

  const revMap = new Map<number, { avg_rating: number; review_count: number }>();
  for (const r of reviewStats) {
    revMap.set(r.product_id, {
      avg_rating: Number((r.avg_rating || 0).toFixed(1)),
      review_count: Number(r.review_count || 0),
    });
  }

  return productRows.map((p) => {
    const stats = revMap.get(p.id) || { avg_rating: 0, review_count: 0 };
    return {
      ...p,
      product_type: p.product_type || 'tshirt',
      age_group: p.age_group || 'all-ages',
      featured: Boolean(p.featured),
      best_seller: Boolean(p.best_seller),
      new_arrival: Boolean(p.new_arrival),
      trending: Boolean(p.trending),
      images: imgMap.get(p.id) || [],
      variants: varMap.get(p.id) || [],
      avg_rating: stats.avg_rating,
      review_count: stats.review_count,
    };
  });
}

function getOrCreateCart(userId?: number, guestToken?: string): { id: number; coupon_code: string | null } {
  if (userId) {
    const existing = db.prepare('SELECT id, coupon_code FROM carts WHERE user_id = ?').get(userId) as any;
    if (existing) return existing;
    const res = db.prepare('INSERT INTO carts (user_id) VALUES (?)').run(userId);
    return { id: Number(res.lastInsertRowid), coupon_code: null };
  }
  const safeGuest = (guestToken || '').trim() || crypto.randomUUID();
  const existing = db.prepare('SELECT id, coupon_code FROM carts WHERE guest_token = ?').get(safeGuest) as any;
  if (existing) return existing;
  const res = db.prepare('INSERT INTO carts (guest_token) VALUES (?)').run(safeGuest);
  return { id: Number(res.lastInsertRowid), coupon_code: null };
}

function buildCartResponse(cartId: number) {
  const cartRow = db.prepare('SELECT * FROM carts WHERE id = ?').get(cartId) as any;
  const rows = db.prepare(`
    SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity,
           p.name as product_name, p.slug as product_slug, p.design_name, p.artwork_key, p.product_type,
           p.price_cents, p.sale_price_cents, p.status as product_status,
           pv.size_code, pv.color_name, pv.stock_qty, pv.available,
           c.hex_code,
           (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_main DESC, pi.sort_order ASC LIMIT 1) as image_url
    FROM cart_items ci
    JOIN products p ON p.id = ci.product_id
    JOIN product_variants pv ON pv.id = ci.variant_id
    LEFT JOIN colors c ON LOWER(c.name) = LOWER(pv.color_name)
    WHERE ci.cart_id = ?
    ORDER BY ci.id ASC
  `).all(cartId) as any[];

  const items = rows
    .filter((r) => r.product_status === 'published' && r.available && r.stock_qty > 0)
    .map((r) => {
      const unitPrice = r.sale_price_cents ?? r.price_cents;
      return {
        id: r.id,
        product_id: r.product_id,
        variant_id: r.variant_id,
        product_name: r.product_name,
        product_slug: r.product_slug,
        design_name: r.design_name,
        artwork_key: r.artwork_key,
        product_type: r.product_type || 'tshirt',
        size_code: r.size_code,
        color_name: r.color_name,
        hex_code: r.hex_code || '#141413',
        unit_price_cents: unitPrice,
        original_price_cents: r.price_cents,
        quantity: Math.min(r.quantity, r.stock_qty),
        max_stock: r.stock_qty,
        image_url: r.image_url || '',
      };
    });

  const subtotal_cents = items.reduce((acc, it) => acc + it.unit_price_cents * it.quantity, 0);
  let discount_cents = 0;
  let coupon: any = null;

  if (cartRow?.coupon_code) {
    const c = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND active = 1').get(cartRow.coupon_code) as any;
    if (c && (!c.expires_at || c.expires_at >= new Date().toISOString().slice(0, 10)) && subtotal_cents >= c.min_order_cents) {
      coupon = c;
      if (c.discount_type === 'percentage') {
        discount_cents = Math.round((subtotal_cents * c.discount_value) / 100);
      } else if (c.discount_type === 'fixed') {
        discount_cents = Math.min(c.discount_value, subtotal_cents);
      }
    }
  }

  return {
    items,
    subtotal_cents,
    discount_cents,
    coupon: coupon ? { code: coupon.code, discount_type: coupon.discount_type, discount_value: coupon.discount_value } : null,
  };
}

function validateCouponForCustomer(code: string, subtotalCents: number, userId?: number, customerEmail?: string) {
  const c = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = UPPER(?)').get(code.trim()) as any;
  if (!c || !c.active) return { valid: false, error: 'Invalid or inactive coupon code' };
  if (c.expires_at && c.expires_at < new Date().toISOString().slice(0, 10)) {
    return { valid: false, error: 'This coupon has expired' };
  }
  if (c.max_uses !== null && c.used_count >= c.max_uses) {
    return { valid: false, error: 'Coupon usage limit reached' };
  }
  if (subtotalCents < c.min_order_cents) {
    return { valid: false, error: `Minimum order of $${(c.min_order_cents / 100).toFixed(2)} required` };
  }
  if (c.per_customer_limit && (userId || customerEmail)) {
    const usedByCust = db.prepare(`
      SELECT COUNT(*) as cnt FROM coupon_usage
      WHERE coupon_id = ? AND (user_id = ? OR LOWER(customer_email) = LOWER(?))
    `).get(c.id, userId ?? -1, customerEmail ?? '') as { cnt: number };
    if (usedByCust.cnt >= c.per_customer_limit) {
      return { valid: false, error: 'Per-customer usage limit reached for this coupon' };
    }
  }
  let discountCents = 0;
  if (c.discount_type === 'percentage') {
    discountCents = Math.round((subtotalCents * c.discount_value) / 100);
  } else if (c.discount_type === 'fixed') {
    discountCents = Math.min(c.discount_value, subtotalCents);
  }
  return { valid: true, coupon: c, discountCents, freeShipping: c.discount_type === 'free_shipping' };
}

function findShippingZone(country: string) {
  const zones = db.prepare('SELECT * FROM shipping_zones WHERE active = 1 ORDER BY id ASC').all() as any[];
  const norm = country.trim().toLowerCase();
  for (const z of zones) {
    const list = z.countries_csv.split(',').map((s: string) => s.trim().toLowerCase());
    if (list.includes(norm)) return z;
  }
  return zones.find((z) => z.name.toLowerCase().includes('rest')) || zones[0] || null;
}

function finalizePaidOrderStock(orderId: number, providerRef: string, providerName: string, rawMeta: any = {}) {
  runTransaction(() => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
    if (!order || order.payment_status === 'paid') return;

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId) as any[];
    for (const item of items) {
      const variant = db.prepare('SELECT * FROM product_variants WHERE id = ?').get(item.variant_id) as any;
      if (!variant || variant.stock_qty < item.quantity) {
        throw new Error(`Insufficient stock for ${item.product_name} (${item.size_code} / ${item.color_name})`);
      }
      const prevQty = variant.stock_qty;
      const newQty = prevQty - item.quantity;
      db.prepare('UPDATE product_variants SET stock_qty = ? WHERE id = ?').run(newQty, variant.id);
      db.prepare(`
        INSERT INTO inventory_history (variant_id, product_id, delta, previous_qty, new_qty, reason, reference_id, created_by)
        VALUES (?, ?, ?, ?, ?, 'order_checkout', ?, 'system')
      `).run(variant.id, item.product_id, -item.quantity, prevQty, newQty, order.order_number);

      db.prepare('UPDATE products SET sales_count = sales_count + ? WHERE id = ?').run(item.quantity, item.product_id);
    }

    db.prepare(`
      UPDATE orders SET payment_status = 'paid', order_status = 'confirmed', updated_at = datetime('now') WHERE id = ?
    `).run(orderId);

    db.prepare(`
      INSERT INTO payments (order_id, provider, provider_ref, amount_cents, currency, status, raw_meta_json)
      VALUES (?, ?, ?, ?, 'USD', 'paid', ?)
    `).run(orderId, providerName, providerRef, order.total_cents, JSON.stringify(rawMeta));
  });
}

function restoreOrderStock(orderId: number, reason: string, actor: string) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
  if (!order) return;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId) as any[];
  for (const item of items) {
    const variant = db.prepare('SELECT * FROM product_variants WHERE id = ?').get(item.variant_id) as any;
    if (!variant) continue;
    const prevQty = variant.stock_qty;
    const newQty = prevQty + item.quantity;
    db.prepare('UPDATE product_variants SET stock_qty = ? WHERE id = ?').run(newQty, variant.id);
    db.prepare(`
      INSERT INTO inventory_history (variant_id, product_id, delta, previous_qty, new_qty, reason, reference_id, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(variant.id, item.product_id, item.quantity, prevQty, newQty, reason, order.order_number, actor);
  }
}

function isAdminConfigured(): { configured: boolean; envConfigured: boolean } {
  const envPass = (process.env.ADMIN_INITIAL_PASSWORD || '').trim();
  if (envPass.length > 0) {
    return { configured: true, envConfigured: true };
  }
  const row = db.prepare('SELECT id FROM admin_credentials WHERE username = ?').get('Hasan30');
  return { configured: Boolean(row), envConfigured: false };
}

export function registerRoutes(app: express.Application) {
  // Raw body route for Stripe webhooks before json middleware if mounted separately,
  // or using req.body with rawBody captured in server.ts.
  app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), (req: Request, res: Response) => {
    const sig = req.headers['stripe-signature'] as string | undefined;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret || !sig) {
      return res.status(400).json({ error: 'Stripe webhook not configured' });
    }
    try {
      const payload = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body);
      const parts = Object.fromEntries(sig.split(',').map((kv) => kv.split('=')));
      const signedPayload = `${parts.t}.${payload}`;
      const expected = crypto.createHmac('sha256', webhookSecret).update(signedPayload).digest('hex');
      if (!parts.v1 || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1))) {
        return res.status(400).json({ error: 'Invalid webhook signature' });
      }
      const event = JSON.parse(payload);
      if (event.type === 'checkout.session.completed') {
        const sessionObj = event.data?.object;
        const orderId = Number(sessionObj?.metadata?.order_id);
        if (orderId && sessionObj?.payment_status === 'paid') {
          finalizePaidOrderStock(orderId, sessionObj.id, 'stripe', { eventId: event.id });
        }
      }
      res.json({ received: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Webhook error' });
    }
  });

  app.use(express.json({ limit: '15mb' }));

  // SEO: robots.txt & dynamic sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const cats = db.prepare('SELECT slug FROM categories').all() as Array<{ slug: string }>;
    const prods = db.prepare("SELECT slug, updated_at FROM products WHERE status = 'published'").all() as Array<{ slug: string; updated_at: string }>;
    const urls = [
      `${baseUrl}/`,
      `${baseUrl}/shop`,
      `${baseUrl}/about`,
      `${baseUrl}/contact`,
      `${baseUrl}/faq`,
      ...cats.map((c) => `${baseUrl}/collections/${c.slug}`),
      ...prods.map((p) => `${baseUrl}/product/${p.slug}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Public Bootstrap
  app.get('/api/bootstrap', (_req, res) => {
    const settings = getSettingsMap();
    const categories = db.prepare(`
      SELECT c.*, COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id AND p.status IN ('published', 'out_of_stock')
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `).all();
    const colors = db.prepare('SELECT * FROM colors ORDER BY sort_order ASC, id ASC').all();
    const sizes = db.prepare('SELECT * FROM sizes ORDER BY sort_order ASC, id ASC').all();
    const shippingZones = db.prepare('SELECT * FROM shipping_zones WHERE active = 1 ORDER BY id ASC').all();

    res.json({
      settings,
      categories: categories.map((c: any) => ({ ...c, featured: Boolean(c.featured) })),
      colors,
      sizes,
      shippingZones: shippingZones.map((z: any) => ({ ...z, active: Boolean(z.active) })),
      paymentProviders: {
        stripeConfigured: Boolean((process.env.STRIPE_SECRET_KEY || '').trim()),
        paypalConfigured: Boolean((process.env.PAYPAL_CLIENT_ID || '').trim() && (process.env.PAYPAL_CLIENT_SECRET || '').trim()),
        codEnabled: settings.cod_enabled === 'true',
        bankTransferEnabled: settings.bank_transfer_enabled === 'true',
        sandboxPaymentsEnabled: settings.sandbox_payments_enabled !== 'false',
      },
    });
  });

  // Public Catalog
  app.get('/api/products', (req, res) => {
    const {
      category,
      productType,
      ageGroup,
      search,
      color,
      size,
      style,
      minPrice,
      maxPrice,
      inStock,
      featured,
      bestSeller,
      newArrival,
      trending,
      sort = 'featured',
      page = '1',
      limit = '12',
    } = req.query as Record<string, string>;

    const where: string[] = ["p.status IN ('published', 'out_of_stock')"];
    const params: any[] = [];

    if (category && category !== 'all') {
      where.push('(c.slug = ? OR LOWER(c.name) = LOWER(?))');
      params.push(category, category);
    }
    if (productType && productType !== 'all') {
      where.push('p.product_type = ?');
      params.push(productType);
    }
    if (ageGroup && ageGroup !== 'all') {
      if (ageGroup === 'all-ages') {
        where.push("p.age_group = 'all-ages'");
      } else {
        where.push("(p.age_group = ? OR p.age_group = 'all-ages')");
        params.push(ageGroup);
      }
    }
    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      where.push('(p.name LIKE ? OR p.design_name LIKE ? OR p.short_description LIKE ? OR p.tags LIKE ? OR p.keywords LIKE ?)');
      params.push(q, q, q, q, q);
    }
    if (style && style.trim()) {
      where.push('LOWER(p.tags) LIKE ?');
      params.push(`%${style.trim().toLowerCase()}%`);
    }
    if (minPrice && !Number.isNaN(Number(minPrice))) {
      where.push('COALESCE(p.sale_price_cents, p.price_cents) >= ?');
      params.push(Math.round(Number(minPrice) * 100));
    }
    if (maxPrice && !Number.isNaN(Number(maxPrice))) {
      where.push('COALESCE(p.sale_price_cents, p.price_cents) <= ?');
      params.push(Math.round(Number(maxPrice) * 100));
    }
    if (featured === 'true') where.push('p.featured = 1');
    if (bestSeller === 'true') where.push('p.best_seller = 1');
    if (newArrival === 'true') where.push('p.new_arrival = 1');
    if (trending === 'true') where.push('p.trending = 1');

    if (color && color !== 'all') {
      where.push('EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND LOWER(pv.color_name) = LOWER(?) AND pv.available = 1)');
      params.push(color);
    }
    if (size && size !== 'all') {
      where.push('EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.size_code = ? AND pv.available = 1 AND pv.stock_qty > 0)');
      params.push(size);
    }
    if (inStock === 'true') {
      where.push("p.status = 'published' AND EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.available = 1 AND pv.stock_qty > 0)");
    }

    let orderBy = 'p.featured DESC, p.sales_count DESC, p.id DESC';
    if (sort === 'newest') orderBy = 'p.new_arrival DESC, p.created_at DESC, p.id DESC';
    else if (sort === 'popular') orderBy = 'p.trending DESC, p.sales_count DESC';
    else if (sort === 'best_selling') orderBy = 'p.sales_count DESC';
    else if (sort === 'price_asc') orderBy = 'COALESCE(p.sale_price_cents, p.price_cents) ASC';
    else if (sort === 'price_desc') orderBy = 'COALESCE(p.sale_price_cents, p.price_cents) DESC';

    const orderParams: any[] = [];
    if (ageGroup && ageGroup !== 'all' && ageGroup !== 'all-ages') {
      orderBy = `CASE WHEN p.age_group = ? THEN 0 ELSE 1 END, ${orderBy}`;
      orderParams.push(ageGroup);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRow = db.prepare(`
      SELECT COUNT(*) as total
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ${whereSql}
    `).get(...params) as { total: number };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
    const offset = (pageNum - 1) * limitNum;

    const rows = db.prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ${whereSql}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `).all(...params, ...orderParams, limitNum, offset);

    res.json({
      products: hydrateProducts(rows),
      total: countRow.total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(countRow.total / limitNum)),
    });
  });

  app.get('/api/products/:slug', (req, res) => {
    const row = db.prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.slug = ? AND p.status IN ('published', 'out_of_stock')
    `).get(req.params.slug) as any;
    if (!row) return res.status(404).json({ error: 'Product not found' });

    const [product] = hydrateProducts([row]);
    const reviews = db.prepare(`
      SELECT id, product_id, user_id, author_name, rating, title, comment, verified_purchase, approved, created_at
      FROM reviews
      WHERE product_id = ? AND approved = 1
      ORDER BY created_at DESC
    `).all(row.id) as any[];

    const relatedRows = db.prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.id != ? AND p.status = 'published' AND (p.category_id = ? OR p.trending = 1)
      ORDER BY (CASE WHEN p.category_id = ? THEN 0 ELSE 1 END), p.sales_count DESC
      LIMIT 4
    `).all(row.id, row.category_id, row.category_id);

    res.json({
      product,
      reviews: reviews.map((r) => ({ ...r, verified_purchase: Boolean(r.verified_purchase), approved: Boolean(r.approved) })),
      related: hydrateProducts(relatedRows),
    });
  });

  // Reviews submission
  app.post('/api/products/:id/reviews', (req, res) => {
    const productId = Number(req.params.id);
    const { author_name, rating, title, comment } = req.body || {};
    if (!author_name?.trim() || !comment?.trim() || !rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Please provide your name, rating (1–5), and review comment.' });
    }
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const session = resolveSession(req);
    let verifiedPurchase = 0;
    if (session?.userId) {
      const purchased = db.prepare(`
        SELECT 1 FROM orders o
        JOIN order_items oi ON oi.order_id = o.id
        WHERE o.user_id = ? AND oi.product_id = ? AND (o.payment_status = 'paid' OR o.order_status IN ('completed', 'shipped', 'confirmed'))
        LIMIT 1
      `).get(session.userId, productId);
      if (purchased) verifiedPurchase = 1;
    }

    const approved = verifiedPurchase ? 1 : 0; // Unverified guest reviews await admin moderation
    const info = db.prepare(`
      INSERT INTO reviews (product_id, user_id, author_name, rating, title, comment, verified_purchase, approved)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(productId, session?.userId ?? null, author_name.trim(), Math.round(Number(rating)), (title || '').trim(), comment.trim(), verifiedPurchase, approved);

    const created = db.prepare('SELECT * FROM reviews WHERE id = ?').get(Number(info.lastInsertRowid)) as any;
    res.status(201).json({
      review: { ...created, verified_purchase: Boolean(created.verified_purchase), approved: Boolean(created.approved) },
      pendingModeration: !approved,
    });
  });

  // Cart Routes
  app.get('/api/cart', (req, res) => {
    const session = resolveSession(req);
    const guestToken = (req.headers['x-guest-token'] as string) || '';
    if (!session?.userId && !guestToken) {
      return res.json({ items: [], subtotal_cents: 0, discount_cents: 0, coupon: null });
    }
    const cart = getOrCreateCart(session?.userId, guestToken);
    res.json(buildCartResponse(cart.id));
  });

  app.post('/api/cart/items', (req, res) => {
    const { variant_id, quantity = 1 } = req.body || {};
    const qty = Math.max(1, Math.min(20, Number(quantity) || 1));
    const variant = db.prepare(`
      SELECT pv.*, p.status as product_status
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      WHERE pv.id = ?
    `).get(Number(variant_id)) as any;

    if (!variant || variant.product_status !== 'published' || !variant.available || variant.stock_qty <= 0) {
      return res.status(400).json({ error: 'Selected size and color variant is currently unavailable.' });
    }

    const session = resolveSession(req);
    const guestToken = (req.headers['x-guest-token'] as string) || '';
    const cart = getOrCreateCart(session?.userId, guestToken);

    const existing = db.prepare('SELECT quantity FROM cart_items WHERE cart_id = ? AND variant_id = ?').get(cart.id, variant.id) as any;
    const newQty = (existing?.quantity || 0) + qty;
    if (newQty > variant.stock_qty) {
      return res.status(400).json({ error: `Only ${variant.stock_qty} available in stock for ${variant.color_name} / ${variant.size_code}.` });
    }

    if (existing) {
      db.prepare('UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND variant_id = ?').run(newQty, cart.id, variant.id);
    } else {
      db.prepare('INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?)').run(
        cart.id,
        variant.product_id,
        variant.id,
        qty
      );
    }
    db.prepare("UPDATE carts SET updated_at = datetime('now') WHERE id = ?").run(cart.id);
    res.json(buildCartResponse(cart.id));
  });

  app.patch('/api/cart/items/:variantId', (req, res) => {
    const variantId = Number(req.params.variantId);
    const qty = Number(req.body?.quantity);
    const session = resolveSession(req);
    const guestToken = (req.headers['x-guest-token'] as string) || '';
    const cart = getOrCreateCart(session?.userId, guestToken);

    if (qty <= 0) {
      db.prepare('DELETE FROM cart_items WHERE cart_id = ? AND variant_id = ?').run(cart.id, variantId);
      return res.json(buildCartResponse(cart.id));
    }

    const variant = db.prepare('SELECT stock_qty, available FROM product_variants WHERE id = ?').get(variantId) as any;
    if (!variant || !variant.available || qty > variant.stock_qty) {
      return res.status(400).json({ error: `Maximum available stock is ${variant?.stock_qty ?? 0}.` });
    }
    db.prepare('UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND variant_id = ?').run(qty, cart.id, variantId);
    res.json(buildCartResponse(cart.id));
  });

  app.delete('/api/cart/items/:variantId', (req, res) => {
    const session = resolveSession(req);
    const guestToken = (req.headers['x-guest-token'] as string) || '';
    const cart = getOrCreateCart(session?.userId, guestToken);
    db.prepare('DELETE FROM cart_items WHERE cart_id = ? AND variant_id = ?').run(cart.id, Number(req.params.variantId));
    res.json(buildCartResponse(cart.id));
  });

  app.post('/api/cart/coupon', (req, res) => {
    const { code } = req.body || {};
    if (!code?.trim()) return res.status(400).json({ error: 'Enter a coupon code.' });
    const session = resolveSession(req);
    const guestToken = (req.headers['x-guest-token'] as string) || '';
    const cart = getOrCreateCart(session?.userId, guestToken);
    const summary = buildCartResponse(cart.id);

    const result = validateCouponForCustomer(code, summary.subtotal_cents, session?.userId, session?.email);
    if (!result.valid) return res.status(400).json({ error: result.error });

    db.prepare('UPDATE carts SET coupon_code = ? WHERE id = ?').run(result.coupon.code, cart.id);
    res.json(buildCartResponse(cart.id));
  });

  app.delete('/api/cart/coupon', (req, res) => {
    const session = resolveSession(req);
    const guestToken = (req.headers['x-guest-token'] as string) || '';
    const cart = getOrCreateCart(session?.userId, guestToken);
    db.prepare('UPDATE carts SET coupon_code = NULL WHERE id = ?').run(cart.id);
    res.json(buildCartResponse(cart.id));
  });

  // Shipping calculator
  app.post('/api/shipping/calculate', (req, res) => {
    const { country = 'United States', subtotal_cents = 0, shipping_method = 'standard', coupon_code } = req.body || {};
    const zone = findShippingZone(country);
    if (!zone) return res.json({ shipping_cents: 0, free_shipping: true, estimated_days: '5–10 business days', zone_name: 'Global' });

    let freeShipping = subtotal_cents >= zone.free_shipping_threshold_cents && shipping_method === 'standard';
    if (coupon_code) {
      const c = db.prepare('SELECT discount_type, active FROM coupons WHERE UPPER(code) = UPPER(?)').get(coupon_code) as any;
      if (c && c.active && c.discount_type === 'free_shipping' && shipping_method === 'standard') {
        freeShipping = true;
      }
    }

    const rate = shipping_method === 'express' ? zone.express_rate_cents : freeShipping ? 0 : zone.standard_rate_cents;
    res.json({
      zone_name: zone.name,
      shipping_cents: rate,
      free_shipping: rate === 0,
      free_shipping_threshold_cents: zone.free_shipping_threshold_cents,
      estimated_days: shipping_method === 'express' ? zone.est_express_days : zone.est_standard_days,
      standard_rate_cents: zone.standard_rate_cents,
      express_rate_cents: zone.express_rate_cents,
    });
  });

  // Checkout & Order Creation
  app.post('/api/orders', async (req, res) => {
    const session = resolveSession(req);
    const guestToken = (req.headers['x-guest-token'] as string) || '';
    const {
      email,
      full_name,
      country,
      address_line1,
      address_line2 = '',
      city,
      state = '',
      postal_code,
      phone = '',
      billing_same = true,
      billing_address = {},
      shipping_method = 'standard',
      payment_method = 'cod',
      coupon_code,
      order_notes = '',
      items: directItems,
    } = req.body || {};

    if (!email?.trim() || !full_name?.trim() || !country?.trim() || !address_line1?.trim() || !city?.trim() || !postal_code?.trim()) {
      return res.status(400).json({ error: 'Please complete all required shipping fields.' });
    }

    const settings = getSettingsMap();
    const stripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
    const paypalId = (process.env.PAYPAL_CLIENT_ID || '').trim();
    const paypalSecret = (process.env.PAYPAL_CLIENT_SECRET || '').trim();
    const sandboxAllowed = settings.sandbox_payments_enabled !== 'false';
    const isStripeFamily = ['card', 'stripe', 'apple_google_pay', 'klarna'].includes(payment_method);

    if (isStripeFamily && !stripeKey && !sandboxAllowed) {
      return res.status(400).json({ error: 'Card/Wallet Checkout requires STRIPE_SECRET_KEY in environment configuration or Sandbox Mode enabled.' });
    }
    if (payment_method === 'paypal' && (!paypalId || !paypalSecret) && !sandboxAllowed) {
      return res.status(400).json({ error: 'PayPal Checkout requires PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in environment configuration or Sandbox Mode enabled.' });
    }
    if (payment_method === 'cod' && settings.cod_enabled !== 'true') {
      return res.status(400).json({ error: 'Cash on Delivery is currently disabled.' });
    }
    if (payment_method === 'bank_transfer' && settings.bank_transfer_enabled !== 'true') {
      return res.status(400).json({ error: 'Direct Bank Transfer is currently disabled.' });
    }
    if (!['card', 'stripe', 'paypal', 'apple_google_pay', 'klarna', 'cod', 'bank_transfer'].includes(payment_method)) {
      return res.status(400).json({ error: 'Unsupported payment method.' });
    }

    // Resolve cart or explicit items
    let cartId: number | null = null;
    let checkoutItems: Array<{ variant_id: number; quantity: number }> = [];
    if (Array.isArray(directItems) && directItems.length > 0) {
      checkoutItems = directItems.map((it: any) => ({ variant_id: Number(it.variant_id), quantity: Math.max(1, Number(it.quantity) || 1) }));
    } else {
      const cart = getOrCreateCart(session?.userId, guestToken);
      cartId = cart.id;
      const rows = db.prepare('SELECT variant_id, quantity FROM cart_items WHERE cart_id = ?').all(cart.id) as any[];
      checkoutItems = rows;
    }

    if (!checkoutItems.length) {
      return res.status(400).json({ error: 'Your shopping bag is empty.' });
    }

    try {
      const created = runTransaction(() => {
        let subtotal_cents = 0;
        const verifiedLines: Array<{
          product_id: number;
          variant_id: number;
          product_name: string;
          design_name: string;
          size_code: string;
          color_name: string;
          unit_price_cents: number;
          quantity: number;
          image_url: string;
          stock_qty: number;
        }> = [];

        for (const reqItem of checkoutItems) {
          const row = db.prepare(`
            SELECT pv.*, p.name as product_name, p.design_name, p.price_cents, p.sale_price_cents, p.status as product_status,
                   (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_main DESC, pi.sort_order ASC LIMIT 1) as image_url
            FROM product_variants pv
            JOIN products p ON p.id = pv.product_id
            WHERE pv.id = ?
          `).get(reqItem.variant_id) as any;

          if (!row || row.product_status !== 'published' || !row.available || row.stock_qty < reqItem.quantity) {
            throw new Error(`Insufficient inventory for ${row ? `${row.product_name} (${row.color_name} / ${row.size_code})` : 'selected item'}.`);
          }
          const unitPrice = row.sale_price_cents ?? row.price_cents;
          subtotal_cents += unitPrice * reqItem.quantity;
          verifiedLines.push({
            product_id: row.product_id,
            variant_id: row.id,
            product_name: row.product_name,
            design_name: row.design_name,
            size_code: row.size_code,
            color_name: row.color_name,
            unit_price_cents: unitPrice,
            quantity: reqItem.quantity,
            image_url: row.image_url || '',
            stock_qty: row.stock_qty,
          });
        }

        let discount_cents = 0;
        let freeShippingCoupon = false;
        let validCouponId: number | null = null;
        let appliedCouponCode: string | null = null;

        if (coupon_code && coupon_code.trim()) {
          const cv = validateCouponForCustomer(coupon_code, subtotal_cents, session?.userId, email.trim());
          if (!cv.valid) throw new Error(cv.error || 'Invalid coupon');
          discount_cents = cv.discountCents || 0;
          freeShippingCoupon = Boolean(cv.freeShipping);
          validCouponId = cv.coupon.id;
          appliedCouponCode = cv.coupon.code;
        }

        const zone = findShippingZone(country);
        let shipping_cents = 0;
        if (zone) {
          const qualifiesFree = (subtotal_cents >= zone.free_shipping_threshold_cents || freeShippingCoupon) && shipping_method === 'standard';
          shipping_cents = shipping_method === 'express' ? zone.express_rate_cents : qualifiesFree ? 0 : zone.standard_rate_cents;
        }

        const taxRate = Math.max(0, Number(settings.tax_rate_percent || 0));
        const taxableBase = Math.max(0, subtotal_cents - discount_cents);
        const tax_cents = Math.round((taxableBase * taxRate) / 100);
        const total_cents = taxableBase + shipping_cents + tax_cents;

        const orderNumber = `DS-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
        const isImmediateManualOrder = payment_method === 'cod' || payment_method === 'bank_transfer';

        const ordInfo = db.prepare(`
          INSERT INTO orders (
            order_number, user_id, guest_email, full_name, country, address_line1, address_line2, city, state, postal_code, phone,
            billing_same, billing_address_json, shipping_method, shipment_status, payment_method, payment_status, order_status,
            subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents, coupon_code, order_notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          orderNumber,
          session?.userId ?? null,
          email.trim(),
          full_name.trim(),
          country.trim(),
          address_line1.trim(),
          address_line2.trim(),
          city.trim(),
          state.trim(),
          postal_code.trim(),
          phone.trim(),
          billing_same ? 1 : 0,
          JSON.stringify(billing_address || {}),
          shipping_method,
          payment_method,
          isImmediateManualOrder ? 'confirmed' : 'pending',
          subtotal_cents,
          discount_cents,
          shipping_cents,
          tax_cents,
          total_cents,
          appliedCouponCode,
          order_notes.trim()
        );
        const orderId = Number(ordInfo.lastInsertRowid);

        const insertItem = db.prepare(`
          INSERT INTO order_items (order_id, product_id, variant_id, product_name, design_name, size_code, color_name, unit_price_cents, quantity, image_url)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        for (const line of verifiedLines) {
          insertItem.run(
            orderId,
            line.product_id,
            line.variant_id,
            line.product_name,
            line.design_name,
            line.size_code,
            line.color_name,
            line.unit_price_cents,
            line.quantity,
            line.image_url
          );

          // Deduct stock immediately for confirmed manual orders (COD/Bank Transfer);
          // For Stripe/PayPal, deduct upon verified payment capture/webhook.
          if (isImmediateManualOrder) {
            const newQty = line.stock_qty - line.quantity;
            db.prepare('UPDATE product_variants SET stock_qty = ? WHERE id = ?').run(newQty, line.variant_id);
            db.prepare(`
              INSERT INTO inventory_history (variant_id, product_id, delta, previous_qty, new_qty, reason, reference_id, created_by)
              VALUES (?, ?, ?, ?, ?, 'order_checkout', ?, 'customer')
            `).run(line.variant_id, line.product_id, -line.quantity, line.stock_qty, newQty, orderNumber);
            db.prepare('UPDATE products SET sales_count = sales_count + ? WHERE id = ?').run(line.quantity, line.product_id);
          }
        }

        if (validCouponId) {
          db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(validCouponId);
          db.prepare('INSERT INTO coupon_usage (coupon_id, user_id, customer_email, order_id) VALUES (?, ?, ?, ?)').run(
            validCouponId,
            session?.userId ?? null,
            email.trim(),
            orderId
          );
        }

        if (isImmediateManualOrder) {
          db.prepare(`
            INSERT INTO payments (order_id, provider, provider_ref, amount_cents, currency, status)
            VALUES (?, ?, ?, ?, 'USD', 'pending')
          `).run(orderId, payment_method, `MAN-${orderNumber}`, total_cents);
          if (cartId) {
            db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cartId);
            db.prepare('UPDATE carts SET coupon_code = NULL WHERE id = ?').run(cartId);
          }
        }

        const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
        return { order, items: verifiedLines };
      });

      // Handle Card / Stripe / Apple Pay / Google Pay / Klarna Checkout
      if (isStripeFamily) {
        if (stripeKey) {
          const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
          const form = new URLSearchParams();
          form.append('mode', 'payment');
          form.append('customer_email', email.trim());
          form.append('success_url', `${origin}/order/${created.order.order_number}?stripe_session_id={CHECKOUT_SESSION_ID}`);
          form.append('cancel_url', `${origin}/checkout?cancelled=1`);
          form.append('metadata[order_id]', String(created.order.id));
          form.append('metadata[order_number]', created.order.order_number);
          if (payment_method === 'klarna') {
            form.append('payment_method_types[0]', 'klarna');
            form.append('payment_method_types[1]', 'card');
          }
          form.append('line_items[0][price_data][currency]', 'usd');
          form.append('line_items[0][price_data][product_data][name]', `DesignSphere Order ${created.order.order_number}`);
          form.append('line_items[0][price_data][unit_amount]', String(created.order.total_cents));
          form.append('line_items[0][quantity]', '1');

          const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${stripeKey}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: form.toString(),
          });
          const stripeData = await stripeRes.json() as any;
          if (!stripeRes.ok) {
            return res.status(400).json({ error: stripeData.error?.message || 'Unable to create Stripe Checkout session' });
          }
          return res.status(201).json({ order: created.order, redirectUrl: stripeData.url });
        }

        // Sandbox checkout flow when live Stripe secret key is not yet configured
        return res.status(201).json({
          order: created.order,
          items: created.items,
          sandboxFlow: true,
          provider: payment_method,
        });
      }

      // Handle PayPal Order v2 creation if selected & configured
      if (payment_method === 'paypal') {
        if (paypalId && paypalSecret) {
          const paypalBase = process.env.PAYPAL_MODE === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
          const authRes = await fetch(`${paypalBase}/v1/oauth2/token`, {
            method: 'POST',
            headers: {
              Authorization: `Basic ${Buffer.from(`${paypalId}:${paypalSecret}`).toString('base64')}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: 'grant_type=client_credentials',
          });
          const authJson = await authRes.json() as any;
          if (!authRes.ok) return res.status(400).json({ error: 'PayPal authentication failed' });

          const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
          const ppOrderRes = await fetch(`${paypalBase}/v2/checkout/orders`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${authJson.access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              intent: 'CAPTURE',
              purchase_units: [
                {
                  reference_id: created.order.order_number,
                  amount: { currency_code: 'USD', value: (created.order.total_cents / 100).toFixed(2) },
                },
              ],
              application_context: {
                return_url: `${origin}/order/${created.order.order_number}?paypal=capture`,
                cancel_url: `${origin}/checkout?cancelled=1`,
              },
            }),
          });
          const ppJson = await ppOrderRes.json() as any;
          if (!ppOrderRes.ok) return res.status(400).json({ error: 'Unable to initialize PayPal order' });
          const approveLink = ppJson.links?.find((l: any) => l.rel === 'approve')?.href;
          return res.status(201).json({ order: created.order, paypalOrderId: ppJson.id, redirectUrl: approveLink });
        }

        // Sandbox PayPal flow when live PayPal credentials are not yet configured
        return res.status(201).json({
          order: created.order,
          items: created.items,
          sandboxFlow: true,
          provider: 'paypal',
        });
      }

      res.status(201).json({ order: created.order, items: created.items });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Unable to place order' });
    }
  });

  // Server-side Stripe verification on redirect
  app.get('/api/payments/stripe/verify', async (req, res) => {
    const sessionId = req.query.session_id as string;
    const stripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
    if (!sessionId || !stripeKey) return res.status(400).json({ error: 'Missing session or Stripe key' });

    const stripeRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
      headers: { Authorization: `Bearer ${stripeKey}` },
    });
    const sessionObj = await stripeRes.json() as any;
    if (!stripeRes.ok) return res.status(400).json({ error: 'Unable to verify Stripe session' });

    const orderId = Number(sessionObj?.metadata?.order_id);
    if (orderId && sessionObj.payment_status === 'paid') {
      finalizePaidOrderStock(orderId, sessionObj.id, 'stripe', { payment_intent: sessionObj.payment_intent });
      return res.json({ verified: true, orderNumber: sessionObj.metadata.order_number });
    }
    res.json({ verified: false, payment_status: sessionObj.payment_status });
  });

  // Server-side PayPal capture verification
  app.post('/api/payments/paypal/capture', async (req, res) => {
    const { paypalOrderId, orderNumber } = req.body || {};
    const paypalId = (process.env.PAYPAL_CLIENT_ID || '').trim();
    const paypalSecret = (process.env.PAYPAL_CLIENT_SECRET || '').trim();
    if (!paypalOrderId || !paypalId || !paypalSecret) return res.status(400).json({ error: 'Missing PayPal configuration' });

    const paypalBase = process.env.PAYPAL_MODE === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
    const authRes = await fetch(`${paypalBase}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${paypalId}:${paypalSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    const authJson = await authRes.json() as any;
    const capRes = await fetch(`${paypalBase}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authJson.access_token}`, 'Content-Type': 'application/json' },
    });
    const capJson = await capRes.json() as any;
    if (!capRes.ok || capJson.status !== 'COMPLETED') {
      return res.status(400).json({ error: 'PayPal capture verification failed' });
    }
    const order = db.prepare('SELECT id FROM orders WHERE order_number = ?').get(orderNumber) as any;
    if (order) {
      finalizePaidOrderStock(order.id, paypalOrderId, 'paypal', capJson);
    }
    res.json({ verified: true });
  });

  // Server-verified Sandbox Checkout Authorization (for testing US Cards, PayPal, Apple/Google Pay, Klarna before adding live API keys)
  app.post('/api/payments/sandbox/authorize', (req, res) => {
    const settings = getSettingsMap();
    if (settings.sandbox_payments_enabled === 'false') {
      return res.status(403).json({ error: 'Sandbox checkout mode is currently disabled.' });
    }
    const { orderNumber, provider, email } = req.body || {};
    if (!orderNumber || !provider || !['card', 'stripe', 'paypal', 'apple_google_pay', 'klarna'].includes(provider)) {
      return res.status(400).json({ error: 'Invalid sandbox authorization payload.' });
    }

    const session = resolveSession(req);
    const guestToken = (req.headers['x-guest-token'] as string) || '';
    const order = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(String(orderNumber)) as any;
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const isOwner = session?.userId && order.user_id === session.userId;
    const emailMatches = email && order.guest_email.toLowerCase() === String(email).trim().toLowerCase();
    if (!isOwner && !emailMatches) {
      return res.status(403).json({ error: 'Email verification required to authorize this order.' });
    }
    if (order.payment_method !== provider) {
      return res.status(400).json({ error: 'Payment provider mismatch for this order.' });
    }

    try {
      if (order.payment_status !== 'paid') {
        finalizePaidOrderStock(order.id, `SANDBOX-${String(provider).toUpperCase()}-${Date.now()}`, provider, {
          sandbox: true,
          authorizedAt: new Date().toISOString(),
        });
      }
      if (session?.userId || guestToken) {
        const cart = getOrCreateCart(session?.userId, guestToken);
        db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cart.id);
        db.prepare('UPDATE carts SET coupon_code = NULL WHERE id = ?').run(cart.id);
      }
      res.json({ verified: true, orderNumber: order.order_number });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Unable to authorize sandbox payment.' });
    }
  });

  // Order lookup & tracking
  app.get('/api/orders/:orderNumber', (req, res) => {
    const session = resolveSession(req);
    const emailQuery = ((req.query.email as string) || '').trim().toLowerCase();
    const order = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(req.params.orderNumber) as any;
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const isOwner = session?.userId && order.user_id === session.userId;
    const isAdmin = session?.role === 'admin';
    const emailMatches = emailQuery && order.guest_email.toLowerCase() === emailQuery;

    if (!isOwner && !isAdmin && !emailMatches) {
      // Allow minimal confirmation lookup when just placed in current browser flow via ?confirm=1?
      // Better: return order items only when authorized or email matches; otherwise ask for email verification!
      return res.status(403).json({ error: 'Enter the order email address to view full order tracking details.', requiresEmail: true });
    }

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    res.json({ order: { ...order, items } });
  });

  app.post('/api/orders/:orderNumber/cancel', requireAuth, (req: AuthedRequest, res) => {
    const order = db.prepare('SELECT * FROM orders WHERE order_number = ? AND user_id = ?').get(req.params.orderNumber, req.session!.userId!) as any;
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (!['pending', 'confirmed'].includes(order.order_status)) {
      return res.status(400).json({ error: 'Only pending or newly confirmed orders can be cancelled.' });
    }

    runTransaction(() => {
      db.prepare("UPDATE orders SET order_status = 'cancelled', shipment_status = 'cancelled', updated_at = datetime('now') WHERE id = ?").run(order.id);
      if (order.payment_status === 'paid' || ['cod', 'bank_transfer'].includes(order.payment_method)) {
        restoreOrderStock(order.id, 'order_cancelled', req.session!.email || 'customer');
      }
      if (order.payment_status === 'paid') {
        db.prepare("UPDATE orders SET payment_status = 'refunded' WHERE id = ?").run(order.id);
      }
    });

    res.json({ ok: true });
  });

  // Customer Authentication
  app.post('/api/auth/register', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`reg:${ip}`, 12, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many registration attempts. Please try again later.' });
    }
    const { email, full_name, password } = req.body || {};
    if (!email?.trim() || !full_name?.trim() || !password || password.length < 8) {
      return res.status(400).json({ error: 'Full name, valid email, and password (8+ characters) are required.' });
    }
    const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email.trim());
    if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

    const verifyToken = crypto.randomBytes(16).toString('hex');
    const info = db.prepare(`
      INSERT INTO users (email, full_name, password_hash, role, email_verified, verify_token)
      VALUES (?, ?, ?, 'customer', 0, ?)
    `).run(email.trim().toLowerCase(), full_name.trim(), hashPassword(password), verifyToken);

    const userId = Number(info.lastInsertRowid);
    const guestToken = (req.headers['x-guest-token'] as string) || '';
    if (guestToken) {
      const guestCart = db.prepare('SELECT id FROM carts WHERE guest_token = ?').get(guestToken) as any;
      if (guestCart) {
        db.prepare('UPDATE carts SET user_id = ?, guest_token = NULL WHERE id = ?').run(userId, guestCart.id);
      }
    }

    const token = createSession({ role: 'customer', userId });
    const user = db.prepare('SELECT id, email, full_name, role, email_verified, created_at FROM users WHERE id = ?').get(userId) as any;
    res.status(201).json({ token, user: { ...user, email_verified: Boolean(user.email_verified) } });
  });

  app.post('/api/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`login:${ip}`, 15, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes.' });
    }
    const { email, password } = req.body || {};
    if (!email?.trim() || !password) return res.status(400).json({ error: 'Email and password are required.' });

    const user = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(email.trim()) as any;
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Merge guest cart if present
    const guestToken = (req.headers['x-guest-token'] as string) || '';
    if (guestToken) {
      const guestCart = db.prepare('SELECT id FROM carts WHERE guest_token = ?').get(guestToken) as any;
      if (guestCart) {
        const userCart = getOrCreateCart(user.id);
        const guestItems = db.prepare('SELECT * FROM cart_items WHERE cart_id = ?').all(guestCart.id) as any[];
        for (const gi of guestItems) {
          db.prepare(`
            INSERT INTO cart_items (cart_id, product_id, variant_id, quantity)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(cart_id, variant_id) DO UPDATE SET quantity = quantity + excluded.quantity
          `).run(userCart.id, gi.product_id, gi.variant_id, gi.quantity);
        }
        db.prepare('DELETE FROM carts WHERE id = ?').run(guestCart.id);
      }
    }

    const token = createSession({ role: 'customer', userId: user.id });
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        email_verified: Boolean(user.email_verified),
        created_at: user.created_at,
      },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = db.prepare('SELECT id, email, full_name, role, email_verified, created_at FROM users WHERE id = ?').get(req.session!.userId!) as any;
    if (!user) return res.status(404).json({ error: 'Account not found' });
    res.json({ user: { ...user, email_verified: Boolean(user.email_verified) } });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const { full_name, email } = req.body || {};
    if (!full_name?.trim() || !email?.trim()) return res.status(400).json({ error: 'Name and email are required.' });
    db.prepare('UPDATE users SET full_name = ?, email = ? WHERE id = ?').run(full_name.trim(), email.trim().toLowerCase(), req.session!.userId!);
    const user = db.prepare('SELECT id, email, full_name, role, email_verified, created_at FROM users WHERE id = ?').get(req.session!.userId!) as any;
    res.json({ user: { ...user, email_verified: Boolean(user.email_verified) } });
  });

  app.put('/api/auth/password', requireAuth, (req: AuthedRequest, res) => {
    const { current_password, new_password } = req.body || {};
    if (!current_password || !new_password || new_password.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }
    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.session!.userId!) as any;
    if (!user || !verifyPassword(current_password, user.password_hash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(new_password), req.session!.userId!);
    res.json({ ok: true });
  });

  app.post('/api/auth/verify-email', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('UPDATE users SET email_verified = 1, verify_token = NULL WHERE id = ?').run(req.session!.userId!);
    res.json({ ok: true, email_verified: true });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const { email } = req.body || {};
    if (!email?.trim()) return res.status(400).json({ error: 'Email is required.' });
    const user = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email.trim()) as any;
    if (user) {
      const resetToken = crypto.randomBytes(24).toString('hex');
      const resetExpires = Date.now() + 60 * 60 * 1000;
      db.prepare('UPDATE users SET reset_token = ?, reset_expires = ? WHERE id = ?').run(hashToken(resetToken), resetExpires, user.id);
    }
    res.json({
      ok: true,
      message: 'If an account matches that email, password reset instructions have been queued. Email delivery requires SMTP configuration in production.',
    });
  });

  // Customer Account Data (Orders, Addresses, Wishlist)
  app.get('/api/account/orders', requireAuth, (req: AuthedRequest, res) => {
    const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.session!.userId!) as any[];
    const hydrated = orders.map((o) => ({
      ...o,
      items: db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id),
    }));
    res.json({ orders: hydrated });
  });

  app.get('/api/account/addresses', requireAuth, (req: AuthedRequest, res) => {
    const rows = db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC').all(req.session!.userId!) as any[];
    res.json({ addresses: rows.map((a) => ({ ...a, is_default: Boolean(a.is_default) })) });
  });

  app.post('/api/account/addresses', requireAuth, (req: AuthedRequest, res) => {
    const { label = 'Home', full_name, country, address_line1, address_line2 = '', city, state = '', postal_code, phone = '', is_default = false } = req.body || {};
    if (!full_name?.trim() || !country?.trim() || !address_line1?.trim() || !city?.trim() || !postal_code?.trim()) {
      return res.status(400).json({ error: 'Please complete all required address fields.' });
    }
    if (is_default) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.session!.userId!);
    }
    const info = db.prepare(`
      INSERT INTO addresses (user_id, label, full_name, country, address_line1, address_line2, city, state, postal_code, phone, is_default)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(req.session!.userId!, label.trim(), full_name.trim(), country.trim(), address_line1.trim(), address_line2.trim(), city.trim(), state.trim(), postal_code.trim(), phone.trim(), is_default ? 1 : 0);

    const addr = db.prepare('SELECT * FROM addresses WHERE id = ?').get(Number(info.lastInsertRowid)) as any;
    res.status(201).json({ address: { ...addr, is_default: Boolean(addr.is_default) } });
  });

  app.delete('/api/account/addresses/:id', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.session!.userId!);
    res.json({ ok: true });
  });

  app.get('/api/account/wishlist', requireAuth, (req: AuthedRequest, res) => {
    const rows = db.prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM wishlist w
      JOIN products p ON p.id = w.product_id
      JOIN categories c ON c.id = p.category_id
      WHERE w.user_id = ? AND p.status IN ('published', 'out_of_stock')
      ORDER BY w.created_at DESC
    `).all(req.session!.userId!);
    res.json({ products: hydrateProducts(rows) });
  });

  app.post('/api/account/wishlist/:productId', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('INSERT OR IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)').run(req.session!.userId!, Number(req.params.productId));
    res.json({ ok: true });
  });

  app.delete('/api/account/wishlist/:productId', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('DELETE FROM wishlist WHERE user_id = ? AND product_id = ?').run(req.session!.userId!, Number(req.params.productId));
    res.json({ ok: true });
  });

  // Newsletter & Contact
  app.post('/api/newsletter', (req, res) => {
    const { email } = req.body || {};
    if (!email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run(email.trim().toLowerCase());
    res.status(201).json({ ok: true, message: 'Subscribed to DesignSphere releases and studio dispatches.' });
  });

  app.post('/api/contact', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000)) {
      return res.status(429).json({ error: 'Please wait a few minutes before sending another message.' });
    }
    const { name, email, subject, message, website_honeypot } = req.body || {};
    if (website_honeypot) {
      return res.status(200).json({ ok: true });
    }
    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
      return res.status(400).json({ error: 'Please fill out all fields.' });
    }
    db.prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)').run(
      name.trim(),
      email.trim(),
      subject.trim(),
      message.trim()
    );
    res.status(201).json({ ok: true, message: 'Message received. Our studio team will respond within 1–2 business days.' });
  });

  // ========================
  // ADMIN AUTHENTICATION
  // ========================
  app.get('/api/admin/auth/status', (req, res) => {
    const status = isAdminConfigured();
    const session = resolveSession(req);
    res.json({
      configured: status.configured,
      envConfigured: status.envConfigured,
      username: 'Hasan30',
      authenticated: session?.role === 'admin',
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    const status = isAdminConfigured();
    if (status.configured) {
      return res.status(403).json({ error: 'Admin password is already configured.' });
    }
    const { username, password } = req.body || {};
    if (username !== 'Hasan30') {
      return res.status(400).json({ error: 'Initial setup is restricted to administrator username Hasan30.' });
    }
    if (!password || String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
    const pwHash = hashPassword(String(password));
    const inserted = db.prepare('INSERT OR IGNORE INTO admin_credentials (username, password_hash) VALUES (?, ?)').run('Hasan30', pwHash);
    if (inserted.changes === 0) {
      return res.status(403).json({ error: 'Admin password has already been claimed.' });
    }
    const token = createSession({ role: 'admin', adminUsername: 'Hasan30' });
    res.status(201).json({ token, username: 'Hasan30', role: 'admin' });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`admin-login:${ip}`, 10, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many login attempts. Try again in 15 minutes.' });
    }
    const { username, password } = req.body || {};
    if (username !== 'Hasan30' || !password) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }

    const envPass = (process.env.ADMIN_INITIAL_PASSWORD || '').trim();
    if (envPass.length > 0) {
      const a = Buffer.from(String(password));
      const b = Buffer.from(envPass);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return res.status(401).json({ error: 'Invalid admin credentials.' });
      }
    } else {
      const cred = db.prepare('SELECT password_hash FROM admin_credentials WHERE username = ?').get('Hasan30') as any;
      if (!cred || !verifyPassword(String(password), cred.password_hash)) {
        return res.status(401).json({ error: 'Invalid admin credentials.' });
      }
    }

    const token = createSession({ role: 'admin', adminUsername: 'Hasan30' });
    res.json({ token, username: 'Hasan30', role: 'admin' });
  });

  // ========================
  // PROTECTED ADMIN ROUTES
  // ========================
  app.get('/api/admin/analytics', requireAdmin, (req, res) => {
    const { range = '30d', start, end } = req.query as Record<string, string>;
    let startDateSql = "datetime('now', '-30 days')";
    let customStart: string | null = null;
    let customEnd: string | null = null;

    if (range === 'today') startDateSql = "date('now')";
    else if (range === '7d') startDateSql = "datetime('now', '-7 days')";
    else if (range === 'month') startDateSql = "date('now', 'start of month')";
    else if (range === 'year') startDateSql = "date('now', 'start of year')";
    else if (range === 'custom' && start) {
      customStart = start;
      customEnd = end || new Date().toISOString().slice(0, 10);
    }

    const dateFilter = customStart
      ? 'date(created_at) >= ? AND date(created_at) <= ?'
      : `created_at >= ${startDateSql}`;
    const dateParams = customStart ? [customStart, customEnd] : [];

    const totalProducts = (db.prepare("SELECT COUNT(*) as cnt FROM products WHERE status != 'archived'").get() as any).cnt;
    const totalCustomers = (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'customer'").get() as any).cnt;
    const orderAgg = db.prepare(`
      SELECT COUNT(*) as total_orders,
             SUM(CASE WHEN order_status = 'pending' THEN 1 ELSE 0 END) as pending_orders,
             SUM(CASE WHEN order_status IN ('completed', 'delivered', 'shipped', 'confirmed') THEN 1 ELSE 0 END) as completed_orders,
             COALESCE(SUM(CASE WHEN order_status != 'cancelled' AND order_status != 'refunded' THEN total_cents ELSE 0 END), 0) as total_revenue_cents
      FROM orders
      WHERE ${dateFilter}
    `).get(...dateParams) as any;

    const totalUnits = db.prepare(`
      SELECT COALESCE(SUM(oi.quantity), 0) as total_sales
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.order_status NOT IN ('cancelled', 'refunded') AND ${dateFilter.replace(/created_at/g, 'o.created_at')}
    `).get(...dateParams) as any;

    const bestSellers = db.prepare(`
      SELECT p.id, p.name, p.slug, p.design_name, p.sales_count, p.price_cents, p.sale_price_cents,
             (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_main DESC LIMIT 1) as image_url
      FROM products p
      ORDER BY p.sales_count DESC
      LIMIT 5
    `).all();

    const recentOrders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 8').all();
    const lowStock = db.prepare(`
      SELECT pv.id as variant_id, pv.product_id, pv.size_code, pv.color_name, pv.sku, pv.stock_qty, p.name as product_name
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      WHERE pv.available = 1 AND pv.stock_qty <= 5 AND p.status != 'archived'
      ORDER BY pv.stock_qty ASC
      LIMIT 15
    `).all();

    const series = db.prepare(`
      SELECT date(created_at) as day,
             COUNT(*) as orders,
             COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled', 'refunded') THEN total_cents ELSE 0 END), 0) as revenue_cents
      FROM orders
      WHERE ${dateFilter}
      GROUP BY date(created_at)
      ORDER BY day ASC
    `).all(...dateParams);

    res.json({
      kpis: {
        totalProducts,
        totalOrders: orderAgg.total_orders || 0,
        totalSales: totalUnits.total_sales || 0,
        totalCustomers,
        pendingOrders: orderAgg.pending_orders || 0,
        completedOrders: orderAgg.completed_orders || 0,
        totalRevenueCents: orderAgg.total_revenue_cents || 0,
      },
      bestSellers,
      recentOrders,
      lowStock,
      chartSeries: series,
    });
  });

  // Admin Image Upload (validates magic bytes & confines path)
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const { filename = 'upload.png', dataBase64 } = req.body || {};
    if (!dataBase64 || typeof dataBase64 !== 'string') {
      return res.status(400).json({ error: 'Missing image data.' });
    }
    const match = dataBase64.match(/^data:(image\/(png|jpeg|jpg|webp));base64,(.+)$/i);
    if (!match) {
      return res.status(400).json({ error: 'Only PNG, JPEG, and WebP images are supported.' });
    }
    const rawBuf = Buffer.from(match[3], 'base64');
    if (rawBuf.length > 5 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image must be 5 MB or smaller.' });
    }

    // Verify magic bytes
    const isPng = rawBuf[0] === 0x89 && rawBuf[1] === 0x50 && rawBuf[2] === 0x4e && rawBuf[3] === 0x47;
    const isJpg = rawBuf[0] === 0xff && rawBuf[1] === 0xd8 && rawBuf[2] === 0xff;
    const isWebp = rawBuf.slice(0, 4).toString('ascii') === 'RIFF' && rawBuf.slice(8, 12).toString('ascii') === 'WEBP';
    if (!isPng && !isJpg && !isWebp) {
      return res.status(400).json({ error: 'Invalid image file signature.' });
    }

    const ext = isPng ? 'png' : isWebp ? 'webp' : 'jpg';
    const safeSlug = path.basename(filename, path.extname(filename)).replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || 'tee';
    const outName = `${safeSlug}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const destPath = path.resolve(UPLOADS_DIR, outName);
    if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload destination.' });
    }

    fs.writeFileSync(destPath, rawBuf);
    res.status(201).json({ url: `/uploads/${outName}` });
  });

  // Admin Products CRUD
  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    const rows = db.prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ORDER BY p.id DESC
    `).all();
    res.json({ products: hydrateProducts(rows) });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const p = req.body || {};
    if (!p.name?.trim() || !p.slug?.trim() || !p.sku?.trim() || !p.category_id || !p.design_name?.trim()) {
      return res.status(400).json({ error: 'Name, slug, SKU, category, and design name are required.' });
    }
    try {
      const productId = runTransaction(() => {
        const info = db.prepare(`
          INSERT INTO products (
            name, slug, sku, category_id, product_type, age_group, design_name, artwork_key, short_description, description,
            tags, keywords, price_cents, sale_price_cents, material, print_type, status,
            featured, best_seller, new_arrival, trending, seo_title, seo_description
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          p.name.trim(),
          p.slug.trim().toLowerCase(),
          p.sku.trim().toUpperCase(),
          Number(p.category_id),
          p.product_type || 'tshirt',
          p.age_group || 'all-ages',
          p.design_name.trim(),
          p.artwork_key || 'echo-sphere',
          p.short_description || '',
          p.description || '',
          p.tags || '',
          p.keywords || '',
          Number(p.price_cents) || 4500,
          p.sale_price_cents ? Number(p.sale_price_cents) : null,
          p.material || '100% Combed Ring-Spun Organic Cotton (240 GSM)',
          p.print_type || 'Water-Based Eco Screen Print',
          p.status || 'published',
          p.featured ? 1 : 0,
          p.best_seller ? 1 : 0,
          p.new_arrival ? 1 : 0,
          p.trending ? 1 : 0,
          p.seo_title || `${p.name.trim()} | DesignSphere`,
          p.seo_description || p.short_description || ''
        );
        const id = Number(info.lastInsertRowid);

        if (Array.isArray(p.images)) {
          const insImg = db.prepare('INSERT INTO product_images (product_id, url, alt_text, view_type, color_name, sort_order, is_main) VALUES (?, ?, ?, ?, ?, ?, ?)');
          p.images.forEach((img: any, idx: number) => {
            if (img.url) insImg.run(id, img.url, img.alt_text || p.name, img.view_type || 'front', img.color_name || '', idx, img.is_main ? 1 : 0);
          });
        }

        if (Array.isArray(p.variants)) {
          const insVar = db.prepare('INSERT INTO product_variants (product_id, size_code, color_name, sku, stock_qty, available) VALUES (?, ?, ?, ?, ?, ?)');
          p.variants.forEach((v: any) => {
            insVar.run(id, v.size_code, v.color_name, v.sku || `${p.sku}-${v.color_name}-${v.size_code}`, Number(v.stock_qty) || 0, v.available === false ? 0 : 1);
          });
        }
        return id;
      });
      const row = db.prepare('SELECT p.*, c.name as category_name, c.slug as category_slug FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?').get(productId);
      res.status(201).json({ product: hydrateProducts([row])[0] });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Unable to create product' });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const productId = Number(req.params.id);
    const p = req.body || {};
    try {
      runTransaction(() => {
        db.prepare(`
          UPDATE products SET
            name = ?, slug = ?, sku = ?, category_id = ?, product_type = ?, age_group = ?, design_name = ?, artwork_key = ?,
            short_description = ?, description = ?, tags = ?, keywords = ?,
            price_cents = ?, sale_price_cents = ?, material = ?, print_type = ?, status = ?,
            featured = ?, best_seller = ?, new_arrival = ?, trending = ?,
            seo_title = ?, seo_description = ?, updated_at = datetime('now')
          WHERE id = ?
        `).run(
          p.name.trim(),
          p.slug.trim().toLowerCase(),
          p.sku.trim().toUpperCase(),
          Number(p.category_id),
          p.product_type || 'tshirt',
          p.age_group || 'all-ages',
          p.design_name.trim(),
          p.artwork_key || 'echo-sphere',
          p.short_description || '',
          p.description || '',
          p.tags || '',
          p.keywords || '',
          Number(p.price_cents) || 4500,
          p.sale_price_cents ? Number(p.sale_price_cents) : null,
          p.material || '',
          p.print_type || '',
          p.status || 'published',
          p.featured ? 1 : 0,
          p.best_seller ? 1 : 0,
          p.new_arrival ? 1 : 0,
          p.trending ? 1 : 0,
          p.seo_title || '',
          p.seo_description || '',
          productId
        );

        if (Array.isArray(p.images)) {
          db.prepare('DELETE FROM product_images WHERE product_id = ?').run(productId);
          const insImg = db.prepare('INSERT INTO product_images (product_id, url, alt_text, view_type, color_name, sort_order, is_main) VALUES (?, ?, ?, ?, ?, ?, ?)');
          p.images.forEach((img: any, idx: number) => {
            if (img.url) insImg.run(productId, img.url, img.alt_text || p.name, img.view_type || 'front', img.color_name || '', idx, img.is_main ? 1 : 0);
          });
        }

        if (Array.isArray(p.variants)) {
          for (const v of p.variants) {
            db.prepare(`
              INSERT INTO product_variants (product_id, size_code, color_name, sku, stock_qty, available)
              VALUES (?, ?, ?, ?, ?, ?)
              ON CONFLICT(product_id, size_code, color_name) DO UPDATE SET
                sku = excluded.sku,
                stock_qty = excluded.stock_qty,
                available = excluded.available
            `).run(productId, v.size_code, v.color_name, v.sku || `${p.sku}-${v.color_name}-${v.size_code}`, Number(v.stock_qty) || 0, v.available === false ? 0 : 1);
          }
        }
      });
      const row = db.prepare('SELECT p.*, c.name as category_name, c.slug as category_slug FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?').get(productId);
      res.json({ product: hydrateProducts([row])[0] });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Unable to update product' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM products WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // Inventory Management
  app.get('/api/admin/inventory', requireAdmin, (_req, res) => {
    const rows = db.prepare(`
      SELECT pv.*, p.name as product_name, p.sku as product_sku, p.status as product_status
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      ORDER BY pv.stock_qty ASC, p.name ASC
    `).all();
    const history = db.prepare(`
      SELECT ih.*, p.name as product_name, pv.size_code, pv.color_name
      FROM inventory_history ih
      JOIN products p ON p.id = ih.product_id
      JOIN product_variants pv ON pv.id = ih.variant_id
      ORDER BY ih.created_at DESC, ih.id DESC
      LIMIT 60
    `).all();
    res.json({ variants: rows.map((r: any) => ({ ...r, available: Boolean(r.available) })), history });
  });

  app.post('/api/admin/inventory/adjust', requireAdmin, (req, res) => {
    const { variant_id, new_qty, available, reason = 'manual_adjustment' } = req.body || {};
    const v = db.prepare('SELECT * FROM product_variants WHERE id = ?').get(Number(variant_id)) as any;
    if (!v) return res.status(404).json({ error: 'Variant not found' });

    const nextQty = Math.max(0, Number(new_qty));
    const delta = nextQty - v.stock_qty;
    runTransaction(() => {
      db.prepare('UPDATE product_variants SET stock_qty = ?, available = ? WHERE id = ?').run(nextQty, available === false ? 0 : 1, v.id);
      if (delta !== 0) {
        db.prepare(`
          INSERT INTO inventory_history (variant_id, product_id, delta, previous_qty, new_qty, reason, created_by)
          VALUES (?, ?, ?, ?, ?, ?, 'Hasan30')
        `).run(v.id, v.product_id, delta, v.stock_qty, nextQty, reason);
      }
    });
    res.json({ ok: true });
  });

  // Categories CRUD
  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const { name, slug, description = '', featured = false, image_url = '' } = req.body || {};
    if (!name?.trim() || !slug?.trim()) return res.status(400).json({ error: 'Name and slug are required.' });
    const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM categories').get() as any).m;
    const info = db.prepare('INSERT INTO categories (name, slug, description, sort_order, featured, image_url) VALUES (?, ?, ?, ?, ?, ?)').run(
      name.trim(),
      slug.trim().toLowerCase(),
      description,
      maxOrder + 1,
      featured ? 1 : 0,
      image_url
    );
    res.status(201).json({ category: db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(info.lastInsertRowid)) });
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const { name, slug, description = '', featured = false, sort_order = 0, image_url = '' } = req.body || {};
    db.prepare('UPDATE categories SET name = ?, slug = ?, description = ?, featured = ?, sort_order = ?, image_url = ? WHERE id = ?').run(
      name.trim(),
      slug.trim().toLowerCase(),
      description,
      featured ? 1 : 0,
      Number(sort_order),
      image_url,
      Number(req.params.id)
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const used = (db.prepare('SELECT COUNT(*) as cnt FROM products WHERE category_id = ?').get(id) as any).cnt;
    if (used > 0) return res.status(400).json({ error: `Cannot delete category with ${used} assigned products.` });
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.post('/api/admin/categories/reorder', requireAdmin, (req, res) => {
    const { orderedIds } = req.body || {};
    if (!Array.isArray(orderedIds)) return res.status(400).json({ error: 'orderedIds array required' });
    runTransaction(() => {
      const upd = db.prepare('UPDATE categories SET sort_order = ? WHERE id = ?');
      orderedIds.forEach((id: number, idx: number) => upd.run(idx + 1, Number(id)));
    });
    res.json({ ok: true });
  });

  // Colors Management
  app.post('/api/admin/colors', requireAdmin, (req, res) => {
    const { name, hex_code } = req.body || {};
    if (!name?.trim() || !/^#[0-9A-Fa-f]{6}$/.test(hex_code || '')) {
      return res.status(400).json({ error: 'Valid color name and 6-digit hex code required.' });
    }
    const maxSort = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM colors').get() as any).m;
    const info = db.prepare('INSERT INTO colors (name, hex_code, sort_order) VALUES (?, ?, ?)').run(name.trim(), hex_code, maxSort + 1);
    res.status(201).json({ color: db.prepare('SELECT * FROM colors WHERE id = ?').get(Number(info.lastInsertRowid)) });
  });

  // Orders Management
  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as any[];
    res.json({
      orders: orders.map((o) => ({
        ...o,
        items: db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id),
      })),
    });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const orderId = Number(req.params.id);
    const { order_status, shipment_status, payment_status, shipping_carrier, tracking_number } = req.body || {};
    const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
    if (!existing) return res.status(404).json({ error: 'Order not found' });

    runTransaction(() => {
      db.prepare(`
        UPDATE orders SET
          order_status = COALESCE(?, order_status),
          shipment_status = COALESCE(?, shipment_status),
          payment_status = COALESCE(?, payment_status),
          shipping_carrier = COALESCE(?, shipping_carrier),
          tracking_number = COALESCE(?, tracking_number),
          updated_at = datetime('now')
        WHERE id = ?
      `).run(
        order_status ?? null,
        shipment_status ?? null,
        payment_status ?? null,
        shipping_carrier ?? null,
        tracking_number ?? null,
        orderId
      );

      if ((order_status === 'cancelled' || order_status === 'refunded') && !['cancelled', 'refunded'].includes(existing.order_status)) {
        restoreOrderStock(orderId, `admin_${order_status}`, 'Hasan30');
      }
    });

    res.json({ ok: true });
  });

  // Coupons CRUD
  app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all() as any[];
    res.json({ coupons: rows.map((c) => ({ ...c, active: Boolean(c.active) })) });
  });

  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const { code, discount_type, discount_value = 0, min_order_cents = 0, max_uses = null, per_customer_limit = 1, expires_at = null, active = true } = req.body || {};
    if (!code?.trim() || !['percentage', 'fixed', 'free_shipping'].includes(discount_type)) {
      return res.status(400).json({ error: 'Valid coupon code and discount type required.' });
    }
    const info = db.prepare(`
      INSERT INTO coupons (code, discount_type, discount_value, min_order_cents, max_uses, per_customer_limit, expires_at, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(code.trim().toUpperCase(), discount_type, Number(discount_value) || 0, Number(min_order_cents) || 0, max_uses ? Number(max_uses) : null, Number(per_customer_limit) || 1, expires_at || null, active ? 1 : 0);
    res.status(201).json({ coupon: db.prepare('SELECT * FROM coupons WHERE id = ?').get(Number(info.lastInsertRowid)) });
  });

  app.patch('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    db.prepare('UPDATE coupons SET active = ? WHERE id = ?').run(req.body?.active ? 1 : 0, Number(req.params.id));
    res.json({ ok: true });
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM coupons WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // Shipping Zones CRUD
  app.get('/api/admin/shipping-zones', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM shipping_zones ORDER BY id ASC').all() as any[];
    res.json({ zones: rows.map((z) => ({ ...z, active: Boolean(z.active) })) });
  });

  app.put('/api/admin/shipping-zones/:id', requireAdmin, (req, res) => {
    const z = req.body || {};
    db.prepare(`
      UPDATE shipping_zones SET
        name = ?, countries_csv = ?, standard_rate_cents = ?, express_rate_cents = ?,
        free_shipping_threshold_cents = ?, est_standard_days = ?, est_express_days = ?, active = ?
      WHERE id = ?
    `).run(z.name, z.countries_csv, Number(z.standard_rate_cents), Number(z.express_rate_cents), Number(z.free_shipping_threshold_cents), z.est_standard_days, z.est_express_days, z.active ? 1 : 0, Number(req.params.id));
    res.json({ ok: true });
  });

  app.post('/api/admin/shipping-zones', requireAdmin, (req, res) => {
    const z = req.body || {};
    const info = db.prepare(`
      INSERT INTO shipping_zones (name, countries_csv, standard_rate_cents, express_rate_cents, free_shipping_threshold_cents, est_standard_days, est_express_days, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `).run(z.name, z.countries_csv, Number(z.standard_rate_cents) || 1200, Number(z.express_rate_cents) || 2800, Number(z.free_shipping_threshold_cents) || 10000, z.est_standard_days || '5-9 business days', z.est_express_days || '2-4 business days');
    res.status(201).json({ zone: db.prepare('SELECT * FROM shipping_zones WHERE id = ?').get(Number(info.lastInsertRowid)) });
  });

  // Reviews Moderation
  app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
    const rows = db.prepare(`
      SELECT r.*, p.name as product_name
      FROM reviews r
      JOIN products p ON p.id = r.product_id
      ORDER BY r.created_at DESC
    `).all() as any[];
    res.json({ reviews: rows.map((r) => ({ ...r, verified_purchase: Boolean(r.verified_purchase), approved: Boolean(r.approved) })) });
  });

  app.patch('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    db.prepare('UPDATE reviews SET approved = ? WHERE id = ?').run(req.body?.approved ? 1 : 0, Number(req.params.id));
    res.json({ ok: true });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM reviews WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // CMS & Store Settings
  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    res.json({ settings: getSettingsMap() });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const updates = req.body || {};
    runTransaction(() => {
      const stmt = db.prepare(`
        INSERT INTO store_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
      `);
      for (const [k, v] of Object.entries(updates)) {
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          stmt.run(k, String(v));
        }
      }
    });
    res.json({ settings: getSettingsMap() });
  });

  // Messages & Newsletter Subscribers
  app.get('/api/admin/messages', requireAdmin, (_req, res) => {
    res.json({
      messages: db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC').all(),
      subscribers: db.prepare('SELECT * FROM newsletter_subscribers ORDER BY created_at DESC').all(),
    });
  });

  app.patch('/api/admin/messages/:id', requireAdmin, (req, res) => {
    db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(req.body?.status || 'read', Number(req.params.id));
    res.json({ ok: true });
  });
}
