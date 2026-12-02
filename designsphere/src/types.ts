export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  featured: boolean;
  image_url: string;
  product_count?: number;
}

export interface ProductImage {
  id: number;
  product_id: number;
  url: string;
  alt_text: string;
  view_type: 'front' | 'back' | 'closeup' | 'lifestyle';
  color_name: string;
  sort_order: number;
  is_main: boolean;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  size_code: string;
  color_name: string;
  hex_code?: string;
  sku: string;
  stock_qty: number;
  available: boolean;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  sku: string;
  category_id: number;
  category_name?: string;
  category_slug?: string;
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
  status: 'published' | 'draft' | 'out_of_stock' | 'archived';
  featured: boolean;
  best_seller: boolean;
  new_arrival: boolean;
  trending: boolean;
  seo_title: string;
  seo_description: string;
  sales_count: number;
  created_at: string;
  updated_at: string;
  images: ProductImage[];
  variants: ProductVariant[];
  avg_rating?: number;
  review_count?: number;
}

export interface ColorOption {
  id: number;
  name: string;
  hex_code: string;
  sort_order: number;
}

export interface SizeOption {
  id: number;
  code: string;
  sort_order: number;
}

export interface CartItem {
  id?: number;
  product_id: number;
  variant_id: number;
  product_name: string;
  product_slug: string;
  product_type?: 'tshirt' | 'cap' | 'mug' | 'pillow';
  design_name: string;
  artwork_key: string;
  size_code: string;
  color_name: string;
  hex_code: string;
  unit_price_cents: number;
  original_price_cents: number;
  quantity: number;
  max_stock: number;
  image_url: string;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: 'customer' | 'admin';
  email_verified: boolean;
  created_at: string;
}

export interface Address {
  id: number;
  user_id: number;
  label: string;
  full_name: string;
  country: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  phone: string;
  is_default: boolean;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  variant_id: number;
  product_name: string;
  design_name: string;
  size_code: string;
  color_name: string;
  unit_price_cents: number;
  quantity: number;
  image_url: string;
}

export interface Order {
  id: number;
  order_number: string;
  user_id: number | null;
  guest_email: string;
  full_name: string;
  country: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  phone: string;
  shipping_method: string;
  shipping_carrier: string;
  tracking_number: string;
  shipment_status: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  subtotal_cents: number;
  discount_cents: number;
  shipping_cents: number;
  tax_cents: number;
  total_cents: number;
  coupon_code: string | null;
  order_notes: string;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface Review {
  id: number;
  product_id: number;
  product_name?: string;
  user_id: number | null;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  verified_purchase: boolean;
  approved: boolean;
  created_at: string;
}

export interface Coupon {
  id: number;
  code: string;
  discount_type: 'percentage' | 'fixed' | 'free_shipping';
  discount_value: number;
  min_order_cents: number;
  max_uses: number | null;
  used_count: number;
  per_customer_limit: number;
  expires_at: string | null;
  active: boolean;
  created_at: string;
}

export interface ShippingZone {
  id: number;
  name: string;
  countries_csv: string;
  standard_rate_cents: number;
  express_rate_cents: number;
  free_shipping_threshold_cents: number;
  est_standard_days: string;
  est_express_days: string;
  active: boolean;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface StoreSettings {
  announcement_text: string;
  announcement_active: string;
  hero_headline: string;
  hero_subheadline: string;
  hero_image: string;
  spotlight_slug: string;
  brand_story_headline: string;
  brand_story_body: string;
  brand_story_image: string;
  about_headline: string;
  about_body: string;
  contact_email: string;
  contact_phone: string;
  contact_address: string;
  social_instagram: string;
  social_tiktok: string;
  social_pinterest: string;
  social_x: string;
  shipping_policy: string;
  return_policy: string;
  privacy_policy: string;
  terms_of_service: string;
  faqs_json: string;
  cod_enabled: string;
  bank_transfer_enabled: string;
  sandbox_payments_enabled?: string;
  tax_rate_percent: string;
}
