import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useWishlist } from '../../context/WishlistContext';
import { bookingService } from '../../services/bookingService';
import { kycService } from '../../services/kycService';
import {
  User,
  Car,
  Heart,
  ShieldCheck,
  Phone,
  LogOut,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Mail,
  ArrowRight,
  Wallet
} from 'lucide-react';
import { walletService } from '../../services/walletService';

export const ACCOUNT_NAV_ITEMS = [
  { id: 'personal', label: 'Personal Details', art: '/countrydrive-art/account-personal.webp', path: '/profile?tab=personal', subtitle: 'Name, phone & email' },
  { id: 'wallet', label: 'My Wallet & Credits', art: '/countrydrive-art/account-wallet.webp', path: '/profile?tab=wallet', subtitle: 'Credits & refunds' },
  { id: 'subscription', label: 'My Subscription', art: '/countrydrive-art/account-subscription.webp', path: '/profile?tab=subscription', subtitle: 'Plan & benefits' },
  { id: 'bookings', label: 'My Bookings', art: '/countrydrive-art/account-bookings.webp', path: '/my-bookings', altPath: '/profile?tab=bookings', subtitle: 'Trips & rentals' },
  { id: 'saved', label: 'Saved Vehicles', art: '/countrydrive-art/account-saved.webp', path: '/profile?tab=saved', subtitle: 'Wishlisted rides' },
  { id: 'kyc', label: 'Driving License & KYC', art: '/countrydrive-art/account-kyc.webp', path: '/profile?tab=kyc', subtitle: 'Identity & DL status' },
  { id: 'emergency', label: 'Emergency Contacts', art: '/countrydrive-art/account-emergency.webp', path: '/profile?tab=emergency', subtitle: 'Next of kin contacts' },
  { id: 'security', label: 'Account Security', art: '/countrydrive-art/account-security.webp', path: '/profile?tab=security', subtitle: 'Password & security' },
  { id: 'preferences', label: 'Preferences & Alerts', art: '/countrydrive-art/account-preferences.webp', path: '/profile?tab=preferences', subtitle: 'Notifications & trip alerts' },
];

