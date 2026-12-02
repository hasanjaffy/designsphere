/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { QuickViewModal } from './components/QuickViewModal';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderPage } from './pages/OrderPage';
import { AccountPage, WishlistPage } from './pages/AccountPage';
import { AboutPage, ContactPage, FaqPage, PolicyPage } from './pages/InfoPages';
import { AdminPage } from './pages/AdminPage';

function AppShell() {
  const { currentPath } = useStore();
  const pathname = currentPath.split('?')[0].replace(/\/+$/, '') || '/';

  // Update document title & canonical URL per route
  useEffect(() => {
    let title = 'DesignSphere — Original Graphic T-Shirts & Streetwear Art';
    if (pathname.startsWith('/shop')) title = 'Shop Graphic T-Shirts | DesignSphere';
    else if (pathname.startsWith('/collections/')) title = 'Collections | DesignSphere';
    else if (pathname.startsWith('/product/')) title = 'Graphic Tee Details | DesignSphere';
    else if (pathname === '/about') title = 'About DesignSphere — Every Design Tells a Story';
    else if (pathname === '/contact') title = 'Contact Studio | DesignSphere';
    else if (pathname === '/faq') title = 'FAQ | DesignSphere';
    else if (pathname === '/checkout') title = 'Checkout | DesignSphere';
    else if (pathname === '/account') title = 'Customer Account | DesignSphere';
    else if (pathname === '/wishlist') title = 'Wishlist | DesignSphere';
    else if (pathname === '/admin') title = 'Admin Console | DesignSphere';
    document.title = title;

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = window.location.origin + pathname;
  }, [pathname]);

  const renderPage = () => {
    if (pathname === '/') return <HomePage />;
    if (pathname === '/shop') return <ShopPage />;
    if (pathname.startsWith('/collections/')) {
      const slug = decodeURIComponent(pathname.slice('/collections/'.length));
      return <ShopPage collectionSlug={slug} />;
    }
    if (pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(pathname.slice('/product/'.length));
      return <ProductDetailPage slug={slug} />;
    }
    if (pathname === '/checkout') return <CheckoutPage />;
    if (pathname.startsWith('/order/')) {
      const num = decodeURIComponent(pathname.slice('/order/'.length));
      return <OrderPage orderNumberParam={num} />;
    }
    if (pathname === '/account') return <AccountPage initialTab="orders" />;
    if (pathname === '/wishlist') return <WishlistPage />;
    if (pathname === '/about') return <AboutPage />;
    if (pathname === '/contact') return <ContactPage />;
    if (pathname === '/faq') return <FaqPage />;
    if (pathname === '/policy/shipping') return <PolicyPage type="shipping" />;
    if (pathname === '/policy/returns') return <PolicyPage type="returns" />;
    if (pathname === '/policy/privacy') return <PolicyPage type="privacy" />;
    if (pathname === '/policy/terms') return <PolicyPage type="terms" />;
    if (pathname === '/admin') return <AdminPage />;

    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141413]">
      <Header />
      <div className="flex-1">{renderPage()}</div>
      <Footer />
      <CartDrawer />
      <QuickViewModal />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
