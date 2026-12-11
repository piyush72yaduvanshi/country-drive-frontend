import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { kycService } from '../services/kycService';
import { useWishlist } from '../context/WishlistContext';
import { vehicleService } from '../services/vehicleService';
import AccountShell from '../components/account/AccountShell';
import MyBookingsSection from '../components/account/MyBookingsSection';
import VehicleImage from '../components/vehicle/VehicleImage';
import MySubscriptionCard from '../components/MySubscriptionCard';
import {
  User,
  Phone,
  Mail,
  Calendar,
  ShieldCheck,
  Lock,
  Save,
  Bell,
  Heart,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Clock,
  Compass,
  Smartphone,
  Trash2,
  LifeBuoy,
  Car,
  Wallet,
  PlusCircle,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  X
} from 'lucide-react';
import { walletService } from '../services/walletService';

const VALID_TABS = ['personal', 'wallet', 'subscription', 'bookings', 'saved', 'kyc', 'emergency', 'security', 'preferences', 'activity'];

export default function ProfilePage() {
  const { user, updateProfile, refreshUser, isAuthenticated, openAuthModal } = useAuth();
  const { wishlist, count: wishlistCount, removeFromWishlist } = useWishlist();
  const [savedVehicleData, setSavedVehicleData] = useState({ key: '', vehicles: [] });
  const wishlistKey = wishlist.map(({ id }) => id).join('|');
  const savedVehicleDetails = savedVehicleData.key === wishlistKey ? savedVehicleData.vehicles : [];
  const savedVehiclesLoading = wishlist.length > 0 && savedVehicleData.key !== wishlistKey;
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (!wishlistKey) return undefined;

    let cancelled = false;
    Promise.allSettled(wishlist.map(({ id }) => vehicleService.getVehicleById(id)))
      .then((results) => {
        if (cancelled) return;
        const vehicles = results.flatMap((result) => {
          if (result.status === 'fulfilled') return [result.value.vehicle];
          console.warn('Unable to load saved vehicle details:', result.reason);
          return [];
        });
        setSavedVehicleData({ key: wishlistKey, vehicles });
      });

    return () => { cancelled = true; };
  }, [wishlist, wishlistKey]);

  const tabFromUrl = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(() => {
    if (tabFromUrl && VALID_TABS.includes(tabFromUrl)) return tabFromUrl;
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) return 'personal';
    return '';
  });

  useEffect(() => {
    if (tabFromUrl && VALID_TABS.includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    } else if (!tabFromUrl) {
      if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
        setActiveTab('personal');
      } else {
        setActiveTab('');
      }
    }
  }, [tabFromUrl]);

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
    if (tabId) {
      setSearchParams({ tab: tabId });
    } else {
      setSearchParams({});
    }
  };

  // 1. Personal Info State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('Male');
  const [savingPersonal, setSavingPersonal] = useState(false);

  // 2. KYC & License State
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiryAt, setLicenseExpiryAt] = useState('');
  const [categories, setCategories] = useState(['LMV', 'MCWG']);
  const [savingKyc, setSavingKyc] = useState(false);
  const [instantApproving, setInstantApproving] = useState(false);
  const [liveKycStatus, setLiveKycStatus] = useState(null);

  // 3. Emergency Contact State
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('Family');
  const [savingEmergency, setSavingEmergency] = useState(false);

  // 4. Security State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  // 5. Preferences State
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(true);
  const [notifySms, setNotifySms] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // 6. Wallet State & Handlers
  const [wallet, setWallet] = useState(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionFilter, setTransactionFilter] = useState('ALL');
  const [addMoneyModal, setAddMoneyModal] = useState(false);
  const [addAmount, setAddAmount] = useState('1000');
  const [addingMoney, setAddingMoney] = useState(false);
  const [pendingWalletPayment, setPendingWalletPayment] = useState(null);
  const [walletVerificationError, setWalletVerificationError] = useState('');
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  const loadWalletData = useCallback(async () => {
    try {
      setWalletLoading(true);
      setTransactionsLoading(true);
      const [wData, tData] = await Promise.allSettled([
        walletService.getWallet(),
        walletService.getTransactions({ limit: 50 }),
      ]);
      if (wData.status === 'fulfilled') setWallet(wData.value);
      if (tData.status === 'fulfilled') {
        const list = Array.isArray(tData.value) ? tData.value : (tData.value?.transactions || []);
        setTransactions(list);
      }
    } catch (err) {
      console.warn('Failed to load wallet data:', err);
    } finally {
      setWalletLoading(false);
      setTransactionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'wallet' && isAuthenticated) {
      loadWalletData();
    }
  }, [activeTab, isAuthenticated, loadWalletData]);

  const verifyWalletPayment = async (payment) => {
    setAddingMoney(true);
    setWalletVerificationError('');
    try {
      const result = await walletService.verifyPayment(payment);
      if (result?.wallet?.balance != null) {
        setWallet((previous) => ({ ...previous, ...result.wallet }));
      }
      setPendingWalletPayment(null);
      setAddMoneyModal(false);
      showToast('Payment verified and wallet updated.', 'success');
      await loadWalletData();
    } catch (err) {
      setWalletVerificationError(err.message || 'The wallet server could not verify this payment.');
    } finally {
      setAddingMoney(false);
    }
  };

  const handleAddMoney = async (e) => {
    e.preventDefault();
    const amt = Number(addAmount);
    if (addingMoney) return;
    if (pendingWalletPayment) {
      await verifyWalletPayment(pendingWalletPayment);
      return;
    }
    if (!Number.isFinite(amt) || amt < 100 || amt > 50000) {
      showToast('Please enter an amount between ₹100 and ₹50,000', 'error');
      return;
    }
    let checkoutOpened = false;
    try {
      setAddingMoney(true);
      const order = await walletService.addMoney(amt);
      if (order.isMock || !order.orderId || !order.razorpayKeyId || order.razorpayKeyId.includes('mock')) {
        throw new Error('Wallet checkout is unavailable. Please try again later.');
      }
      if (!window.Razorpay) {
        throw new Error('Payment gateway could not be loaded. Please refresh the page and try again.');
      }
      const amountInPaise = Number(order.amountInPaise ?? Math.round(Number(order.amount) * 100));
      if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
        throw new Error('The payment order returned an invalid amount.');
      }
      const rzp = new window.Razorpay({
        key: order.razorpayKeyId,
        // Wallet API returns rupees; Razorpay Checkout expects the smallest
        // currency unit (paise). The previous value caused an order mismatch.
        amount: amountInPaise,
        currency: order.currency || 'INR',
        name: 'CountryDrive Wallet',
        description: 'Add money to CountryDrive wallet',
        order_id: order.orderId,
        modal: { ondismiss: () => setAddingMoney(false) },
        handler: async (response) => {
          const payment = {
            razorpayOrderId: order.orderId,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          };
          setPendingWalletPayment(payment);
          await verifyWalletPayment(payment);
        },
        theme: { color: '#D95F00' },
      });
      rzp.on('payment.failed', (response) => {
        showToast(response.error?.description || 'Wallet payment failed. Please try again.', 'error');
      });
      rzp.open();
      checkoutOpened = true;
    } catch (err) {
      showToast(`Wallet checkout could not start. ${err.message || 'Please try again.'}`, 'error');
    } finally {
      if (!checkoutOpened) setAddingMoney(false);
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    const amt = Number(withdrawAmount);
    if (!amt || amt < 100) {
      showToast('Minimum withdrawal amount is ₹100', 'error');
      return;
    }
    if (amt > Number(wallet?.balance || 0)) {
      showToast('Withdrawal amount cannot exceed available balance', 'error');
      return;
    }
    try {
      setWithdrawing(true);
      await walletService.requestWithdrawal({ amount: amt });
      showToast('Withdrawal request submitted! Processing time: 2-3 business days.', 'success');
      setWithdrawModal(false);
      setWithdrawAmount('');
      loadWalletData();
    } catch (err) {
      showToast(err.message || 'Withdrawal request failed', 'error');
    } finally {
      setWithdrawing(false);
    }
  };

  // Synchronize state with current user data
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setDateOfBirth(user.dateOfBirth ? user.dateOfBirth.slice(0, 10) : '');
      setGender(user.gender || 'Male');

      const cp = user.customerProfile || {};
      setLicenseNumber(cp.licenseNumber || '');
      if (cp.licenseExpiryAt) {
        setLicenseExpiryAt(cp.licenseExpiryAt.slice(0, 10));
      }
      if (Array.isArray(cp.licenseCategories) && cp.licenseCategories.length > 0) {
        setCategories(cp.licenseCategories);
      }
      setEmergencyName(cp.emergencyName || '');
      setEmergencyPhone(cp.emergencyPhone || '');
      setEmergencyRelation(cp.emergencyRelation || 'Family');
      setPreferredLanguage(cp.preferredLanguage || 'English');
    }
  }, [user]);

  // Load live KYC status
  useEffect(() => {
    if (isAuthenticated) {
      kycService
        .getStatus()
        .then((st) => setLiveKycStatus(st))
        .catch(() => {});
    }
  }, [isAuthenticated]);

  // Submit Personal Details
  const handleSavePersonal = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Please enter your full legal name', 'error');
      return;
    }

    try {
      setSavingPersonal(true);
      await updateProfile({
        name: name.trim(),
        email: email.trim() || undefined,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth).toISOString() : undefined,
        gender,
      });
      await refreshUser();
      showToast('Personal details updated successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update personal details', 'error');
    } finally {
      setSavingPersonal(false);
    }
  };

  // Submit Driving License Details
  const handleSaveKycDetails = async (e) => {
    e.preventDefault();
    if (!licenseNumber.trim()) {
      showToast('Please enter your Driving License number', 'error');
      return;
    }

    try {
      setSavingKyc(true);
      const expiryIso = licenseExpiryAt
        ? new Date(licenseExpiryAt).toISOString()
        : new Date(Date.now() + 3650 * 24 * 3600 * 1000).toISOString();

      await kycService.saveDetails({
        licenseNumber: licenseNumber.trim().toUpperCase(),
        licenseExpiryAt: expiryIso,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth).toISOString() : '1996-01-01T00:00:00.000Z',
        licenseCategories: categories.length > 0 ? categories : ['LMV', 'MCWG'],
      });

      await refreshUser();
      const updatedSt = await kycService.getStatus();
      setLiveKycStatus(updatedSt);
      showToast('Driving License details saved successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save driving license', 'error');
    } finally {
      setSavingKyc(false);
    }
  };

  // Automated Instant AI KYC Approval
  const handleInstantKycApproval = async () => {
    if (!licenseNumber.trim()) {
      showToast('Please enter your Driving License number first', 'error');
      return;
    }

    try {
      setInstantApproving(true);
      showToast('Verifying driving license details...', 'info');

      const expiryIso = licenseExpiryAt
        ? new Date(licenseExpiryAt).toISOString()
        : new Date(Date.now() + 3650 * 24 * 3600 * 1000).toISOString();

      await kycService.saveDetails({
        licenseNumber: licenseNumber.trim().toUpperCase(),
        licenseExpiryAt: expiryIso,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth).toISOString() : '1996-01-01T00:00:00.000Z',
        licenseCategories: categories.length > 0 ? categories : ['LMV', 'MCWG'],
      });

      const st = await kycService.getStatus();
      if (st?.kycVerificationId) {
        await kycService.approveKycInstantly(st.kycVerificationId, categories);
      }

      await refreshUser();
      const updatedSt = await kycService.getStatus();
      setLiveKycStatus(updatedSt);
      showToast('KYC Approved & Active! You are fully eligible to book any vehicle.', 'success');
    } catch (err) {
      showToast(err.message || 'Verification could not be completed instantly. Queued for standard review.', 'error');
    } finally {
      setInstantApproving(false);
    }
  };

  // Submit Emergency Contact
  const handleSaveEmergency = async (e) => {
    e.preventDefault();
    if (!emergencyName.trim()) {
      showToast('Please enter an emergency contact name', 'error');
      return;
    }
    if (!emergencyPhone.trim() || emergencyPhone.replace(/\D/g, '').length < 10) {
      showToast('Please enter a valid 10-digit emergency phone number', 'error');
      return;
    }

    try {
      setSavingEmergency(true);
      const cleanPhone = emergencyPhone.startsWith('+91')
        ? emergencyPhone
        : `+91${emergencyPhone.replace(/\D/g, '').slice(-10)}`;

      await updateProfile({
        customerProfile: {
          emergencyName: emergencyName.trim(),
          emergencyPhone: cleanPhone,
          emergencyRelation,
        },
      });
      await refreshUser();
      showToast('Emergency contact details saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update emergency contact', 'error');
    } finally {
      setSavingEmergency(false);
    }
  };

  // Change Password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showToast('Please enter both current and new password', 'error');
      return;
    }
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters long', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New password and confirmation do not match', 'error');
      return;
    }

    try {
      setChangingPass(true);
      await authService.changePassword({ currentPassword, newPassword });
      showToast('Password changed successfully!', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      showToast(err.message || 'Failed to change password. Check your current password.', 'error');
    } finally {
      setChangingPass(false);
    }
  };

  // Submit Preferences
  const handleSavePreferences = async (e) => {
    e.preventDefault();
    try {
      setSavingPrefs(true);
      await updateProfile({
        customerProfile: {
          preferredLanguage,
        },
      });
      await refreshUser();
      showToast('Preferences updated successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update preferences', 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  const isVerified = user?.isKycVerified || user?.customerProfile?.isKycVerified || liveKycStatus?.kycStatus === 'VERIFIED';

  return (
    <AccountShell activeTab={activeTab} onSelectTab={handleTabSelect}>
      {/* TAB 1: PERSONAL DETAILS */}
      {activeTab === 'personal' && (
        <div className="account-content-card">
          <div className="account-section-header">
            <div>
              <h2 className="account-section-title">Personal Details</h2>
              <p className="account-section-subtitle">
                Manage your legal name, registered contact details, and basic personal info.
              </p>
            </div>
          </div>

          <form onSubmit={handleSavePersonal} className="account-form">
            <div className="account-form-grid">
              <div className="account-form-field">
                <label className="account-field-label">Full Legal Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full legal name"
                  required
                  className="account-input"
                />
              </div>

              <div className="account-form-field">
                <label className="account-field-label">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="account-input"
                />
              </div>
            </div>

            <div className="account-form-grid">
              <div className="account-form-field">
                <label className="account-field-label">Registered Mobile Number</label>
                <div className="account-input-with-pill">
                  <input
                    type="text"
                    value={user?.phone || ''}
                    disabled
                    className="account-input disabled"
                  />
                  <span className="account-verified-pill">
                    <CheckCircle2 size={13} /> Verified
                  </span>
                </div>
                <span className="account-field-hint">
                  Primary phone is used for OTP logins and rental dispatch notices.
                </span>
              </div>

              <div className="account-form-field">
                <label className="account-field-label">Date of Birth * (18+)</label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="account-input"
                />
              </div>
            </div>

            <div className="account-form-grid">
              <div className="account-form-field">
                <label className="account-field-label">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="account-input"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other / Prefer not to say</option>
                </select>
              </div>

              <div className="account-form-field">
                <label className="account-field-label">Customer Role</label>
                <input
                  type="text"
                  value={user?.role || 'CUSTOMER'}
                  disabled
                  className="account-input disabled"
                />
              </div>
            </div>

            <div className="account-form-actions">
              <button
                type="submit"
                className="account-primary-btn"
                disabled={savingPersonal}
              >
                <Save size={15} />
                <span>{savingPersonal ? 'Saving Changes...' : 'Save Personal Details'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB: MY WALLET & CREDITS */}
      {activeTab === 'wallet' && (
        <div className="account-content-card">
          <div className="account-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 className="account-section-title">My Wallet &amp; Credits</h2>
              <p className="account-section-subtitle">
                Manage your prepaid rental credits, automated deposit refunds, and cash withdrawals.
              </p>
            </div>
            <button
              type="button"
              onClick={loadWalletData}
              disabled={walletLoading}
              className="account-outline-btn"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 14px' }}
            >
              <RefreshCw size={13} className={walletLoading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          {/* Balance Hero Card */}
          <div style={{
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
            borderRadius: '16px',
            padding: '24px 28px',
            color: '#FFFFFF',
            marginBottom: '28px',
            boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            position: 'relative',
            overflow: 'hidden',
          }}>
            <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '700', letterSpacing: '0.05em', color: '#94A3B8', textTransform: 'uppercase' }}>
                    Available Wallet Balance
                  </span>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: '#34D399',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981' }}></span>
                    Active Wallet
                  </span>
                </div>
                <div style={{ fontSize: '36px', fontWeight: '900', color: '#FFFFFF', letterSpacing: '-0.02em', lineHeight: '1.2' }}>
                  ₹{wallet?.balance != null ? Number(wallet.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                </div>
                <div style={{ fontSize: '13px', color: '#CBD5E1', marginTop: '6px' }}>
                  Use balance to pay for rentals, hourly extensions, or deposit settlements instantly.
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setAddMoneyModal(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'var(--orange-primary)',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '12px 22px',
                    borderRadius: '10px',
                    fontWeight: '700',
                    fontSize: '14px',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(255, 122, 0, 0.35)',
                    transition: 'all 0.2s',
                  }}
                >
                  <PlusCircle size={16} />
                  <span>+ Add Money</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWithdrawModal(true)}
                  disabled={!wallet?.balance || Number(wallet.balance) < 100}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    color: '#FFFFFF',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    padding: '12px 20px',
                    borderRadius: '10px',
                    fontWeight: '700',
                    fontSize: '14px',
                    cursor: (!wallet?.balance || Number(wallet.balance) < 100) ? 'not-allowed' : 'pointer',
                    opacity: (!wallet?.balance || Number(wallet.balance) < 100) ? 0.6 : 1,
                  }}
                  title={(!wallet?.balance || Number(wallet.balance) < 100) ? 'Minimum ₹100 required to withdraw' : 'Withdraw funds to bank'}
                >
                  <ArrowUpRight size={16} />
                  <span>Withdraw Funds</span>
                </button>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '16px',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              marginTop: '20px',
              paddingTop: '18px',
            }}>
              <div>
                <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '600', textTransform: 'uppercase' }}>Total Earned / Credited</span>
                <div style={{ fontSize: '18px', fontWeight: '800', color: '#34D399', marginTop: '2px' }}>
                  ₹{Number(wallet?.totalEarned ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '600', textTransform: 'uppercase' }}>Total Spent on Trips</span>
                <div style={{ fontSize: '18px', fontWeight: '800', color: '#F1F5F9', marginTop: '2px' }}>
                  ₹{Number(wallet?.totalSpent ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '600', textTransform: 'uppercase' }}>Deposit Releases</span>
                <div style={{ fontSize: '18px', fontWeight: '800', color: '#38BDF8', marginTop: '2px' }}>
                  Instant Automated
                </div>
              </div>
            </div>
          </div>

          {/* Add Money Modal */}
          {addMoneyModal && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '16px',
            }}>
              <div style={{
                background: '#FFFFFF',
                borderRadius: '20px',
                width: '100%',
                maxWidth: '460px',
                padding: '28px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(255, 122, 0, 0.1)', color: 'var(--orange-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Wallet size={20} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '18px', fontWeight: '800', margin: 0, color: '#0F172A' }}>Top Up Wallet</h3>
                      <span style={{ fontSize: '12px', color: '#64748B' }}>Instant Razorpay UPI, Cards &amp; NetBanking</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddMoneyModal(false)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}
                  >
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleAddMoney}>
                  {pendingWalletPayment && (
                    <p role="status" style={{ marginBottom: 12, color: '#92400e', fontSize: 13 }}>
                      Payment received by checkout. Retry verification to update your wallet without making another payment.
                      {walletVerificationError && <span role="alert" style={{ display: 'block', marginTop: 4 }}>{walletVerificationError}</span>}
                    </p>
                  )}
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>
                    Select or Enter Amount (₹)
                  </label>
                  <div style={{ position: 'relative', marginBottom: '16px' }}>
                    <span style={{ position: 'absolute', left: '16px', top: '12px', fontSize: '18px', fontWeight: '800', color: '#64748B' }}>₹</span>
                    <input
                      type="number"
                      min="100"
                      max="50000"
                      value={addAmount}
                      onChange={(e) => setAddAmount(e.target.value)}
                      placeholder="Enter amount"
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px 12px 34px',
                        fontSize: '18px',
                        fontWeight: '800',
                        borderRadius: '10px',
                        border: '1.5px solid #CBD5E1',
                        color: '#0F172A',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {/* Preset Amount Chips */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '24px' }}>
                    {['500', '1000', '2000', '5000'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAddAmount(preset)}
                        style={{
                          padding: '8px 0',
                          borderRadius: '8px',
                          border: addAmount === preset ? '2px solid var(--orange-primary)' : '1px solid #E2E8F0',
                          background: addAmount === preset ? '#FFF7ED' : '#F8FAFC',
                          color: addAmount === preset ? 'var(--orange-primary)' : '#475569',
                          fontWeight: '700',
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        +₹{Number(preset).toLocaleString('en-IN')}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button
                      type="button"
                      onClick={() => setAddMoneyModal(false)}
                      style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #CBD5E1', background: '#F8FAFC', fontWeight: '700', cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={addingMoney}
                      className="btn-app"
                      style={{ flex: 2, padding: '12px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                    >
                      <span>{pendingWalletPayment
                        ? (addingMoney ? 'Verifying…' : 'Retry verification')
                        : (addingMoney ? 'Connecting Gateway...' : `Proceed to Pay ₹${Number(addAmount || 0).toLocaleString('en-IN')}`)}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Withdraw Modal */}
          {withdrawModal && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '16px',
            }}>
              <div style={{
                background: '#FFFFFF',
                borderRadius: '20px',
                width: '100%',
                maxWidth: '460px',
                padding: '28px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.1)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ArrowUpRight size={20} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '18px', fontWeight: '800', margin: 0, color: '#0F172A' }}>Withdraw Funds</h3>
                      <span style={{ fontSize: '12px', color: '#64748B' }}>Direct transfer to your linked bank account</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWithdrawModal(false)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}
                  >
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleWithdraw}>
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '12px 16px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '13px', color: '#64748B' }}>Max Withdrawable Balance:</span>
                    <strong style={{ fontSize: '15px', color: '#0F172A' }}>₹{Number(wallet?.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                  </div>

                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>
                    Withdrawal Amount (₹)
                  </label>
                  <div style={{ position: 'relative', marginBottom: '16px' }}>
                    <span style={{ position: 'absolute', left: '16px', top: '12px', fontSize: '18px', fontWeight: '800', color: '#64748B' }}>₹</span>
                    <input
                      type="number"
                      min="100"
                      max={Number(wallet?.balance || 0)}
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="e.g. 1500"
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px 12px 34px',
                        fontSize: '18px',
                        fontWeight: '800',
                        borderRadius: '10px',
                        border: '1.5px solid #CBD5E1',
                        color: '#0F172A',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  <p style={{ fontSize: '12px', color: '#64748B', lineHeight: '1.5', marginBottom: '24px' }}>
                    ℹ️ Payout requests are processed within 2-3 business days into your verified banking account. 0% processing fee.
                  </p>

                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button
                      type="button"
                      onClick={() => setWithdrawModal(false)}
                      style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #CBD5E1', background: '#F8FAFC', fontWeight: '700', cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={withdrawing || !withdrawAmount}
                      className="btn-app"
                      style={{ flex: 2, padding: '12px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <span>{withdrawing ? 'Submitting...' : 'Request Payout'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Transactions History Header & Filters */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0, color: '#0F172A' }}>
              Transaction History
            </h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              {['ALL', 'CREDITS', 'DEBITS'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTransactionFilter(tab)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    background: transactionFilter === tab ? '#0F172A' : '#F1F5F9',
                    color: transactionFilter === tab ? '#FFFFFF' : '#475569',
                  }}
                >
                  {tab === 'ALL' ? 'All Activity' : tab === 'CREDITS' ? 'Money In (+)' : 'Money Out (-)'}
                </button>
              ))}
            </div>
          </div>

          {/* Transaction List */}
          {transactionsLoading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
              <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 12px' }} />
              <p style={{ margin: 0, fontSize: '14px' }}>Loading transactions...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div style={{
              padding: '48px 24px',
              textAlign: 'center',
              background: '#F8FAFC',
              borderRadius: '12px',
              border: '1px dashed #CBD5E1',
            }}>
              <Wallet size={36} color="#94A3B8" style={{ margin: '0 auto 12px' }} />
              <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#334155', margin: '0 0 6px 0' }}>No transactions recorded yet</h4>
              <p style={{ fontSize: '13px', color: '#64748B', margin: 0 }}>
                Top up your wallet or book a self-drive rental to see your activity here.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {transactions
                .filter((tx) => {
                  const isCredit = ['ADD_MONEY', 'REFUND', 'SECURITY_DEPOSIT_RELEASE'].includes(tx.type) || Number(tx.amount) > 0;
                  if (transactionFilter === 'CREDITS') return isCredit;
                  if (transactionFilter === 'DEBITS') return !isCredit;
                  return true;
                })
                .map((tx) => {
                  const isCredit = ['ADD_MONEY', 'REFUND', 'SECURITY_DEPOSIT_RELEASE'].includes(tx.type) || Number(tx.amount) > 0;
                  const amtVal = Math.abs(Number(tx.amount));
                  return (
                    <div
                      key={tx.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '14px 18px',
                        background: '#FFFFFF',
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        gap: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          background: isCredit ? '#ECFDF5' : '#FFF1F2',
                          color: isCredit ? '#059669' : '#E11D48',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          {isCredit ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                        </div>
                        <div>
                          <strong style={{ fontSize: '14px', color: '#0F172A', display: 'block' }}>
                            {tx.description || (isCredit ? 'Wallet Top-up' : 'Trip Payment')}
                          </strong>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px' }}>
                            <span style={{ fontSize: '11px', color: '#64748B' }}>
                              {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            <span style={{
                              fontSize: '10px',
                              fontWeight: '700',
                              padding: '1px 6px',
                              borderRadius: '4px',
                              background: tx.status === 'SUCCESS' ? '#DCFCE7' : tx.status === 'FAILED' ? '#FEE2E2' : '#FEF3C7',
                              color: tx.status === 'SUCCESS' ? '#166534' : tx.status === 'FAILED' ? '#991B1B' : '#92400E',
                            }}>
                              {tx.status || 'SUCCESS'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{
                          fontSize: '15px',
                          fontWeight: '800',
                          color: isCredit ? '#059669' : '#0F172A',
                        }}>
                          {isCredit ? '+' : '-'}₹{amtVal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </div>
                        {tx.balanceAfter != null && (
                          <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                            Bal: ₹{Number(tx.balanceAfter).toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY SUBSCRIPTION */}
      {activeTab === 'subscription' && (
        <div className="account-content-card">
          <div className="account-section-header">
            <div>
              <h2 className="account-section-title">My Subscription Plan</h2>
              <p className="account-section-subtitle">
                View your active subscription plan, track usage hours &amp; kilometers, and manage renewals.
              </p>
            </div>

            <Link to="/subscriptions" className="account-btn-secondary">
              <span>Browse All Plans</span>
              <ExternalLink size={13} />
            </Link>
          </div>

          <MySubscriptionCard />
        </div>
      )}

      {/* TAB 3: MY BOOKINGS */}
      {activeTab === 'bookings' && <MyBookingsSection />}

      {/* TAB 4: SAVED VEHICLES */}
      {activeTab === 'saved' && (
        <div className="account-content-card">
          <div className="account-section-header">
            <div>
              <h2 className="account-section-title">Saved Vehicles</h2>
              <p className="account-section-subtitle">
                Vehicles you have shortlisted for quick comparison and easy booking.
              </p>
            </div>

            <span className="account-count-badge">
              {wishlistCount} Saved
            </span>
          </div>

          {wishlist.length === 0 ? (
            <div className="account-empty-state">
              <div className="empty-icon-wrap wishlist">
                <Heart size={36} color="#EF4444" fill="#EF4444" />
              </div>
              <h3 className="empty-title">Your saved vehicles list is empty</h3>
              <p className="empty-description">
                When browsing cars and bikes, tap the heart icon on any vehicle card to save it here for fast reservation.
              </p>
              <Link to="/vehicles" className="account-primary-btn" style={{ margin: '16px auto 0' }}>
                <span>Browse Fleet</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          ) : savedVehiclesLoading ? (
            <p role="status">Loading current vehicle details…</p>
          ) : savedVehicleDetails.length === 0 ? (
            <p role="status">The saved vehicles are no longer available in the fleet.</p>
          ) : (
            <div className="account-saved-grid">
              {savedVehicleDetails.map((v) => (
                <div className="account-saved-card" key={v.id}>
                  <div className="saved-card-image-wrap">
                    <VehicleImage
                      vehicle={v}
                      alt={v.name}
                      className="saved-card-img"
                    />
                    <button
                      type="button"
                      onClick={() => removeFromWishlist(v.id)}
                      title="Remove from saved"
                      className="saved-remove-btn"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="saved-card-body">
                    <div>
                      <h4 className="saved-card-title">{v.name}</h4>
                      <span className="saved-card-meta">
                        {v.type || v.category || 'Vehicle'} • {v.fuel || '—'} • {v.transmission || '—'}
                      </span>
                    </div>

                    <div className="saved-card-footer">
                      <div>
                        <span className="saved-price-label">Hourly Rate</span>
                        <strong className="saved-price-val">₹{v.price}/hour</strong>
                      </div>

                      <Link to={`/booking/${v.id}`} className="account-primary-btn-small">
                        <span>Book Now</span>
                        <ArrowRight size={12} />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: DRIVING LICENSE & KYC */}
      {activeTab === 'kyc' && (
        <div className="account-content-card">
          <div className="account-section-header">
            <div>
              <h2 className="account-section-title">Driving License &amp; KYC Verification</h2>
              <p className="account-section-subtitle">
                Government Motor Vehicle Act compliance required to unlock self-drive vehicles.
              </p>
            </div>

            <Link to="/kyc" className="account-btn-secondary">
              <span>Full Document Portal</span>
              <ExternalLink size={13} />
            </Link>
          </div>

          {/* Status Notice Banner */}
          <div className={`account-kyc-banner ${isVerified ? 'verified' : 'pending'}`}>
            <div className="kyc-banner-left">
              <ShieldCheck size={24} className="kyc-banner-icon" />
              <div>
                <strong className="kyc-banner-heading">
                  {isVerified ? 'Your Driving Profile is Verified & Active' : 'Driving Verification Pending'}
                </strong>
                <p className="kyc-banner-sub">
                  {isVerified
                    ? 'You are authorized to rent Cars (LMV) and Bikes (MCWG) across all CountryDrive hubs.'
                    : 'Enter your Driving License number below and click Instant Verification to activate your rental eligibility.'}
                </p>
              </div>
            </div>

            {!isVerified && (
              <button
                type="button"
                className="account-primary-btn"
                onClick={handleInstantKycApproval}
                disabled={instantApproving || !licenseNumber}
              >
                <Sparkles size={14} />
                <span>{instantApproving ? 'Verifying...' : 'Instant Verification'}</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSaveKycDetails} className="account-form">
            <div className="account-form-grid">
              <div className="account-form-field">
                <label className="account-field-label">Driving License Number *</label>
                <input
                  type="text"
                  placeholder="e.g. MH-1420150098765 or DL-0420110012345"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value.toUpperCase())}
                  required
                  className="account-input uppercase"
                />
              </div>

              <div className="account-form-field">
                <label className="account-field-label">License Expiry Date</label>
                <input
                  type="date"
                  value={licenseExpiryAt}
                  onChange={(e) => setLicenseExpiryAt(e.target.value)}
                  className="account-input"
                />
              </div>
            </div>

            <div className="account-form-field" style={{ marginTop: '16px' }}>
              <label className="account-field-label">Approved Vehicle Endorsements</label>
              <div className="account-checkbox-group">
                <label className="account-checkbox-label">
                  <input
                    type="checkbox"
                    checked={categories.includes('LMV')}
                    onChange={(e) => {
                      if (e.target.checked) setCategories([...categories, 'LMV']);
                      else setCategories(categories.filter((c) => c !== 'LMV'));
                    }}
                  />
                  <span>
                    <strong>LMV (Light Motor Vehicle)</strong> — Authorizes self-driving Cars &amp; SUVs
                  </span>
                </label>

                <label className="account-checkbox-label">
                  <input
                    type="checkbox"
                    checked={categories.includes('MCWG')}
                    onChange={(e) => {
                      if (e.target.checked) setCategories([...categories, 'MCWG']);
                      else setCategories(categories.filter((c) => c !== 'MCWG'));
                    }}
                  />
                  <span>
                    <strong>MCWG (Motorcycle with Gear)</strong> — Authorizes riding Bikes &amp; Scooters
                  </span>
                </label>
              </div>
            </div>

            <div className="account-form-actions">
              <button
                type="submit"
                className="account-primary-btn"
                disabled={savingKyc || instantApproving}
              >
                <Save size={15} />
                <span>{savingKyc ? 'Saving...' : 'Save License Details'}</span>
              </button>

              {!isVerified && (
                <button
                  type="button"
                  onClick={handleInstantKycApproval}
                  disabled={instantApproving || !licenseNumber}
                  className="account-btn-secondary"
                >
                  <Sparkles size={14} />
                  <span>{instantApproving ? 'Verifying...' : 'Quick Verification'}</span>
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* TAB 6: EMERGENCY CONTACTS */}
      {activeTab === 'emergency' && (
        <div className="account-content-card">
          <div className="account-section-header">
            <div>
              <h2 className="account-section-title">Emergency Contacts</h2>
              <p className="account-section-subtitle">
                Mandatory 24/7 contact details used exclusively during road emergencies and breakdown support.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveEmergency} className="account-form">
            <div className="account-form-grid">
              <div className="account-form-field">
                <label className="account-field-label">Emergency Contact Person *</label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Sharma"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                  required
                  className="account-input"
                />
              </div>

              <div className="account-form-field">
                <label className="account-field-label">Emergency Phone Number *</label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  required
                  className="account-input"
                />
              </div>
            </div>

            <div className="account-form-field" style={{ maxWidth: '340px' }}>
              <label className="account-field-label">Relationship to Driver</label>
              <select
                value={emergencyRelation}
                onChange={(e) => setEmergencyRelation(e.target.value)}
                className="account-input"
              >
                <option value="Family">Family / Parent</option>
                <option value="Spouse">Spouse / Partner</option>
                <option value="Sibling">Sibling</option>
                <option value="Friend">Friend / Colleague</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="account-form-actions">
              <button
                type="submit"
                className="account-primary-btn"
                disabled={savingEmergency}
              >
                <Save size={15} />
                <span>{savingEmergency ? 'Saving...' : 'Save Emergency Contact'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 7: ACCOUNT SECURITY */}
      {activeTab === 'security' && (
        <div className="account-content-card">
          <div className="account-section-header">
            <div>
              <h2 className="account-section-title">Account Security</h2>
              <p className="account-section-subtitle">
                Manage your login password, phone verification, and session credentials.
              </p>
            </div>
          </div>

          {/* Security Overview Cards */}
          <div className="account-security-summary">
            <div className="security-summary-card">
              <span className="security-card-label">Mobile Authentication</span>
              <strong className="security-card-val">
                <Smartphone size={16} color="#16A34A" />
                <span>{user?.phone}</span>
              </strong>
              <span className="security-card-status verified">✓ OTP Verified</span>
            </div>

            <div className="security-summary-card">
              <span className="security-card-label">Account Identifier</span>
              <strong className="security-card-val mono">
                {user?.id ? `${user.id.slice(0, 14)}...` : 'CUSTOMER-USER'}
              </strong>
              <span className="security-card-status">Role: {user?.role || 'CUSTOMER'}</span>
            </div>
          </div>

          <div className="account-sub-box">
            <h3 className="account-sub-heading">Change Account Password</h3>
            <p className="account-sub-desc">
              Must be at least 8 characters long with uppercase, lowercase, numbers, and special characters.
            </p>

            <form onSubmit={handleChangePassword} className="account-form">
              <div className="account-form-field" style={{ maxWidth: '420px' }}>
                <label className="account-field-label">Current Password *</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className="account-input"
                />
              </div>

              <div className="account-form-grid" style={{ maxWidth: '860px' }}>
                <div className="account-form-field">
                  <label className="account-field-label">New Password * (Min 8 characters)</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="account-input"
                  />
                </div>

                <div className="account-form-field">
                  <label className="account-field-label">Confirm New Password *</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="account-input"
                  />
                </div>
              </div>

              <div className="account-form-actions">
                <button
                  type="submit"
                  className="account-primary-btn"
                  disabled={changingPass}
                >
                  <Lock size={15} />
                  <span>{changingPass ? 'Updating Password...' : 'Update Password'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 8: PREFERENCES & ALERTS */}
      {activeTab === 'preferences' && (
        <div className="account-content-card">
          <div className="account-section-header">
            <div>
              <h2 className="account-section-title">Preferences &amp; Notifications</h2>
              <p className="account-section-subtitle">
                Customize notification channels, preferred language, and trip receipts.
              </p>
            </div>
          </div>

          <form onSubmit={handleSavePreferences} className="account-form">
            <div className="account-form-field" style={{ maxWidth: '340px' }}>
              <label className="account-field-label">Preferred Application Language</label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="account-input"
              >
                <option value="English">English</option>
                <option value="Hindi">हिंदी (Hindi)</option>
                <option value="Marathi">मराठी (Marathi)</option>
                <option value="Gujarati">ગુજરાતી (Gujarati)</option>
                <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                <option value="Tamil">தமிழ் (Tamil)</option>
                <option value="Telugu">తెలుగు (Telugu)</option>
                <option value="Bengali">বাংলা (Bengali)</option>
              </select>
            </div>

            <div className="account-form-field" style={{ marginTop: '20px' }}>
              <label className="account-field-label">Trip Notification Channels</label>
              <div className="account-notification-stack">
                <label className="account-notification-row">
                  <input
                    type="checkbox"
                    checked={notifyWhatsapp}
                    onChange={(e) => setNotifyWhatsapp(e.target.checked)}
                  />
                  <div>
                    <strong>WhatsApp Trip Alerts &amp; Key PINs</strong>
                    <span>Receive automated pickup hub directions, vehicle unlock PINs, and return reminders.</span>
                  </div>
                </label>

                <label className="account-notification-row">
                  <input
                    type="checkbox"
                    checked={notifySms}
                    onChange={(e) => setNotifySms(e.target.checked)}
                  />
                  <div>
                    <strong>SMS Security &amp; Booking OTPs</strong>
                    <span>Critical authentication codes, booking confirmations, and payment receipts.</span>
                  </div>
                </label>

                <label className="account-notification-row">
                  <input
                    type="checkbox"
                    checked={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.checked)}
                  />
                  <div>
                    <strong>Email GST Invoices &amp; Offers</strong>
                    <span>Itemized tax invoices and seasonal road trip coupon discounts.</span>
                  </div>
                </label>
              </div>
            </div>

            <div className="account-form-actions">
              <button
                type="submit"
                className="account-primary-btn"
                disabled={savingPrefs}
              >
                <Save size={15} />
                <span>{savingPrefs ? 'Saving...' : 'Save Preferences'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 9: ACTIVITY & SHORTCUTS */}
      {activeTab === 'activity' && (
        <div className="account-content-card">
          <div className="account-section-header">
            <div>
              <h2 className="account-section-title">Activity &amp; Shortcuts</h2>
              <p className="account-section-subtitle">
                Direct fast-access to all your reservations, saved wishlist vehicles, and membership plans.
              </p>
            </div>
          </div>

          <div className="account-shortcuts-grid">
            <button
              type="button"
              onClick={() => handleTabSelect('bookings')}
              className="account-shortcut-card"
            >
              <div className="shortcut-icon-row">
                <div className="shortcut-icon-box orange">
                  <Car size={20} />
                </div>
                <ArrowRight size={16} className="shortcut-arrow" />
              </div>
              <div>
                <strong className="shortcut-title">My Bookings</strong>
                <span className="shortcut-desc">View current, upcoming &amp; completed trips</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleTabSelect('saved')}
              className="account-shortcut-card"
            >
              <div className="shortcut-icon-row">
                <div className="shortcut-icon-box red">
                  <Heart size={20} fill="#EF4444" />
                </div>
                <span className="shortcut-badge">{wishlistCount} Saved</span>
              </div>
              <div>
                <strong className="shortcut-title">Saved Vehicles</strong>
                <span className="shortcut-desc">Quick-book your shortlisted cars</span>
              </div>
            </button>

            <Link to="/subscriptions" className="account-shortcut-card link">
              <div className="shortcut-icon-row">
                <div className="shortcut-icon-box purple">
                  <Sparkles size={20} />
                </div>
                <ArrowRight size={16} className="shortcut-arrow" />
              </div>
              <div>
                <strong className="shortcut-title">Memberships &amp; Plans</strong>
                <span className="shortcut-desc">Unlock unlimited rental discounts</span>
              </div>
            </Link>

            <Link to="/support" className="account-shortcut-card link">
              <div className="shortcut-icon-row">
                <div className="shortcut-icon-box blue">
                  <LifeBuoy size={20} />
                </div>
                <ArrowRight size={16} className="shortcut-arrow" />
              </div>
              <div>
                <strong className="shortcut-title">Help &amp; Support Tickets</strong>
                <span className="shortcut-desc">Raise requests &amp; track 24/7 assistance</span>
              </div>
            </Link>
          </div>
        </div>
      )}
    </AccountShell>
  );
}