export default function AccountShell({ activeTab, onSelectTab, children }) {
  const { user, isAuthenticated, openAuthModal, logout } = useAuth();
  const { count: wishlistCount } = useWishlist();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [bookingCount, setBookingCount] = useState(0);
  const [kycStatus, setKycStatus] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);

  const currentNav = ACCOUNT_NAV_ITEMS.find((item) => item.id === activeTab);
  const isMobileMenu = !activeTab;

  const handleBackToMenu = () => {
    if (onSelectTab) {
      onSelectTab('');
    } else {
      navigate('/profile');
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;

    let isMounted = true;
    Promise.allSettled([
      bookingService.getBookings(),
      kycService.getStatus(),
      walletService.getWallet()
    ]).then(([bookingsRes, kycRes, walletRes]) => {
      if (!isMounted) return;
      if (bookingsRes.status === 'fulfilled') {
        const list = Array.isArray(bookingsRes.value) ? bookingsRes.value : (bookingsRes.value?.bookings || []);
        setBookingCount(list.length);
      }
      if (kycRes.status === 'fulfilled') {
        setKycStatus(kycRes.value);
      }
      if (walletRes.status === 'fulfilled' && walletRes.value) {
        setWalletBalance(Number(walletRes.value.balance ?? 0));
      }
    });

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  const handleLogout = () => {
    logout();
    showToast('You have been signed out successfully', 'info');
    navigate('/');
  };

  const isVerified = user?.isKycVerified || kycStatus?.kycStatus === 'VERIFIED';
  const kycStatusLabel = isVerified
    ? 'VERIFIED'
    : kycStatus?.kycStatus || user?.kycStatus || 'PENDING';

  // Mobile-app style bottom tab bar (visible on <1024px)
  const MobileBottomBar = () => (
    <nav className="account-bottom-bar" aria-label="Account quick navigation">
      {ACCOUNT_NAV_ITEMS.slice(0, 5).map((item) => {
        const Icon = item.icon;
        const isCur = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavClick(item)}
            className={`account-bottom-bar-btn ${isCur ? 'active' : ''}`}
            aria-label={item.label}
          >
            <span className="bottom-bar-icon-wrap">
              <Icon size={20} />
              {item.id === 'bookings' && bookingCount > 0 && (
                <span className="bottom-bar-badge">{bookingCount > 9 ? '9+' : bookingCount}</span>
              )}
              {item.id === 'saved' && wishlistCount > 0 && (
                <span className="bottom-bar-badge wishlist">{wishlistCount > 9 ? '9+' : wishlistCount}</span>
              )}
              {item.id === 'kyc' && (
                <span className={`bottom-bar-badge ${isVerified ? 'verified' : 'pending'}`}>
                  {isVerified ? '✓' : '!'}
                </span>
              )}
            </span>
            <span className="bottom-bar-label">{item.label.split(' ')[0]}</span>
          </button>
        );
      })}
    </nav>
  );

  if (!isAuthenticated) {
    return (
      <div className="account-page">
        <div className="account-container" style={{ padding: '80px 20px', minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="account-unauth-card">
            <div className="account-unauth-icon">
              <User size={32} />
            </div>
            <h2>Sign In to Access Your Account</h2>
            <p>
              Please sign in with your verified mobile number to view personal details, subscriptions, bookings, and KYC status.
            </p>
            <button
              type="button"
              className="btn-app"
              onClick={() => openAuthModal('login')}
              style={{ width: '100%', justifyContent: 'center', padding: '13px', fontSize: '15px' }}
            >
              <span>Sign In to Account</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleNavClick = (item) => {
    if (onSelectTab) {
      onSelectTab(item.id);
    } else {
      navigate(item.path);
    }
  };

  return (
    <div className="account-page" data-account-section={activeTab}>
      <div className="account-container">
        {/* User Account Header Banner */}
        <header className="account-header-card">
          <div className="account-user-meta">
            <div className="account-user-avatar">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name || 'User'} />
              ) : (
                <span>{(user?.name || 'U').charAt(0).toUpperCase()}</span>
              )}
            </div>

            <div className="account-user-info">
              <div className="account-user-name-row">
                <h1 className="account-user-name">{user?.name || 'CountryDrive Member'}</h1>
                <span className="account-role-pill">{user?.role || 'Customer'}</span>
              </div>
              <div className="account-contact-row">
                {user?.phone && (
                  <span className="account-contact-item">
                    <Phone size={13} />
                    <span>{user.phone}</span>
                    <CheckCircle2 size={12} color="#16A34A" title="Phone verified via OTP" />
                  </span>
                )}
                {user?.email && (
                  <span className="account-contact-item">
                    <Mail size={13} />
                    <span>{user.email}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="account-header-badges">
            <button
              type="button"
              onClick={() => handleNavClick({ id: 'wallet', path: '/profile?tab=wallet' })}
              className={`account-badge-pill ${activeTab === 'wallet' ? 'active' : ''}`}
            >
              <Wallet size={14} color="#10B981" />
              <span>₹{walletBalance != null ? Number(walletBalance).toLocaleString('en-IN') : '0'} Wallet</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick({ id: 'bookings', path: '/my-bookings' })}
              className={`account-badge-pill ${activeTab === 'bookings' ? 'active' : ''}`}
            >
              <Car size={14} color="var(--orange-primary)" />
              <span>{bookingCount} Bookings</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick({ id: 'saved', path: '/profile?tab=saved' })}
              className={`account-badge-pill ${activeTab === 'saved' ? 'active' : ''}`}
            >
              <Heart size={14} fill="#EF4444" color="#EF4444" />
              <span>{wishlistCount} Saved</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick({ id: 'kyc', path: '/profile?tab=kyc' })}
              className={`account-badge-pill account-kyc-pill ${isVerified ? 'verified' : 'pending'}`}
            >
              <ShieldCheck size={14} />
              <span>KYC: {kycStatusLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="account-signout-btn"
              title="Sign out of CountryDrive"
            >
              <LogOut size={13} />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Compact Navigation Bar on Tablet & Mobile (<1024px) */}
        <nav className="account-compact-nav" aria-label="Account Navigation">
          <div className="account-compact-nav-inner">
            {ACCOUNT_NAV_ITEMS.map((item) => {
              const isCur = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={`account-compact-nav-btn ${isCur ? 'active' : ''}`}
                >
                  <img className="account-menu-art" src={item.art} alt="" width="20" height="20" />
                  <span>{item.label}</span>
                  {item.id === 'bookings' && bookingCount > 0 && (
                    <span className="compact-nav-badge">{bookingCount}</span>
                  )}
                  {item.id === 'saved' && wishlistCount > 0 && (
                    <span className="compact-nav-badge wishlist">{wishlistCount}</span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Mobile Section Menu (Image 3 layout, shown when no specific sub-tab is open on mobile) */}
        {isMobileMenu && (
          <div className="account-mobile-menu-view">
            <div className="account-mobile-menu-card">
              <span className="account-mobile-menu-heading">ACCOUNT SECTIONS</span>

              <div className="account-mobile-menu-items">
                {ACCOUNT_NAV_ITEMS.map((item) => {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item)}
                      className="account-mobile-menu-item"
                    >
                      <div className={`account-mobile-item-icon wrap-${item.id}`}>
                        <img className="account-menu-art" src={item.art} alt="" width="32" height="32" />
                      </div>

                      <div className="account-mobile-item-info">
                        <div className="account-mobile-item-title-row">
                          <span className="account-mobile-item-title">{item.label}</span>
                          {item.id === 'bookings' && bookingCount > 0 && (
                            <span className="mobile-item-badge bookings">{bookingCount} Bookings</span>
                          )}
                          {item.id === 'saved' && wishlistCount > 0 && (
                            <span className="mobile-item-badge saved">{wishlistCount} Saved</span>
                          )}
                          {item.id === 'kyc' && (
                            <span className={`mobile-item-badge kyc ${isVerified ? 'verified' : 'pending'}`}>
                              {isVerified ? '✓ Verified' : '! Pending'}
                            </span>
                          )}
                        </div>
                        <span className="account-mobile-item-subtitle">{item.subtitle}</span>
                      </div>

                      <ChevronRight size={16} className="account-mobile-item-arrow" />
                    </button>
                  );
                })}
              </div>

              <div className="account-mobile-menu-actions">
                <Link to="/kyc" className="account-mobile-kyc-link">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <img className="account-menu-art" src="/countrydrive-art/account-kyc.webp" alt="" width="24" height="24" />
                    <span>Full KYC Verification Portal</span>
                  </div>
                  <ExternalLink size={13} />
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="account-mobile-signout-btn"
                >
                  <img className="account-menu-art" src="/countrydrive-art/account-signout.webp" alt="" width="24" height="24" />
                  <span>Sign Out Account</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Account Layout Grid: Persistent Sidebar (Desktop) + Content Area */}
        <div className={`account-grid ${isMobileMenu ? 'hidden-on-mobile' : ''}`}>
          {/* Desktop Persistent Sidebar (≥1024px) */}
          <aside className="account-sidebar">
            <span className="account-sidebar-heading">ACCOUNT SETTINGS</span>

            <nav className="account-sidebar-nav">
              {ACCOUNT_NAV_ITEMS.map((item) => {
                const isCur = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item)}
                    className={`account-nav-btn ${isCur ? 'active' : ''}`}
                  >
                    <div className={`account-nav-icon-wrap wrap-${item.id}`}>
                      <img className="account-menu-art" src={item.art} alt="" width="32" height="32" />
                    </div>

                    <div className="account-nav-text-wrap">
                      <div className="account-nav-title-row">
                        <span className="account-nav-title">{item.label}</span>
                        {item.id === 'bookings' && bookingCount > 0 && (
                          <span className={`account-nav-count ${isCur ? 'active' : ''}`}>
                            {bookingCount}
                          </span>
                        )}
                        {item.id === 'saved' && wishlistCount > 0 && (
                          <span className={`account-nav-count wishlist ${isCur ? 'active' : ''}`}>
                            {wishlistCount}
                          </span>
                        )}
                        {item.id === 'kyc' && (
                          <span className={`account-nav-count kyc ${isVerified ? 'verified' : 'pending'}`}>
                            {isVerified ? '✓' : '!'}
                          </span>
                        )}
                      </div>
                    </div>

                    <ChevronRight size={14} className="account-nav-arrow" />
                  </button>
                );
              })}
            </nav>

            <div className="account-sidebar-footer">
              <Link to="/kyc" className="account-portal-link">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <img className="account-menu-art" src="/countrydrive-art/account-kyc.webp" alt="" width="24" height="24" />
                  <span>Full KYC Verification</span>
                </div>
                <ExternalLink size={13} />
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="account-sidebar-logout-btn"
              >
                <img className="account-menu-art" src="/countrydrive-art/account-signout.webp" alt="" width="24" height="24" />
                <span>Sign Out Account</span>
              </button>
            </div>
          </aside>

          {/* Main Content Area */}
          <main className="account-main-content">
            {/* Mobile Active Header (Back to Account Menu) */}
            <div className="account-mobile-active-header">
              <button
                type="button"
                onClick={handleBackToMenu}
                className="account-mobile-back-btn"
              >
                <ChevronLeft size={16} />
                <span>Account Menu</span>
              </button>
              <span className="account-mobile-active-section-title">
                {currentNav?.label || 'Account'}
              </span>
            </div>

            {/* Mobile Quick Horizontal Category Switcher */}
            <div className="account-mobile-tabs-scroll">
              {ACCOUNT_NAV_ITEMS.map((item) => {
                const isCur = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item)}
                    className={`account-mobile-tab-pill ${isCur ? 'active' : ''}`}
                  >
                    <img className="account-menu-art" src={item.art} alt="" width="18" height="18" />
                    <span>{item.label}</span>
                    {item.id === 'bookings' && bookingCount > 0 && (
                      <span className="pill-badge">{bookingCount}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {children}
          </main>
        </div>

      </div>
    </div>
  );
}
