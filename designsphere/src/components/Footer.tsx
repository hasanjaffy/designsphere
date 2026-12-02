import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { navigate, settings, categories, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'Subscribed to DesignSphere.', 'success');
        setEmail('');
      } else {
        showToast(data.error || 'Please enter a valid email.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#141413] text-[#FAF9F6] border-t border-[#262624]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-[#2C2C29]">
          {/* Brand & Newsletter */}
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-2xl font-bold tracking-tight text-white cursor-pointer"
            >
              Design<span className="text-[#E86044]">Sphere</span>
            </button>
            <p className="text-sm text-[#B8B4AC] leading-relaxed max-w-sm">
              Art That Speaks. Style That Moves. Original graphic T-shirts designed for individuality, creativity, and global expression.
            </p>
            <form onSubmit={handleSubscribe} className="pt-2 space-y-2 max-w-sm">
              <label className="block text-xs uppercase tracking-widest text-[#9E9A92]">
                Studio Newsletter
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 h-10 px-3 bg-[#1E1E1C] border border-[#353531] text-sm text-white placeholder:text-[#7D7971] focus:outline-none focus:border-white"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 px-4 bg-[#C8432B] text-white text-xs font-semibold tracking-wide hover:bg-[#DF5339] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {submitting ? 'Joining...' : 'Subscribe'}
                </button>
              </div>
            </form>
          </div>

          {/* Shop */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs uppercase tracking-widest text-[#9E9A92] font-semibold">Shop</h3>
            <ul className="space-y-2 text-sm text-[#D6D2CA]">
              <li>
                <button type="button" onClick={() => navigate('/shop')} className="hover:text-white cursor-pointer">
                  Shop All Tees
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/shop?filter=new-arrivals')}
                  className="hover:text-white cursor-pointer"
                >
                  New Arrivals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/shop?filter=best-sellers')}
                  className="hover:text-white cursor-pointer"
                >
                  Best Sellers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/wishlist')}
                  className="hover:text-white cursor-pointer"
                >
                  Saved Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/order/track')}
                  className="hover:text-white cursor-pointer"
                >
                  Track Order
                </button>
              </li>
            </ul>
          </div>

          {/* Collections */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs uppercase tracking-widest text-[#9E9A92] font-semibold">Collections</h3>
            <ul className="space-y-2 text-sm text-[#D6D2CA]">
              {categories.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/collections/${c.slug}`)}
                    className="hover:text-white cursor-pointer text-left"
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Studio & Support */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs uppercase tracking-widest text-[#9E9A92] font-semibold">Studio</h3>
            <ul className="space-y-2 text-sm text-[#D6D2CA]">
              <li>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-white cursor-pointer">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/contact')} className="hover:text-white cursor-pointer">
                  Contact
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/faq')} className="hover:text-white cursor-pointer">
                  FAQ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/account')}
                  className="hover:text-white cursor-pointer"
                >
                  Customer Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="hover:text-white cursor-pointer text-[#E86044] font-medium"
                >
                  Admin Panel Login
                </button>
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs uppercase tracking-widest text-[#9E9A92] font-semibold">Policies</h3>
            <ul className="space-y-2 text-sm text-[#D6D2CA]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/policy/shipping')}
                  className="hover:text-white cursor-pointer"
                >
                  Shipping Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/policy/returns')}
                  className="hover:text-white cursor-pointer"
                >
                  Return Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/policy/privacy')}
                  className="hover:text-white cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/policy/terms')}
                  className="hover:text-white cursor-pointer"
                >
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Accepted Global & US Payments + Legal */}
        <div className="pt-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-[#9E9A92]">
          <div className="space-y-1">
            <p>© {new Date().getFullYear()} DesignSphere Studio. All rights reserved. Prices in USD ($).</p>
            <p className="text-[11px] text-[#7D7971]">
              Accepted Payments: Visa · Mastercard · American Express · Discover · PayPal · Apple Pay · Google Pay · Klarna
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            {settings.social_instagram && (
              <a href={settings.social_instagram} target="_blank" rel="noreferrer" className="hover:text-white">
                Instagram
              </a>
            )}
            {settings.social_tiktok && (
              <a href={settings.social_tiktok} target="_blank" rel="noreferrer" className="hover:text-white">
                TikTok
              </a>
            )}
            {settings.social_pinterest && (
              <a href={settings.social_pinterest} target="_blank" rel="noreferrer" className="hover:text-white">
                Pinterest
              </a>
            )}
            {settings.social_x && (
              <a href={settings.social_x} target="_blank" rel="noreferrer" className="hover:text-white">
                X
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
