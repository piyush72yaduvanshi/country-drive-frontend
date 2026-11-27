import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { WishlistProvider } from './context/WishlistContext';
import PageLoader from './components/common/PageLoader';

// Common Layout
import Navbar from './components/common/Navbar';
import { Home, Map, Car, Heart, User, Compass } from 'lucide-react';
import { useWishlist } from './context/WishlistContext';
import Footer from './components/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';

// Pages
import HomePage from './pages/HomePage';
import VehiclesPage from './pages/VehiclesPage';
import VehicleDetailPage from './pages/VehicleDetailPage';
import BookingPage from './pages/BookingPage';
import CheckoutPage from './pages/CheckoutPage';
import BookingSuccessPage from './pages/BookingSuccessPage';
import MyBookingsPage from './pages/MyBookingsPage';
import BookingDetailPage from './pages/BookingDetailPage';
import ProfilePage from './pages/ProfilePage';
import KycPage from './pages/KycPage';
import ActiveRentalPage from './pages/ActiveRentalPage';
import HowItWorksPage from './pages/HowItWorksPage';
import FaqPage from './pages/FaqPage';
import ContactPage from './pages/ContactPage';
import SubscriptionsPage from './pages/SubscriptionsPage';
import SupportPage from './pages/SupportPage';
import WishlistPage from './pages/WishlistPage';
import NotFoundPage from './pages/NotFoundPage';
import LegalPage from './pages/LegalPage';
import CookieConsent from './components/CookieConsent';

// Modals
import SearchModal from './components/SearchModal';
import AuthModal from './components/AuthModal';
import AppModal from './components/AppModal';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/**
 * Shows a brief page loader on every route change.
 * Hides after 400ms - enough to prevent content flash without blocking UX.
 */
function RouteLoader() {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 400);
    return () => clearTimeout(t);
  }, [pathname]);

  return visible ? <PageLoader /> : null;
}

function MainLayout() {
  const { authModalOpen, closeAuthModal } = useAuth();
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [appModalOpen, setAppModalOpen] = useState(false);
  const location = useLocation();
  const { count: wishlistCount } = useWishlist();
  const currentPath = location.pathname.replace(/\/+$/, '') || '/';
  const isProfileSection = currentPath === '/profile' && Boolean(new URLSearchParams(location.search).get('tab'));
  const showMobileBottomNav = !isProfileSection &&
    ['/', '/vehicles', '/my-bookings', '/wishlist', '/profile'].includes(currentPath);

  return (
    <div className={showMobileBottomNav ? 'app-root has-mobile-bottom-nav' : 'app-root'}>
      <ScrollToTop />
      <RouteLoader />

      {/* Global Navigation Header */}
      <Navbar
        onOpenSearch={() => setSearchModalOpen(true)}
      />
      <CookieConsent />

      {/* Page Content Router */}
      <main className="main-content-flow">
        <Routes>
          <Route path="/" element={<HomePage onOpenAppModal={() => setAppModalOpen(true)} />} />
          <Route path="/vehicles" element={<VehiclesPage />} />
          <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
          <Route path="/vehicles/:vehicleId" element={<VehicleDetailPage />} />
          <Route path="/booking/:vehicleId" element={<ProtectedRoute><BookingPage /></ProtectedRoute>} />
          <Route path="/booking" element={<ProtectedRoute><BookingPage /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><BookingPage /></ProtectedRoute>} />
          <Route path="/booking-success/:id" element={<ProtectedRoute><BookingSuccessPage /></ProtectedRoute>} />
          <Route path="/my-bookings" element={<ProtectedRoute><MyBookingsPage /></ProtectedRoute>} />
          <Route path="/my-bookings/:id" element={<ProtectedRoute><BookingDetailPage /></ProtectedRoute>} />
          <Route path="/active-rental/:id" element={<ProtectedRoute><ActiveRentalPage /></ProtectedRoute>} />
          <Route path="/subscriptions" element={<SubscriptionsPage />} />
          <Route path="/support" element={<ProtectedRoute><SupportPage /></ProtectedRoute>} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/kyc" element={<KycPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/faqs" element={<FaqPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/legal/:slug" element={<LegalPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      {showMobileBottomNav && <nav className="mobile-bottom-nav" aria-label="Quick navigation">
        {[
          { id: 'home', label: 'Home', path: '/', icon: Home },
          { id: 'explore', label: 'Explore', path: '/vehicles', icon: Compass },
          { id: 'bookings', label: 'Bookings', path: '/my-bookings', icon: Car },
          { id: 'saved', label: 'Saved', path: '/wishlist', icon: Heart },
          { id: 'profile', label: 'Profile', path: '/profile', icon: User },
        ].map(({ id, label, path, icon: Icon }) => {
          const active = currentPath === path;
          return (
            <Link
              key={label}
              to={path}
              className={`mobile-bottom-nav-item ${active ? 'active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <div className={`mobile-bottom-nav-icon-wrap wrap-${id} ${active ? 'active' : ''}`}>
                <Icon
                  size={19}
                  strokeWidth={active ? 2.4 : 1.9}
                  fill={label === 'Saved' && (active || wishlistCount > 0) ? 'currentColor' : 'none'}
                />
                {label === 'Saved' && wishlistCount > 0 && (
                  <span className="mobile-bottom-nav-badge">{wishlistCount}</span>
                )}
              </div>
              <span className="mobile-bottom-nav-label">{label}</span>
            </Link>
          );
        })}
      </nav>}

      {/* Global Footer */}
      <Footer />

      {/* Global Interactive Modals */}
      {searchModalOpen && (
        <SearchModal
          onClose={() => setSearchModalOpen(false)}
          onSelectVehicle={(v) => {
            setSearchModalOpen(false);
            window.location.href = `/vehicles?q=${encodeURIComponent(v.name || v.model || '')}`;
          }}
        />
      )}

      {authModalOpen && (
        <AuthModal onClose={closeAuthModal} />
      )}

      {appModalOpen && (
        <AppModal onClose={() => setAppModalOpen(false)} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <WishlistProvider>
            <MainLayout />
          </WishlistProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
