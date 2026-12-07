/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { ToastContainer } from './components/ToastContainer';
import { MarketplaceProvider } from './context/MarketplaceContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function AdminPortalRoot() {
  useEffect(() => {
    document.title = 'Admin Dashboard — Ibn rashidy | Ibnstore';
  }, []);

  return (
    <>
      <AdminDashboardPage />
      <ToastContainer />
    </>
  );
}

export default function AdminApp() {
  return (
    <MarketplaceProvider portalMode="admin">
      <AdminPortalRoot />
    </MarketplaceProvider>
  );
}
