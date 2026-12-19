import React, { useState } from 'react';
import {
  User,
  ShieldCheck,
  ShieldAlert,
  Building2,
  Lock,
  Bell,
  Globe,
  LogOut,
  CheckCircle2,
  AlertCircle,
  FileText,
  Edit3,
  Save,
  HelpCircle
} from 'lucide-react';

export default function VendorProfileAndSettingsTab({ ownerData, payoutAccounts = [], onUpdateProfile, onUpdateAvatar, onLogout }) {
  const [profile, setProfile] = useState({
    name: ownerData?.name || '',
    phone: ownerData?.phone || '',
    email: ownerData?.email || '',
    ownerType: ownerData?.ownerProfile?.ownerType || 'INDIVIDUAL',
    businessName: ownerData?.ownerProfile?.businessName || ownerData?.businessName || '',
    businessRegNumber: ownerData?.ownerProfile?.businessRegistrationNumber || '',
    taxId: ownerData?.ownerProfile?.taxId || '',
    address: ownerData?.address || '',
    status: ownerData?.status || 'ACTIVE',
  });

  // Keep state updated when ownerData is refreshed
  React.useEffect(() => {
    if (ownerData) {
      setProfile({
        name: ownerData.name || '',
        phone: ownerData.phone || '',
        email: ownerData.email || '',
        ownerType: ownerData.ownerProfile?.ownerType || 'INDIVIDUAL',
        businessName: ownerData.ownerProfile?.businessName || ownerData.businessName || '',
        businessRegNumber: ownerData.ownerProfile?.businessRegistrationNumber || '',
        taxId: ownerData.ownerProfile?.taxId || '',
        address: ownerData.address || '',
        status: ownerData.status || 'ACTIVE',
      });
    }
  }, [ownerData]);

  const [settings, setSettings] = useState({
    pushNotif: true,
    emailAlerts: true,
    whatsappUpdates: true,
    language: 'English (IN)',
  });

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setSaveError('');
    setSuccessMessage('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setSaveError('Choose a JPG, PNG or WebP image up to 5 MB.');
      return;
    }
    setAvatarUploading(true);
    try {
      await onUpdateAvatar(file);
      setSuccessMessage('Profile photo updated.');
    } catch (error) {
      setSaveError(error.message || 'Could not update photo.');
    } finally {
      setAvatarUploading(false);
    }
  };
  const payoutAccount = payoutAccounts.find((account) => account.isDefault || account.isPrimary) || payoutAccounts[0] || null;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    setSuccessMessage('');
    try {
      await onUpdateProfile(profile);
      setIsEditingProfile(false);
      setSuccessMessage('Profile and business details saved.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      setSaveError(error?.message || 'Could not save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-10">
      {/* Success Notification Banner */}
      {successMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {successMessage}
        </div>
      )}
      {saveError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">{saveError}</p>}

      {/* Account Suspension Warning / Notice if applicable */}
      {profile.status === 'SUSPENDED' && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Account Temporarily Suspended</p>
            <p className="mt-0.5">Vehicle publishing and new bookings are restricted until admin document review is completed.</p>
          </div>
        </div>
      )}

      {/* 1. Vendor Profile & Verification Status */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="p-5 border-b bg-slate-50 flex justify-between items-center">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Owner Profile & KYC Information</h3>
            <p className="text-xs text-slate-500">Manage your partner identity, address, and verification credentials</p>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingProfile(!isEditingProfile)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Edit3 className="h-3.5 w-3.5 text-[#FF7A00]" />
            {isEditingProfile ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        <div className="flex items-center gap-4 px-6 pt-5">
          <div className="w-[76px] h-[76px] rounded-full overflow-hidden bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
            {ownerData?.avatarUrl ? <img src={ownerData.avatarUrl} alt="Profile photo" className="w-full h-full object-cover" /> : <User size={30} />}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Profile photo</p>
            <p className="text-xs text-slate-500 mb-2">JPG, PNG or WebP, up to 5 MB</p>
            <label className="relative inline-flex px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold cursor-pointer focus-within:ring-2 focus-within:ring-orange-500">
              {avatarUploading ? 'Uploading…' : ownerData?.avatarUrl ? 'Change photo' : 'Add photo'}
              <input className="absolute inset-0 opacity-0 w-full cursor-pointer" type="file" accept="image/jpeg,image/png,image/webp" disabled={avatarUploading} onChange={handleAvatarChange} />
            </label>
          </div>
        </div>
        <form onSubmit={handleSaveProfile} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Owner Full Name</label>
              <input
                type="text"
                disabled={!isEditingProfile}
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full border rounded-lg p-2.5 bg-slate-50 disabled:bg-slate-50 disabled:text-slate-700 font-medium"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Mobile Number</label>
              <input
                type="text"
                disabled
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full border rounded-lg p-2.5 bg-slate-50 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Email Address</label>
              <input
                type="email"
                disabled={!isEditingProfile}
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full border rounded-lg p-2.5 bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Account Verification Status</label>
              <div className="flex items-center gap-2 p-2.5 rounded-lg border bg-slate-50 text-slate-700 font-semibold">
                <ShieldCheck className="h-4 w-4" />
                <span>{ownerData?.kycStatus || ownerData?.ownerProfile?.kycStatus || 'Check KYC status section'}</span>
              </div>
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Business Name (Fleet / Firm)</label>
              <input
                type="text"
                disabled={!isEditingProfile}
                value={profile.businessName}
                onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                className="w-full border rounded-lg p-2.5 bg-slate-50 font-medium"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Tax ID / GSTIN / PAN</label>
              <input
                type="text"
                disabled={!isEditingProfile}
                value={profile.taxId}
                onChange={(e) => setProfile({ ...profile, taxId: e.target.value })}
                className="w-full border rounded-lg p-2.5 bg-slate-50 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">Business / Fleet Address</label>
            <input
              type="text"
              disabled
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              className="w-full border rounded-lg p-2.5 bg-slate-50"
            />
          </div>

          {isEditingProfile && (
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 cd-vendor-brand-gradient text-white rounded-lg font-semibold hover:opacity-95 shadow-sm"
              >
                <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* 2. Bank and Settlement Verification */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="p-5 border-b bg-slate-50 flex justify-between items-center">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Bank & Payout Account</h3>
            <p className="text-xs text-slate-500">Your saved payout account details and verification status.</p>
          </div>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${payoutAccount?.isVerified ? 'bg-emerald-50 text-emerald-700' : payoutAccount ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-700'}`}>
            {payoutAccount ? (payoutAccount.isVerified ? 'Verified' : 'Verification pending') : 'No account saved'}
          </span>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border bg-slate-50">
              <span className="text-slate-400 block">Bank Name</span>
              <p className="font-bold text-slate-900 mt-1">{payoutAccount?.bankName || payoutAccount?.accountType || 'Not provided'}</p>
            </div>

            <div className="p-4 rounded-xl border bg-slate-50">
              <span className="text-slate-400 block">Account Number</span>
              <p className="font-mono font-bold text-slate-900 mt-1">{payoutAccount?.accountNumber || 'Not provided'}</p>
            </div>

            <div className="p-4 rounded-xl border bg-slate-50">
              <span className="text-slate-400 block">IFSC Code</span>
              <p className="font-mono font-bold text-slate-900 mt-1">{payoutAccount?.ifscCode || 'Not provided'}</p>
            </div>
            <div className="p-4 rounded-xl border bg-slate-50">
              <span className="text-slate-400 block">Account Holder</span>
              <p className="font-bold text-slate-900 mt-1">{payoutAccount?.accountHolderName || 'Not provided'}</p>
            </div>
            {payoutAccount?.upiId && <div className="p-4 rounded-xl border bg-slate-50">
              <span className="text-slate-400 block">UPI ID</span>
              <p className="font-mono font-bold text-slate-900 mt-1">{payoutAccount.upiId}</p>
            </div>}
          </div>
        </div>
      </div>

      {/* 3. Settings & Preferences */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="p-5 border-b bg-slate-50">
          <h3 className="text-sm font-bold text-slate-900">Portal Settings & Preferences</h3>
          <p className="text-xs text-slate-500">Notification preference saving is not available in the backend.</p>
        </div>

        <div className="p-6 divide-y text-xs">
          {/* Notification Preferences */}
          <div className="py-3.5 flex justify-between items-center">
            <div>
              <p className="font-bold text-slate-900">Push Notifications & Booking Alerts</p>
              <p className="text-slate-500 text-[11px]">Receive instant alerts on new bookings, pickups, and return reminders.</p>
            </div>
            <input
              type="checkbox"
              disabled
              checked={settings.pushNotif}
              onChange={(e) => setSettings({ ...settings, pushNotif: e.target.checked })}
              className="h-4 w-4 rounded accent-[#FF7A00]-600"
            />
          </div>

          <div className="py-3.5 flex justify-between items-center">
            <div>
              <p className="font-bold text-slate-900">WhatsApp Dispatch & Settlement Updates</p>
              <p className="text-slate-500 text-[11px]">Get daily payout summaries and customer communication via WhatsApp.</p>
            </div>
            <input
              type="checkbox"
              disabled
              checked={settings.whatsappUpdates}
              onChange={(e) => setSettings({ ...settings, whatsappUpdates: e.target.checked })}
              className="h-4 w-4 rounded accent-[#FF7A00]-600"
            />
          </div>

          {/* Session & Security */}
          <div className="py-4 flex justify-between items-center">
            <div>
              <p className="font-bold text-slate-900">Password & Security</p>
              <p className="text-slate-500 text-[11px]">Manage your portal login credentials and active sessions.</p>
            </div>
            <button
              type="button"
              disabled
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Password change unavailable
            </button>
          </div>

          {/* Logout Action */}
          <div className="pt-4 flex justify-between items-center">
            <div>
              <p className="font-bold text-rose-600">Logout from Partner Portal</p>
              <p className="text-slate-500 text-[11px]">End current vendor session securely.</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
