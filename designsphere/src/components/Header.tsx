import React, { useState, useEffect } from 'react';
import { Search, User, Heart, ShoppingBag, Menu, X, Shield } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Header() {
  const {
    currentPath,
    navigate,
    settings,
    cart,
    setCartOpen,
    wishlistIds,
    customerUser,
    adminToken,
    searchOpen,
    setSearchOpen,
  } = useStore();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [currentPath]);

  const totalBagCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const showAnnouncement = settings.announcement_active === 'true' && !bannerDismissed && settings.announcement_text;

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Shop All', to: '/shop' },
    { label: 'Caps & Hats', to: '/shop?type=cap' },
    { label: 'Mugs & Cups', to: '/shop?type=mug' },
    { label: 'Throw Pillows', to: '/shop?type=pillow' },
    { label: 'Collections', to: '/shop?view=collections' },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <div className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E6E2DA]">
      {/* Dismissible Announcement Bar */}
      {showAnnouncement && (
        <div className="bg-[#141413] text-[#FAF9F6] h-8 px-4 flex items-center justify-center relative text-[11px] tracking-[0.12em] uppercase">
          <p className="truncate pr-8 text-center font-medium">{settings.announcement_text}</p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#A6A39D] hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Single-Row Header */}
      <header className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Brand Zone */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 -ml-2 text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#141413] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Design<span className="text-[#C8432B]">Sphere</span>
          </button>
        </div>

        {/* Center Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#4A4843]" aria-label="Main navigation">
          {navLinks.map((link) => {
            const active = currentPath === link.to;
            return (
              <button
                key={link.label}
                type="button"
                onClick={() => navigate(link.to)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-[#141413] ${
                  active ? 'text-[#C8432B] font-semibold underline underline-offset-8 decoration-2' : ''
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(!searchOpen)}
            aria-label="Search designs"
            className="h-10 px-2.5 flex items-center gap-1.5 text-sm text-[#141413] hover:bg-[#F3F1EC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4" />
            <span className="hidden xl:inline text-xs font-medium">Search</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/account')}
            aria-label="Customer account"
            className="h-10 px-2.5 flex items-center gap-1.5 text-sm text-[#141413] hover:bg-[#F3F1EC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <User className="w-4 h-4" />
            <span className="hidden xl:inline text-xs font-medium truncate max-w-[90px]">
              {customerUser ? customerUser.full_name.split(' ')[0] : 'Account'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/admin')}
            aria-label="Admin login"
            className={`h-10 px-2.5 flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
              currentPath.startsWith('/admin') || adminToken
                ? 'border-[#C8432B] text-[#C8432B] bg-white'
                : 'border-[#E6E2DA] text-[#4A4843] hover:text-[#141413] hover:border-[#141413]'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Admin</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/wishlist')}
            aria-label="Wishlist"
            className="h-10 px-2 flex items-center gap-1 text-sm text-[#141413] hover:bg-[#F3F1EC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Heart className="w-4 h-4" />
            <span className="text-xs font-mono tabular-nums">{wishlistIds.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Open shopping bag"
            className="h-10 px-3 bg-[#141413] hover:bg-[#C8432B] text-[#FAF9F6] flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bag</span>
            <span className="font-mono tabular-nums">({totalBagCount})</span>
          </button>
        </div>
      </header>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#E6E2DA] bg-white px-4 sm:px-6 lg:px-10 py-3">
          <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto flex items-center gap-3">
            <Search className="w-4 h-4 text-[#6E6B65] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tees, caps, mugs, pillows, kids, retro..."
              className="flex-1 bg-transparent text-sm text-[#141413] placeholder:text-[#8E8A82] focus:outline-none py-1.5"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="p-1.5 text-[#6E6B65] hover:text-[#141413] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-[#FAF9F6] h-full p-6 flex flex-col justify-between border-r border-[#E6E2DA] z-10">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#E6E2DA]">
                <span className="font-display text-xl font-bold text-[#141413]">
                  Design<span className="text-[#C8432B]">Sphere</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="p-2 text-[#141413] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-6 flex flex-col gap-1">
                {navLinks.map((link) => (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => {
                      navigate(link.to);
                      setMobileMenuOpen(false);
                    }}
                    className="text-left py-3 px-2 text-base font-medium text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
                  >
                    {link.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    navigate('/contact');
                    setMobileMenuOpen(false);
                  }}
                  className="text-left py-3 px-2 text-base font-medium text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
                >
                  Contact
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/faq');
                    setMobileMenuOpen(false);
                  }}
                  className="text-left py-3 px-2 text-base font-medium text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
                >
                  FAQ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/admin');
                    setMobileMenuOpen(false);
                  }}
                  className="text-left py-3 px-2 text-base font-semibold text-[#C8432B] hover:bg-[#F3F1EC] cursor-pointer"
                >
                  Admin Panel Login
                </button>
              </nav>
            </div>
            <div className="pt-6 border-t border-[#E6E2DA] flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  navigate('/account');
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 bg-[#141413] text-[#FAF9F6] text-sm font-medium cursor-pointer"
              >
                {customerUser ? `Account (${customerUser.full_name.split(' ')[0]})` : 'Sign In / Register'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
