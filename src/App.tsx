/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { AccountSettingsModal } from './components/AccountSettingsModal';
import { AdminDirectChatModal } from './components/AdminDirectChatModal';
import { Navbar } from './components/Navbar';
import { ToastContainer } from './components/ToastContainer';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { BrowsePage } from './pages/BrowsePage';
import { CreatorProfilePage } from './pages/CreatorProfilePage';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  ContactPage,
  FaqPage,
  PrivacyPage,
  TermsPage,
  UpdatesPage,
} from './pages/InfoPages';
import { LibraryPage } from './pages/LibraryPage';
import { MorePage } from './pages/MorePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProfilePage } from './pages/ProfilePage';
import { SellerStudioPage } from './pages/SellerStudioPage';

function AppRoutes() {
  const { currentPath } = useMarketplace();
  const pathname = currentPath.split('?')[0];
  const isAdminPortal =
    pathname === '/' ||
    pathname === '' ||
    pathname === '/admin' ||
    pathname === '/admin.html' ||
    pathname.startsWith('/admin/');

  useEffect(() => {
    if (isAdminPortal) {
      document.title = 'Admin Dashboard — Ibn rashidy | Ibnstore';
    } else if (pathname === '/store') {
      document.title = 'Buy & Sell Digital Products in East Africa | Ibnstore';
    } else if (pathname === '/browse') {
      document.title = 'Browse Digital Products & Services | Ibnstore';
    } else if (pathname === '/more') {
      document.title = 'More, Support & Store Directory | Ibnstore';
    } else if (pathname === '/updates') {
      document.title = 'Creator Updates & Guides | Ibnstore';
    } else if (pathname === '/contact') {
      document.title = 'Contact Admin & Support | Ibnstore';
    } else if (pathname === '/faq') {
      document.title = 'FAQ — Help & Support | Ibnstore';
    } else if (pathname === '/about') {
      document.title = 'About Us — Ibnstore | Ibnstore';
    } else if (pathname === '/library') {
      document.title = 'My Library | Ibnstore';
    } else if (pathname === '/profile') {
      document.title = 'My Profile | Ibnstore';
    } else if (pathname === '/sell') {
      document.title = 'Creator Studio | Ibnstore';
    }
  }, [pathname, isAdminPortal]);

  if (isAdminPortal) {
    return (
      <>
        <AdminDashboardPage />
        <ToastContainer />
      </>
    );
  }

  let content: React.ReactNode;

  if (pathname === '/store') {
    content = <HomePage />;
  } else if (pathname === '/browse') {
    content = <BrowsePage />;
  } else if (pathname === '/more') {
    content = <MorePage />;
  } else if (pathname === '/updates') {
    content = <UpdatesPage />;
  } else if (pathname.startsWith('/product/')) {
    const id = decodeURIComponent(pathname.replace('/product/', ''));
    content = <ProductDetailPage productId={id} />;
  } else if (pathname.startsWith('/creator/')) {
    const handle = decodeURIComponent(pathname.replace('/creator/', ''));
    content = <CreatorProfilePage handle={handle} />;
  } else if (pathname === '/auth') {
    content = <AuthPage />;
  } else if (pathname === '/library') {
    content = <LibraryPage />;
  } else if (pathname === '/profile') {
    content = <ProfilePage />;
  } else if (pathname === '/sell') {
    content = <SellerStudioPage />;
  } else if (pathname === '/about') {
    content = <AboutPage />;
  } else if (pathname === '/contact') {
    content = <ContactPage />;
  } else if (pathname === '/faq') {
    content = <FaqPage />;
  } else if (pathname === '/terms') {
    content = <TermsPage />;
  } else if (pathname === '/privacy') {
    content = <PrivacyPage />;
  } else {
    content = <HomePage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F8] dark:bg-[#0B0F17] text-[#21252C] dark:text-[#F1F5F9]">
      <Navbar />
      <div className="flex-1 pb-20 md:pb-8">{content}</div>
      <AccountSettingsModal />
      <AdminDirectChatModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <MarketplaceProvider>
      <AppRoutes />
    </MarketplaceProvider>
  );
}
