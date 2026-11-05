import React, { useState, useEffect } from 'react';
import {
  Search,
  UserCheck,
  Shield,
  Phone,
  Mail,
  Award,
  Ban,
  RefreshCw,
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import { usersApi } from '../services/usersApi.js';
import { kycApi } from '../services/kycApi.js';
import { adaptCustomer, normalizeMediaUrl } from '../utils/adapters.js';

export const CustomersView = ({ customers: initialCustomers }) => {
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(!initialCustomers);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerDetails, setCustomerDetails] = useState(null);
  const [customerKyc, setCustomerKyc] = useState(null);
  const [loadingCustomer, setLoadingCustomer] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState(null);

  const fetchCustomers = async () => {
    setIsLoading(true);
    try {
      const res = await usersApi.getCustomers({ limit: 100 });
      const raw = Array.isArray(res?.data) ? res.data : res?.data?.users || res?.data?.customers || [];
      setCustomers(raw.map(adaptCustomer).filter(Boolean));
    } catch (err) {
      console.error('Failed to load customers:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCustomer = async (c) => {
    setSelectedCustomer(c);
    setCustomerDetails(null);
    setCustomerKyc(null);
    setLoadingCustomer(true);

    try {
      let kycId = c.kycId;
      if (c.id) {
        try {
          const userRes = await usersApi.getById(c.id);
          const fullUser = userRes?.data || userRes;
          if (fullUser) {
            setCustomerDetails(fullUser);
            const kyc = fullUser.kycVerifications?.[0];
            if (kyc?.id) {
              kycId = kyc.id;
            }
          }
        } catch (uErr) {
          console.warn('Customer profile fetch notice:', uErr);
        }
      }

      if (!kycId && c.id) {
        try {
          const pendingRes = await kycApi.listPending();
          const pendingList = Array.isArray(pendingRes?.data) ? pendingRes.data : Array.isArray(pendingRes) ? pendingRes : [];
          const match = pendingList.find((p) => p.userId === c.id || p.user?.id === c.id);
          if (match?.id) {
            kycId = match.id;
            setCustomerKyc(match);
          }
        } catch (pErr) {
          console.warn('Customer pending KYC check notice:', pErr);
        }
      }

      if (kycId) {
        const kycRes = await kycApi.getById(kycId);
        const data = kycRes?.data || kycRes;
        if (data) {
          setCustomerKyc(data);
        }
      }
    } catch (err) {
      console.warn('Customer KYC details fetch notice:', err);
    } finally {
      setLoadingCustomer(false);
    }
  };

  useEffect(() => {
    if (initialCustomers && initialCustomers.length > 0) {
      setCustomers(initialCustomers);
    } else {
      fetchCustomers();
    }
  }, [initialCustomers]);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.email && c.email.toLowerCase().includes(search.toLowerCase())) ||
      c.phone.includes(search)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">
            Registered Customers & Drivers
          </h1>
          <p className="text-xs text-[#8ba398] mt-0.5">
            Full Prisma profile parity: verified driving licenses, Digilocker status, booking history, and driver accounts.
          </p>
        </div>

        <button
          onClick={fetchCustomers}
          className="px-3.5 py-2.5 rounded-xl bg-[#121e19] hover:bg-[#172721] border border-[#1c3229] text-xs font-semibold text-[#8ba398] hover:text-white flex items-center gap-2 transition-colors self-start sm:self-auto"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin text-[#00D26A]' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-[#121e19] border border-[#1c3229] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search size={16} className="absolute left-3 top-3 text-[#577064]" />
          <input
            type="text"
            placeholder="Search by name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#0a110e] border border-[#1c3229] rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-[#577064] focus:outline-none focus:border-[#00D26A]"
          />
        </div>
        <span className="text-xs text-[#8ba398]">
          Total Registered Drivers: <strong className="text-white font-semibold">{customers.length}</strong>
        </span>
      </div>

      {/* Grid of Customer Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((c) => (
          <div
            key={c.id}
            onClick={() => handleOpenCustomer(c)}
            className="bg-[#121e19] border border-[#1c3229] rounded-2xl p-4 space-y-3.5 hover:border-[#00D26A]/60 hover:bg-[#14231d] cursor-pointer transition-all duration-150 group flex flex-col justify-between select-none shadow-md"
            title="Click to view Customer KYC & Driver Profile"
          >
            <div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#00D26A] to-emerald-700 flex items-center justify-center font-bold text-black text-sm shrink-0 ring-2 ring-[#00D26A]/30 group-hover:scale-105 transition-transform">
                  {c.name ? c.name[0].toUpperCase() : 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white text-sm truncate flex items-center gap-1.5 group-hover:text-[#00D26A] transition-colors">
                    <span>{c.name}</span>
                    {c.isKycVerified && (
                      <span title="KYC Verified Driver">
                        <CheckCircle2 size={13} className="text-[#00D26A]" />
                      </span>
                    )}
                  </h3>
                  <span className="text-[10px] text-[#577064] font-mono block truncate">{c.id}</span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-[#8ba398] border-t border-[#1c3229] pt-3 mt-3">
                <div className="flex items-center gap-2">
                  <Mail size={13} className="text-[#00D26A] shrink-0" />
                  <span className="truncate">{c.email || 'No email provided'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone size={13} className="text-[#00D26A] shrink-0" />
                  <span className="font-mono text-white">{c.phone}</span>
                </div>
              </div>

              {/* Driving License block */}
              <div className="bg-[#0a110e] p-2 rounded-xl border border-[#1c3229]/60 mt-3 text-[11px] space-y-0.5">
                <div className="flex justify-between">
                  <span className="text-[#577064]">Driving License:</span>
                  <span className="font-mono text-white font-semibold">{c.licenseNumber || 'Not submitted'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#577064]">KYC Status:</span>
                  <span
                    className={`font-bold inline-flex items-center gap-1 ${
                      c.kycStatus === 'VERIFIED'
                        ? 'text-[#00D26A]'
                        : c.kycStatus === 'REJECTED'
                        ? 'text-rose-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {c.kycStatus === 'VERIFIED' ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                    <span>{c.kycStatus}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#1c3229] text-xs">
              <div>
                <p className="text-[10px] text-[#577064]">Status</p>
                <p className="font-semibold text-white">{c.status || 'ACTIVE'}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[#00D26A] font-semibold opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
                  <Eye size={11} /> KYC
                </span>
                <p className="font-semibold text-[#00D26A] text-right">
                  {c.bookingsCount || 0} trips
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* KYC / Customer Dossier Modal */}
      {selectedCustomer && (() => {
        const docsList = Array.isArray(customerKyc?.documents) ? customerKyc.documents : [];
        const dlFront = docsList.find((d) => d.documentType === 'DRIVING_LICENSE_FRONT');
        const dlBack = docsList.find((d) => d.documentType === 'DRIVING_LICENSE_BACK');
        const idFront = docsList.find((d) => ['AADHAAR_FRONT', 'PASSPORT_FRONT', 'VOTER_ID_FRONT'].includes(d.documentType));
        const idBack = docsList.find((d) => ['AADHAAR_BACK', 'PASSPORT_BACK', 'VOTER_ID_BACK'].includes(d.documentType));
        const otherDocs = docsList.filter((d) => ![
          'DRIVING_LICENSE_FRONT',
          'DRIVING_LICENSE_BACK',
          'AADHAAR_FRONT',
          'PASSPORT_FRONT',
          'VOTER_ID_FRONT',
          'AADHAAR_BACK',
          'PASSPORT_BACK',
          'VOTER_ID_BACK',
        ].includes(d.documentType));

        const selfieRecord = customerKyc?.selfieVerifications?.[0] || (customerDetails?.selfieUrl ? { selfieUrl: customerDetails.selfieUrl } : null);

        const profile = customerDetails?.customerProfile;
        const realDlNumber = profile?.licenseNumber || selectedCustomer.licenseNumber || dlFront?.documentNumber;
        const realExpiry = profile?.licenseExpiryAt || dlFront?.expiresAt;
        const realDob = customerDetails?.dateOfBirth || selectedCustomer.dateOfBirth;
        const realAadhaar = profile?.aadhaarNumberMasked || selectedCustomer.aadhaarMasked || idFront?.documentNumber;
        const realEmergency = profile?.emergencyPhone || selectedCustomer.emergencyPhone
          ? `${profile?.emergencyName || selectedCustomer.emergencyName || 'Emergency'}: ${profile?.emergencyPhone || selectedCustomer.emergencyPhone}`
          : profile?.emergencyName || selectedCustomer.emergencyName || null;
        const realCategories = profile?.licenseCategories || selectedCustomer.licenseCategories || [];

        const renderDocCard = (title, doc, defaultType) => {
          if (doc && doc.fileUrl) {
            const normalizedUrl = normalizeMediaUrl(doc.fileUrl);
            const isVerified = doc.verificationStatus === 'VERIFIED';
            return (
              <div key={title} className="bg-[#121e19] p-3 rounded-xl border border-[#1c3229] flex flex-col justify-between space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-white truncate">{title}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    isVerified
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : doc.verificationStatus === 'REJECTED'
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                  }`}>
                    {doc.verificationStatus || 'UNDER_REVIEW'}
                  </span>
                </div>

                <div
                  className="h-32 bg-[#0a110e] rounded-lg overflow-hidden border border-[#1c3229] relative group cursor-pointer flex items-center justify-center"
                  onClick={() => setLightboxMedia({
                    url: normalizedUrl,
                    title,
                    type: doc.documentType || defaultType,
                    docNumber: doc.documentNumber,
                    expiresAt: doc.expiresAt,
                    status: doc.verificationStatus || 'SUBMITTED',
                  })}
                >
                  <img
                    src={normalizedUrl}
                    alt={title}
                    className="max-h-full max-w-full object-contain p-1 transition-transform group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-semibold">
                    <Eye size={13} className="text-[#00D26A]" />
                    <span>View Full Size</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#8ba398] pt-1 border-t border-[#1c3229]/60">
                  <span className="font-mono text-zinc-300 truncate max-w-[130px]">
                    {doc.documentNumber ? `ID: ${doc.documentNumber}` : 'Uploaded Proof'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLightboxMedia({
                      url: normalizedUrl,
                      title,
                      type: doc.documentType || defaultType,
                      docNumber: doc.documentNumber,
                      expiresAt: doc.expiresAt,
                      status: doc.verificationStatus || 'SUBMITTED',
                    })}
                    className="text-[#00D26A] hover:underline inline-flex items-center gap-1 font-semibold text-[11px]"
                  >
                    <span>Inspect</span>
                    <ExternalLink size={10} />
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div key={title} className="bg-[#121e19]/60 p-3 rounded-xl border border-dashed border-[#1c3229] flex flex-col justify-between space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-[#8ba398]">{title}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded text-zinc-500 bg-zinc-800/40 font-mono">Not Uploaded</span>
              </div>
              <div className="h-32 bg-[#0a110e]/50 rounded-lg border border-dashed border-[#1c3229]/60 flex flex-col items-center justify-center p-3 text-center">
                <FileText size={24} className="text-[#577064] mb-1 opacity-60" />
                <span className="text-xs text-[#8ba398] font-medium">No Document Uploaded</span>
                <span className="text-[10px] text-[#577064] mt-0.5">Pending user submission</span>
              </div>
              <div className="text-[10px] text-[#577064] text-center pt-1 border-t border-transparent">
                Not provided in record
              </div>
            </div>
          );
        };

        return (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl w-full max-w-3xl p-5 sm:p-6 space-y-4 shadow-2xl relative max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-[#1c3229] pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#00D26A] to-emerald-700 flex items-center justify-center font-bold text-black text-sm">
                    {selectedCustomer.name ? selectedCustomer.name[0].toUpperCase() : 'U'}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                      <span>{selectedCustomer.name}</span>
                      {selectedCustomer.isKycVerified && <CheckCircle2 size={14} className="text-[#00D26A]" />}
                      {loadingCustomer && <Loader2 size={13} className="animate-spin text-[#00D26A]" />}
                    </h3>
                    <p className="text-xs text-[#8ba398]">{selectedCustomer.phone} • {selectedCustomer.email || 'No email'}</p>
                  </div>
                </div>
                <button
                  onClick={() => { setSelectedCustomer(null); setCustomerDetails(null); setCustomerKyc(null); }}
                  className="text-[#8ba398] hover:text-white p-1 rounded-lg hover:bg-[#172721]"
                >
                  ✕
                </button>
              </div>

              {/* KYC & Identity Parameters Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 bg-[#121e19] border border-[#1c3229] rounded-xl text-xs">
                <div>
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">Driving License (DL)</span>
                  <span className="font-mono font-bold text-white text-sm">
                    {realDlNumber || <span className="text-zinc-500 font-normal">Not submitted</span>}
                  </span>
                </div>
                <div>
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">License Expiry Date</span>
                  <span className="text-white font-medium">
                    {realExpiry ? new Date(realExpiry).toLocaleDateString() : <span className="text-zinc-500">Not submitted</span>}
                  </span>
                </div>
                <div>
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">Date of Birth</span>
                  <span className="text-white font-medium">
                    {realDob ? new Date(realDob).toLocaleDateString() : <span className="text-zinc-500">Not provided</span>}
                  </span>
                </div>
                <div>
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">Aadhaar / ID (Masked)</span>
                  <span className="font-mono text-white">
                    {realAadhaar || <span className="text-zinc-500 font-sans">Not provided</span>}
                  </span>
                </div>
                <div>
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">Emergency Contact</span>
                  <span className="text-white">
                    {realEmergency || <span className="text-zinc-500">Not provided</span>}
                  </span>
                </div>
                <div>
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">KYC Status</span>
                  <span className={`font-bold inline-flex items-center gap-1 ${
                    selectedCustomer.kycStatus === 'VERIFIED'
                      ? 'text-[#00D26A]'
                      : selectedCustomer.kycStatus === 'REJECTED'
                      ? 'text-rose-400'
                      : 'text-amber-400'
                  }`}>
                    {selectedCustomer.kycStatus === 'VERIFIED' ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                    <span>{selectedCustomer.kycStatus || 'SUBMITTED'}</span>
                  </span>
                </div>
                <div>
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">Permitted Categories</span>
                  <span className="text-white font-mono">
                    {Array.isArray(realCategories) && realCategories.length > 0 ? realCategories.join(', ') : 'LMV, MCWG'}
                  </span>
                </div>
                <div>
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">Total Completed Rides</span>
                  <span className="font-bold text-[#00D26A] font-mono">{selectedCustomer.bookingsCount || 0}</span>
                </div>
                <div>
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">Account Status</span>
                  <span className="text-white font-semibold">{selectedCustomer.status || 'ACTIVE'}</span>
                </div>
              </div>

              {/* License & Selfie Preview */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[#00D26A] text-xs font-bold uppercase tracking-wider block">
                    Verification Documents & Live Selfie
                  </span>
                  <span className="text-[11px] text-[#8ba398]">
                    {docsList.length + (selfieRecord ? 1 : 0)} Documents Recorded
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {/* DL Front Side */}
                  {renderDocCard('Driving License (Front)', dlFront, 'DRIVING_LICENSE_FRONT')}

                  {/* DL Back Side */}
                  {renderDocCard('Driving License (Back)', dlBack, 'DRIVING_LICENSE_BACK')}

                  {/* Aadhaar / Govt ID Front */}
                  {renderDocCard('Govt ID / Aadhaar (Front)', idFront, 'AADHAAR_FRONT')}

                  {/* Aadhaar / Govt ID Back */}
                  {renderDocCard('Govt ID / Aadhaar (Back)', idBack, 'AADHAAR_BACK')}

                  {/* Live Liveness Selfie */}
                  {selfieRecord && selfieRecord.selfieUrl ? (
                    <div className="bg-[#121e19] p-3 rounded-xl border border-[#1c3229] flex flex-col justify-between space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-white">Live Liveness Selfie</span>
                        <span className="text-sky-400 text-[10px] font-bold bg-sky-500/10 px-2 py-0.5 rounded-full border border-sky-500/30">
                          {selfieRecord.faceMatchScore ? `Match ${selfieRecord.faceMatchScore}%` : 'Face Recorded'}
                        </span>
                      </div>
                      <div
                        className="h-32 bg-[#0a110e] rounded-lg overflow-hidden border border-[#1c3229] relative group cursor-pointer flex items-center justify-center"
                        onClick={() => setLightboxMedia({
                          url: normalizeMediaUrl(selfieRecord.selfieUrl),
                          title: 'Customer Live Selfie',
                          type: 'KYC_SELFIE',
                          status: selfieRecord.status || 'UNDER_REVIEW',
                        })}
                      >
                        <img
                          src={normalizeMediaUrl(selfieRecord.selfieUrl)}
                          alt="Selfie"
                          className="max-h-full max-w-full object-contain p-1 transition-transform group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-semibold">
                          <Eye size={13} className="text-[#00D26A]" />
                          <span>View Full Size</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#8ba398] pt-1 border-t border-[#1c3229]/60">
                        <span className="text-emerald-400 font-semibold text-[10px]">Live Selfie Photo</span>
                        <button
                          type="button"
                          onClick={() => setLightboxMedia({
                            url: normalizeMediaUrl(selfieRecord.selfieUrl),
                            title: 'Customer Live Selfie',
                            type: 'KYC_SELFIE',
                            status: selfieRecord.status || 'UNDER_REVIEW',
                          })}
                          className="text-[#00D26A] hover:underline inline-flex items-center gap-1 font-semibold text-[11px]"
                        >
                          <span>Inspect</span>
                          <ExternalLink size={10} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#121e19]/60 p-3 rounded-xl border border-dashed border-[#1c3229] flex flex-col justify-between space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-[#8ba398]">Live Liveness Selfie</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded text-zinc-500 bg-zinc-800/40 font-mono">Not Uploaded</span>
                      </div>
                      <div className="h-32 bg-[#0a110e]/50 rounded-lg border border-dashed border-[#1c3229]/60 flex flex-col items-center justify-center p-3 text-center">
                        <UserCheck size={24} className="text-[#577064] mb-1 opacity-60" />
                        <span className="text-xs text-[#8ba398] font-medium">No Selfie Uploaded</span>
                        <span className="text-[10px] text-[#577064] mt-0.5">Face check pending</span>
                      </div>
                      <div className="text-[10px] text-[#577064] text-center pt-1 border-t border-transparent">
                        Pending camera capture
                      </div>
                    </div>
                  )}

                  {/* Any extra documents */}
                  {otherDocs.map((doc) =>
                    renderDocCard(
                      doc.documentType?.replace(/_/g, ' ') || 'Additional ID Proof',
                      doc,
                      doc.documentType
                    )
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-[#1c3229]">
                <button
                  onClick={() => { setSelectedCustomer(null); setCustomerDetails(null); setCustomerKyc(null); }}
                  className="btn-glossy btn-glossy-emerald px-6 py-1.5 text-xs rounded-xl font-bold text-black"
                >
                  Close Dossier
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Lightbox Modal */}
      {lightboxMedia && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-md z-[70] flex items-center justify-center p-4 select-none"
          onClick={() => setLightboxMedia(null)}
        >
          <div
            className="bg-[#0e1713] border border-[#1c3229] rounded-2xl max-w-2xl w-full p-4 space-y-3 relative shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1c3229] pb-2.5">
              <div>
                <h4 className="text-sm font-bold text-white">{lightboxMedia.title}</h4>
                <p className="text-[11px] text-[#8ba398] font-mono">
                  {lightboxMedia.type || 'DOCUMENT'} {lightboxMedia.docNumber ? `• ID: ${lightboxMedia.docNumber}` : ''}
                </p>
              </div>
              <button
                onClick={() => setLightboxMedia(null)}
                className="text-[#8ba398] hover:text-white p-1 rounded-lg hover:bg-[#172721]"
              >
                ✕
              </button>
            </div>

            <div className="bg-[#050907] rounded-xl overflow-hidden border border-[#1c3229] max-h-[70vh] flex items-center justify-center p-2">
              <img
                src={lightboxMedia.url}
                alt={lightboxMedia.title}
                className="max-h-[66vh] w-auto max-w-full object-contain rounded-lg"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[#8ba398] pt-1">
              <span>Status: <strong className="text-white">{lightboxMedia.status || 'SUBMITTED'}</strong></span>
              <a
                href={lightboxMedia.url}
                target="_blank"
                rel="noreferrer"
                className="text-[#00D26A] hover:underline inline-flex items-center gap-1 font-semibold text-xs"
              >
                <span>Open Original Image</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
