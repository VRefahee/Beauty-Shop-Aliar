import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useCartStore } from './store/useCartStore';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import MobileBottomNav from './components/layout/MobileBottomNav';
import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import ContactPage from './pages/ContactPage';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import PaymentResultPage from './pages/PaymentResultPage';
import PaymentTermsPage from './pages/PaymentTermsPage';
import ShippingTermsPage from './pages/ShippingTermsPage';
import ReturnPolicyPage from './pages/ReturnPolicyPage';

// Admin Components
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminRoute from './components/auth/AdminRoute';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminMediaPage from './pages/admin/AdminMediaPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function MainLayout() {
  const { pathname } = useLocation();
  const isAdminPath = pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F6] text-[#303030] selection:bg-[#EA3788] selection:text-white pb-24 lg:pb-0">
      {!isAdminPath && <Header />}
      <main className="flex-1">
        <Routes>
          {/* Public Store Pages */}
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/payment/callback" element={<PaymentResultPage />} />
          <Route path="/payment/result" element={<PaymentResultPage />} />
          <Route path="/order-tracking" element={<OrderTrackingPage />} />
          <Route path="/tracking" element={<OrderTrackingPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/payment-terms" element={<PaymentTermsPage />} />
          <Route path="/payment-methods" element={<PaymentTermsPage />} />
          <Route path="/shipping-terms" element={<ShippingTermsPage />} />
          <Route path="/shipping-methods" element={<ShippingTermsPage />} />
          <Route path="/return-policy" element={<ReturnPolicyPage />} />
          <Route path="/return-terms" element={<ReturnPolicyPage />} />
          <Route path="/login" element={<AuthPage />} />

          {/* Customer Profile & User Features */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Admin Panel Routes */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="media" element={<AdminMediaPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Routes>
      </main>
      {!isAdminPath && <Footer />}
      {!isAdminPath && <MobileBottomNav />}
    </div>
  );
}

export default function App() {
  useEffect(() => {
    useCartStore.getState().fetchShippingConfig();
  }, []);

  return (
    <Router>
      <ScrollToTop />
      <MainLayout />
    </Router>
  );
}
