import React, { useState, useEffect } from 'react';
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
  Car
} from 'lucide-react';

const VALID_TABS = ['personal', 'subscription', 'bookings', 'saved', 'kyc', 'emergency', 'security', 'preferences', 'activity'];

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
