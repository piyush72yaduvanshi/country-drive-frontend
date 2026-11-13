import React, { useState, useEffect } from 'react';
import {
  Users,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Search,
  Filter,
  RefreshCw,
  Phone,
  Mail,
  FileText,
  AlertCircle,
  Key,
  UserCheck,
  Ban,
  ShieldAlert,
  Loader2,
  CheckSquare,
  Square,
  ExternalLink,
} from 'lucide-react';
import { usersApi } from '../services/usersApi.js';
import { kycApi } from '../services/kycApi.js';
import { adaptCustomer, normalizeMediaUrl } from '../utils/adapters.js';

export const UsersKycView = ({ searchQuery = '' }) => {
  const [customers, setCustomers] = useState([]);
  const [pendingKyc, setPendingKyc] = useState([]);
  const [pendingKycError, setPendingKycError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [filterKyc, setFilterKyc] = useState('ALL'); // 'ALL' | 'VERIFIED' | 'PENDING' | 'REJECTED'
  const [filterRole, setFilterRole] = useState('ALL'); // 'ALL' | 'CUSTOMER' | 'HOST' | 'ADMIN' | 'SUPPORT'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [kycDetails, setKycDetails] = useState(null);
  const [loadingKyc, setLoadingKyc] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [approvedCategories, setApprovedCategories] = useState(['LMV', 'MCWG']);
  const [rejectionReason, setRejectionReason] = useState('Document image blurry or illegible');
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState(null);

  useEffect(() => setSearchTerm(searchQuery || ''), [searchQuery]);

  // Admin Role & Password Modals
  const [statusDialogUser, setStatusDialogUser] = useState(null);
  const [newStatus, setNewStatus] = useState('ACTIVE');
  const [statusReason, setStatusReason] = useState('');

  const [roleDialogUser, setRoleDialogUser] = useState(null);
  const [newRole, setNewRole] = useState('ADMIN');

  const [passwordDialogUser, setPasswordDialogUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const [noticeMsg, setNoticeMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const fetchUsers = async () => {
    setIsLoading(true);
    const [usersResult, kycResult] = await Promise.allSettled([
      usersApi.list({ limit: 100 }),
      kycApi.listPending(),
    ]);
    try {
      if (usersResult.status === 'rejected') throw usersResult.reason;
      const res = usersResult.value;
      const raw = Array.isArray(res?.data) ? res.data : res?.data?.users || [];
      const adapted = raw.map(adaptCustomer).filter(Boolean);
      setCustomers(adapted);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setIsLoading(false);
    }

    if (kycResult.status === 'fulfilled') {
      const rows = Array.isArray(kycResult.value?.data)
        ? kycResult.value.data
        : Array.isArray(kycResult.value)
          ? kycResult.value
          : [];
      setPendingKyc(rows);
      setPendingKycError('');
    } else {
      setPendingKycError(kycResult.reason?.message || 'Failed to load pending KYC requests.');
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openReviewModal = async (user) => {
    setSelectedUser(user);
    setKycDetails(null);
    setShowRejectInput(false);
    setErrorMsg(null);
    setNoticeMsg(null);
    setRejectionReason('');
    const initialCats = Array.isArray(user.licenseCategories) && user.licenseCategories.length > 0
      ? user.licenseCategories
      : ['LMV', 'MCWG'];
    setApprovedCategories(initialCats);

    setLoadingKyc(true);
    try {
      let kycId = user.kycId;
      let userProfile = null;

      // Also fetch full user details if user id exists to get latest profile & kycVerifications
      if (user.id) {
        try {
          const userRes = await usersApi.getById(user.id);
          const fullUser = userRes?.data || userRes;
          if (fullUser) {
            userProfile = fullUser.customerProfile;
            const kyc = fullUser.kycVerifications?.[0];
            if (kyc?.id && !kycId) {
              kycId = kyc.id;
            }
            setSelectedUser((prev) => ({
              ...prev,
              ...fullUser,
              licenseNumber: userProfile?.licenseNumber ?? prev?.licenseNumber,
              licenseExpiryAt: userProfile?.licenseExpiryAt ?? prev?.licenseExpiryAt,
              licenseCategories: userProfile?.licenseCategories ?? prev?.licenseCategories,
              aadhaarMasked: userProfile?.aadhaarNumberMasked ?? prev?.aadhaarMasked,
              emergencyName: userProfile?.emergencyName ?? prev?.emergencyName,
              emergencyPhone: userProfile?.emergencyPhone ?? prev?.emergencyPhone,
              emergencyRelation: userProfile?.emergencyRelation ?? prev?.emergencyRelation,
              dateOfBirth: fullUser.dateOfBirth ?? prev?.dateOfBirth,
              kycId: kycId || prev?.kycId,
            }));

            if (Array.isArray(userProfile?.licenseCategories) && userProfile.licenseCategories.length > 0) {
              setApprovedCategories(userProfile.licenseCategories);
            }
          }
        } catch (uErr) {
          console.warn('KYC user profile fetch notice:', uErr);
        }
      }

      // If kycId is not yet found, check pending KYC applications
      if (!kycId && user.id) {
        try {
          const pendingRes = await kycApi.listPending();
          const pendingList = Array.isArray(pendingRes?.data)
            ? pendingRes.data
            : Array.isArray(pendingRes)
            ? pendingRes
            : [];
          const match = pendingList.find((p) => p.userId === user.id || p.user?.id === user.id);
          if (match?.id) {
            kycId = match.id;
            setKycDetails(match);
          }
        } catch (pErr) {
          console.warn('Pending KYC fetch notice:', pErr);
        }
      }

      if (kycId) {
        const res = await kycApi.getById(kycId);
        const data = res?.data || res;
        if (data) {
          setKycDetails(data);
          if (data.user?.customerProfile) {
            const cp = data.user.customerProfile;
            setSelectedUser((prev) => ({
              ...prev,
              licenseNumber: cp.licenseNumber ?? prev?.licenseNumber,
              licenseExpiryAt: cp.licenseExpiryAt ?? prev?.licenseExpiryAt,
              licenseCategories: cp.licenseCategories ?? prev?.licenseCategories,
              aadhaarMasked: cp.aadhaarNumberMasked ?? prev?.aadhaarMasked,
              emergencyName: cp.emergencyName ?? prev?.emergencyName,
              emergencyPhone: cp.emergencyPhone ?? prev?.emergencyPhone,
              emergencyRelation: cp.emergencyRelation ?? prev?.emergencyRelation,
              dateOfBirth: data.user.dateOfBirth ?? prev?.dateOfBirth,
              kycId,
            }));
            if (Array.isArray(cp.licenseCategories) && cp.licenseCategories.length > 0) {
              setApprovedCategories(cp.licenseCategories);
            }
          }
        }
      }
    } catch (err) {
      console.warn('KYC detail fetch notice:', err.message);
    } finally {
      setLoadingKyc(false);
    }
  };

  const handleApproveKyc = async () => {
    if (!selectedUser) return;
    setActionLoading(true);
    setErrorMsg(null);
    try {
      const kycId = selectedUser.kycId || selectedUser.id;
      await kycApi.approveKyc(kycId, { approvedCategories });
      setPendingKyc((prev) => prev.filter((request) => request.id !== kycId));
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === selectedUser.id
            ? { ...c, isKycVerified: true, kycStatus: 'VERIFIED', licenseCategories: approvedCategories }
            : c
        )
      );
      setNoticeMsg(`KYC verified successfully for categories: ${approvedCategories.join(', ')}`);
      setSelectedUser(null);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to approve KYC');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectKyc = async () => {
    if (!selectedUser) return;
    if (!rejectionReason || rejectionReason.trim().length < 5) {
      setErrorMsg('Rejection reason must be at least 5 characters');
      return;
    }
    setActionLoading(true);
    setErrorMsg(null);
    try {
      const kycId = selectedUser.kycId || selectedUser.id;
      await kycApi.rejectKyc(kycId, { reason: rejectionReason });
      setPendingKyc((prev) => prev.filter((request) => request.id !== kycId));
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === selectedUser.id
            ? { ...c, isKycVerified: false, kycStatus: 'REJECTED' }
            : c
        )
      );
      setNoticeMsg('KYC submission marked as REJECTED');
      setSelectedUser(null);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to reject KYC');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!statusDialogUser) return;
    setActionLoading(true);
    try {
      await usersApi.updateStatus(statusDialogUser.id, {
        status: newStatus,
        reason: statusReason || `Admin changed status to ${newStatus}`,
      });
      setCustomers((prev) =>
        prev.map((c) => (c.id === statusDialogUser.id ? { ...c, status: newStatus } : c))
      );
      setNoticeMsg(`User status updated to ${newStatus}`);
      setStatusDialogUser(null);
    } catch (err) {
      alert(err.message || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignRole = async () => {
    if (!roleDialogUser) return;
    setActionLoading(true);
    try {
      await usersApi.assignAdminRole(roleDialogUser.id, { role: newRole });
      setCustomers((prev) =>
        prev.map((c) => (c.id === roleDialogUser.id ? { ...c, role: newRole } : c))
      );
      setNoticeMsg(`Assigned role ${newRole} to user`);
      setRoleDialogUser(null);
    } catch (err) {
      alert(err.message || 'Failed to assign role');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!passwordDialogUser) return;
    if (newPassword.length < 8) {
      alert('Password must be at least 8 characters');
      return;
    }
    setActionLoading(true);
    try {
      await usersApi.resetPassword(passwordDialogUser.id, {
        newPassword,
        confirmPassword: newPassword,
      });
      alert('Password reset successfully!');
      setPasswordDialogUser(null);
      setNewPassword('');
    } catch (err) {
      alert(err.message || 'Failed to reset password');
    } finally {
      setActionLoading(false);
    }
  };

  const toggleCategory = (cat) => {
    if (approvedCategories.includes(cat)) {
      setApprovedCategories(approvedCategories.filter((c) => c !== cat));
    } else {
      setApprovedCategories([...approvedCategories, cat]);
    }
  };

  const filtered = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm) ||
      (c.email && c.email.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesKyc =
      filterKyc === 'ALL' ||
      (filterKyc === 'VERIFIED' && c.kycStatus === 'VERIFIED') ||
      (filterKyc === 'PENDING' && ['PENDING', 'UNDER_REVIEW', 'SUBMITTED'].includes(c.kycStatus)) ||
      (filterKyc === 'REJECTED' && c.kycStatus === 'REJECTED');

    const matchesRole =
      filterRole === 'ALL' ||
      c.role?.toUpperCase() === filterRole.toUpperCase();

    return matchesSearch && matchesKyc && matchesRole;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">
            User Accounts & KYC Verification
          </h1>
          <p className="text-xs text-[#8ba398] mt-0.5">
            Manage customer identity verification (Driving License, Digilocker, Aadhaar), roles, and security statuses.
          </p>
        </div>

        <button
          onClick={fetchUsers}
          className="px-3.5 py-2.5 rounded-xl bg-[#121e19] hover:bg-[#172721] border border-[#1c3229] text-xs font-semibold text-[#8ba398] hover:text-white flex items-center gap-2 transition-colors self-start sm:self-auto"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin text-[#00D26A]' : ''} />
          <span>Refresh Users</span>
        </button>
      </div>

      {noticeMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} />
            <span>{noticeMsg}</span>
          </div>
          <button onClick={() => setNoticeMsg(null)} className="text-[#8ba398] hover:text-white">✕</button>
        </div>
      )}

      <section className="space-y-3 rounded-2xl border border-[#1c3229] bg-[#121e19] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white">Pending KYC Requests ({pendingKyc.length})</h2>
            <p className="mt-1 text-xs text-[#8ba398]">Customer and vendor identity submissions waiting for review.</p>
          </div>
          <button
            type="button"
            onClick={fetchUsers}
            className="rounded-lg border border-[#294337] p-2 text-[#8ba398] hover:text-white"
            title="Refresh pending KYC requests"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
        {pendingKycError && <p role="alert" className="text-xs text-rose-400">{pendingKycError}</p>}
        {!pendingKycError && pendingKyc.length === 0 && (
          <p className="rounded-xl border border-dashed border-[#294337] p-4 text-center text-xs text-[#8ba398]">
            No pending KYC requests.
          </p>
        )}
        {pendingKyc.map((request) => (
          <button
            type="button"
            key={request.id}
            onClick={() => openReviewModal({
              id: request.user?.id || request.userId,
              kycId: request.id,
              kycStatus: request.status,
              name: request.user?.name || 'Unknown user',
              phone: request.user?.phone || '',
              email: request.user?.email || '',
              role: request.user?.role || 'CUSTOMER',
              dateOfBirth: request.user?.dateOfBirth,
              customerProfile: request.user?.customerProfile,
              ownerProfile: request.user?.ownerProfile,
            })}
            className="flex w-full items-center justify-between gap-4 rounded-xl border border-[#294337] bg-[#0a110e] p-3 text-left hover:border-[#00D26A]/60"
          >
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold text-white">
                {request.user?.name || 'Unknown user'} <span className="text-[#00D26A]">({request.user?.role || 'CUSTOMER'})</span>
              </span>
              <span className="mt-1 block text-[11px] text-[#8ba398]">
                {request.user?.phone || 'No phone'} · {request.documents?.length || 0} document(s) · Submitted {request.submittedAt ? new Date(request.submittedAt).toLocaleDateString() : 'date unavailable'}
              </span>
              {request.user?.ownerProfile?.businessName && (
                <span className="mt-1 block text-[11px] text-[#8ba398]">{request.user.ownerProfile.businessName}</span>
              )}
            </span>
            <span className="shrink-0 rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-300">{request.status}</span>
          </button>
        ))}
      </section>

      {/* Filter & Search Bar */}
      <div className="bg-[#121e19] border border-[#1c3229] p-4 rounded-2xl flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#577064]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, phone or email..."
            className="w-full bg-[#0a110e] border border-[#1c3229] focus:border-[#00D26A] rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-[#577064] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* KYC Status Filter */}
          <div className="flex items-center gap-1 bg-[#0a110e] p-1 rounded-xl border border-[#1c3229]">
            {['ALL', 'VERIFIED', 'PENDING', 'REJECTED'].map((st) => (
              <button
                key={st}
                onClick={() => setFilterKyc(st)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  filterKyc === st
                    ? 'bg-[#00D26A] text-black font-bold'
                    : 'text-[#8ba398] hover:text-white'
                }`}
              >
                {st === 'ALL' ? 'All KYC' : st}
              </button>
            ))}
          </div>

          {/* Role Filter */}
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="bg-[#0a110e] border border-[#1c3229] text-xs text-white rounded-xl px-3 py-2 focus:outline-none focus:border-[#00D26A]"
          >
            <option value="ALL">All Roles</option>
            <option value="CUSTOMER">CUSTOMER</option>
            <option value="HOST">HOST</option>
            <option value="ADMIN">ADMIN</option>
            <option value="SUPPORT">SUPPORT</option>
          </select>
        </div>
      </div>

      {/* User Table */}
      <div className="bg-[#121e19] border border-[#1c3229] rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1c3229] text-[#577064] font-semibold uppercase tracking-wider bg-[#0a110e]">
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Driving License</th>
                <th className="py-3.5 px-4">KYC Status</th>
                <th className="py-3.5 px-4 text-center">Account</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1c3229]/60 text-white">
              {filtered.length > 0 ? (
                filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => openReviewModal(c)}
                    className="hover:bg-[#1a2e24] cursor-pointer transition-all duration-150 group select-none"
                    title="Click anywhere on this user to open their KYC Dossier"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#00D26A] to-emerald-700 flex items-center justify-center font-bold text-black text-xs shrink-0 group-hover:scale-105 group-hover:ring-2 group-hover:ring-[#00D26A]/50 transition-all">
                          {c.name ? c.name[0].toUpperCase() : 'U'}
                        </div>
                        <div>
                          <div className="font-semibold text-white group-hover:text-[#00D26A] transition-colors flex items-center gap-1.5">
                            <span>{c.name}</span>
                            <Eye size={12} className="text-[#00D26A] opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                          <div className="text-[11px] text-[#8ba398] font-mono">ID: {c.id.slice(0, 8)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-white font-mono">
                        <Phone size={11} className="text-[#00D26A]" />
                        <span>{c.phone}</span>
                      </div>
                      <div className="text-[11px] text-[#8ba398]">{c.email}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#172721] border border-[#1c3229] text-[#00D26A]">
                        {c.role || 'CUSTOMER'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-mono text-white font-semibold">{c.licenseNumber || 'Not submitted'}</div>
                      <div className="text-[11px] text-[#8ba398]">
                        Aadhaar: {c.aadhaarMasked || '•••• •••• ••••'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          c.kycStatus === 'VERIFIED'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : c.kycStatus === 'REJECTED'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {c.kycStatus === 'VERIFIED' ? (
                          <CheckCircle2 size={11} />
                        ) : c.kycStatus === 'REJECTED' ? (
                          <XCircle size={11} />
                        ) : (
                          <Clock size={11} />
                        )}
                        <span>{c.kycStatus}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          c.status === 'ACTIVE'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : c.status === 'BLOCKED'
                            ? 'bg-rose-500/10 text-rose-400'
                            : 'bg-amber-500/10 text-amber-400'
                        }`}
                      >
                        {c.status || 'ACTIVE'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openReviewModal(c)}
                          className="px-2.5 py-1 rounded-lg bg-[#172721] hover:bg-[#00D26A] hover:text-black border border-[#1c3229] text-[#00D26A] transition-colors text-xs font-semibold inline-flex items-center gap-1 shadow-sm"
                          title="Open KYC Dossier"
                        >
                          <Eye size={12} />
                          <span>KYC</span>
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setStatusDialogUser(c);
                            setNewStatus(c.status || 'ACTIVE');
                          }}
                          className="p-1.5 text-[#8ba398] hover:text-white rounded-lg bg-[#0a110e] border border-[#1c3229] hover:border-zinc-500 transition-colors"
                          title="Change Account Status"
                        >
                          <Ban size={13} />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setRoleDialogUser(c);
                            setNewRole(c.role || 'CUSTOMER');
                          }}
                          className="p-1.5 text-[#8ba398] hover:text-[#00D26A] rounded-lg bg-[#0a110e] border border-[#1c3229] hover:border-[#00D26A]/50 transition-colors"
                          title="Assign Role"
                        >
                          <UserCheck size={13} />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setPasswordDialogUser(c);
                            setNewPassword('');
                          }}
                          className="p-1.5 text-[#8ba398] hover:text-amber-400 rounded-lg bg-[#0a110e] border border-[#1c3229] hover:border-amber-500/50 transition-colors"
                          title="Reset Password"
                        >
                          <Key size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#8ba398]">
                    No users found matching the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* KYC Verification Inspection Modal */}
      {selectedUser && (() => {
        const docsList = Array.isArray(kycDetails?.documents) ? kycDetails.documents : [];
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

        const selfieRecord = kycDetails?.selfieVerifications?.[0] || (selectedUser?.selfieUrl ? { selfieUrl: selectedUser.selfieUrl, status: 'UNDER_REVIEW' } : null);

        const realDlNumber = selectedUser.licenseNumber || dlFront?.documentNumber || dlBack?.documentNumber;
        const realExpiry = selectedUser.licenseExpiryAt || dlFront?.expiresAt;
        const realDob = selectedUser.dateOfBirth;
        const realAadhaar = selectedUser.aadhaarMasked || idFront?.documentNumber;
        const realEmergency = selectedUser.emergencyPhone
          ? `${selectedUser.emergencyName || 'Emergency'}: ${selectedUser.emergencyPhone}`
          : selectedUser.emergencyName || null;
        const ownerProfile = kycDetails?.user?.ownerProfile || selectedUser.ownerProfile;

        const renderDocCard = (title, doc, defaultType) => {
          if (doc && doc.fileUrl) {
            const normalizedUrl = normalizeMediaUrl(doc.fileUrl);
            const isVerified = doc.verificationStatus === 'VERIFIED';
            const isPdf = doc.mimeType === 'application/pdf' || /\.pdf(?:$|[?#])/i.test(normalizedUrl);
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

                {isPdf ? (
                  <a
                    href={normalizedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="h-36 bg-[#0a110e] rounded-lg overflow-hidden border border-[#1c3229] flex flex-col items-center justify-center gap-2 text-xs font-semibold text-[#00D26A] hover:bg-[#121e19]"
                  >
                    <FileText size={28} />
                    <span>Open PDF document</span>
                  </a>
                ) : (
                  <div
                    className="h-36 bg-[#0a110e] rounded-lg overflow-hidden border border-[#1c3229] relative group cursor-pointer flex items-center justify-center"
                    onClick={() => setLightboxMedia({
                      url: normalizedUrl,
                      title,
                      type: doc.documentType || defaultType,
                      docNumber: doc.documentNumber,
                      expiresAt: doc.expiresAt,
                      status: doc.verificationStatus || 'SUBMITTED',
                      mimeType: doc.mimeType,
                    })}
                  >
                    <img
                      src={normalizedUrl}
                      alt={title}
                      className="max-h-full max-w-full object-contain p-1 transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-semibold">
                      <Eye size={14} className="text-[#00D26A]" />
                      <span>View Full Size</span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] text-[#8ba398] pt-1 border-t border-[#1c3229]/60">
                  <span className="font-mono text-zinc-300 truncate max-w-[140px]">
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
                      mimeType: doc.mimeType,
                    })}
                    className="text-[#00D26A] hover:underline inline-flex items-center gap-1 font-semibold text-[11px]"
                  >
                    <span>Inspect</span>
                    <ExternalLink size={11} />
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
              <div className="h-36 bg-[#0a110e]/50 rounded-lg border border-dashed border-[#1c3229]/60 flex flex-col items-center justify-center p-3 text-center">
                <FileText size={26} className="text-[#577064] mb-1.5 opacity-60" />
                <span className="text-xs text-[#8ba398] font-medium">No Document Uploaded</span>
                <span className="text-[10px] text-[#577064] mt-0.5">Pending user submission</span>
              </div>
              <div className="text-[10px] text-[#577064] text-center pt-1 border-t border-transparent">
                Not provided in application
              </div>
            </div>
          );
        };

        return (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl w-full max-w-3xl p-5 sm:p-6 space-y-4 shadow-2xl relative max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-[#1c3229] pb-3">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>KYC Compliance Dossier</span>
                    {loadingKyc && <Loader2 size={14} className="animate-spin text-[#00D26A]" />}
                  </h3>
                  <p className="text-xs text-[#8ba398]">{selectedUser.name} • {selectedUser.phone} {selectedUser.email ? `• ${selectedUser.email}` : ''}</p>
                </div>
                <button onClick={() => setSelectedUser(null)} className="text-[#8ba398] hover:text-white p-1 rounded-lg hover:bg-[#172721]">✕</button>
              </div>

              {selectedUser.role === 'HOST' && (
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#1c3229] bg-[#121e19] p-4 text-xs sm:grid-cols-3">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#577064]">Business name</span>
                    <span className="text-white">{ownerProfile?.businessName || 'Not provided'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#577064]">Business registration</span>
                    <span className="text-white">{ownerProfile?.businessRegistrationNumber || 'Not provided'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#577064]">Tax ID / GSTIN</span>
                    <span className="text-white">{ownerProfile?.taxId || 'Not provided'}</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle size={15} />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Real Customer Identity Fields (Zero Mock / Zero Seed Fallbacks) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-[#121e19] border border-[#1c3229] rounded-xl text-xs">
                <div>
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">Driving License (DL) #</span>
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
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">Aadhaar / Passport (Masked)</span>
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
                  <span className="text-[#577064] text-[10px] uppercase font-bold block">Current Verification Status</span>
                  <span className={`inline-flex items-center gap-1 font-bold text-xs ${
                    selectedUser.kycStatus === 'VERIFIED'
                      ? 'text-[#00D26A]'
                      : selectedUser.kycStatus === 'REJECTED'
                      ? 'text-rose-400'
                      : 'text-amber-400'
                  }`}>
                    {selectedUser.kycStatus === 'VERIFIED' ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                    <span>{selectedUser.kycStatus || 'SUBMITTED'}</span>
                  </span>
                </div>
              </div>

              {/* Real Documents Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[#00D26A] text-xs font-bold uppercase tracking-wider block">
                    Verified Documents & Facial Liveness Records
                  </span>
                  <span className="text-[11px] text-[#8ba398]">
                    {docsList.length + (selfieRecord ? 1 : 0)} Total Proofs
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {/* 1. DL Front Side */}
                  {renderDocCard('Driving License (Front)', dlFront, 'DRIVING_LICENSE_FRONT')}

                  {/* 2. DL Back Side */}
                  {renderDocCard('Driving License (Back)', dlBack, 'DRIVING_LICENSE_BACK')}

                  {/* 3. Aadhaar / Govt ID Front */}
                  {renderDocCard('Govt ID / Aadhaar (Front)', idFront, 'AADHAAR_FRONT')}

                  {/* 4. Aadhaar / Govt ID Back */}
                  {renderDocCard('Govt ID / Aadhaar (Back)', idBack, 'AADHAAR_BACK')}

                  {/* 5. Live Liveness Selfie */}
                  {selfieRecord && selfieRecord.selfieUrl ? (
                    <div className="bg-[#121e19] p-3 rounded-xl border border-[#1c3229] flex flex-col justify-between space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-white">Live Liveness Selfie</span>
                        <span className="text-sky-400 text-[10px] font-bold bg-sky-500/10 px-2 py-0.5 rounded-full border border-sky-500/30">
                          {selfieRecord.faceMatchScore ? `Match ${selfieRecord.faceMatchScore}%` : 'Face Captured'}
                        </span>
                      </div>
                      <div
                        className="h-36 bg-[#0a110e] rounded-lg overflow-hidden border border-[#1c3229] relative group cursor-pointer flex items-center justify-center"
                        onClick={() => setLightboxMedia({
                          url: normalizeMediaUrl(selfieRecord.selfieUrl),
                          title: 'Live Selfie & Face Match',
                          type: 'KYC_SELFIE',
                          status: selfieRecord.status || 'UNDER_REVIEW',
                        })}
                      >
                        <img
                          src={normalizeMediaUrl(selfieRecord.selfieUrl)}
                          alt="Liveness Selfie"
                          className="max-h-full max-w-full object-contain p-1 transition-transform group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-semibold">
                          <Eye size={14} className="text-[#00D26A]" />
                          <span>View Full Size</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#8ba398] pt-1 border-t border-[#1c3229]/60">
                        <span className="text-emerald-400 font-semibold text-[10px]">Biometric Selfie Match</span>
                        <button
                          type="button"
                          onClick={() => setLightboxMedia({
                            url: normalizeMediaUrl(selfieRecord.selfieUrl),
                            title: 'Live Selfie & Face Match',
                            type: 'KYC_SELFIE',
                            status: selfieRecord.status || 'UNDER_REVIEW',
                          })}
                          className="text-[#00D26A] hover:underline inline-flex items-center gap-1 font-semibold text-[11px]"
                        >
                          <span>Inspect</span>
                          <ExternalLink size={11} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#121e19]/60 p-3 rounded-xl border border-dashed border-[#1c3229] flex flex-col justify-between space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-[#8ba398]">Live Liveness Selfie</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded text-zinc-500 bg-zinc-800/40 font-mono">Not Uploaded</span>
                      </div>
                      <div className="h-36 bg-[#0a110e]/50 rounded-lg border border-dashed border-[#1c3229]/60 flex flex-col items-center justify-center p-3 text-center">
                        <UserCheck size={26} className="text-[#577064] mb-1.5 opacity-60" />
                        <span className="text-xs text-[#8ba398] font-medium">No Selfie Uploaded</span>
                        <span className="text-[10px] text-[#577064] mt-0.5">Live facial check pending</span>
                      </div>
                      <div className="text-[10px] text-[#577064] text-center pt-1 border-t border-transparent">
                        Pending customer camera capture
                      </div>
                    </div>
                  )}

                  {/* 6+ Any additional documents */}
                  {otherDocs.map((doc) =>
                    renderDocCard(
                      doc.documentType?.replace(/_/g, ' ') || 'Additional ID Proof',
                      doc,
                      doc.documentType
                    )
                  )}
                </div>
              </div>

              {/* Approved Categories checkboxes per Motor Vehicles Act */}
              <div className="p-3.5 bg-[#121e19] border border-[#1c3229] rounded-xl space-y-2 text-xs">
                <span className="font-bold text-white block">
                  Eligible Vehicle Categories to Approve:
                </span>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer text-white">
                    <input
                      type="checkbox"
                      checked={approvedCategories.includes('LMV')}
                      onChange={() => toggleCategory('LMV')}
                      className="accent-[#00D26A]"
                    />
                    <span>LMV (Light Motor Vehicle - Cars / SUVs)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-white">
                    <input
                      type="checkbox"
                      checked={approvedCategories.includes('MCWG')}
                      onChange={() => toggleCategory('MCWG')}
                      className="accent-[#00D26A]"
                    />
                    <span>MCWG (Motorcycle with Gear / Scooters)</span>
                  </label>
                </div>
              </div>

              {/* Reject reason input */}
              {showRejectInput && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl space-y-2 text-xs">
                  <label className="block text-rose-400 font-bold">Specify Rejection Reason (Required min 5 chars):</label>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Expired driving license, name mismatch on DL"
                    className="w-full bg-[#0a110e] border border-rose-500/40 rounded-lg px-3 py-2 text-white focus:outline-none text-xs"
                  />
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-[#1c3229]">
                {!showRejectInput ? (
                  <button
                    onClick={() => setShowRejectInput(true)}
                    className="px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-xs font-bold transition-colors"
                  >
                    Reject Submission
                  </button>
                ) : (
                  <button
                    onClick={handleRejectKyc}
                    disabled={actionLoading}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 size={12} className="animate-spin" />}
                    <span>Confirm Rejection</span>
                  </button>
                )}

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSelectedUser(null)}
                    className="px-4 py-2 rounded-xl text-xs text-[#8ba398] hover:text-white"
                  >
                    Close
                  </button>
                  <button
                    onClick={handleApproveKyc}
                    disabled={actionLoading}
                    className="btn-glossy btn-glossy-emerald px-6 py-2 rounded-xl text-xs font-bold text-black flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 size={12} className="animate-spin" />}
                    <span>Approve & Verify KYC</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Account Status Modal */}
      {statusDialogUser && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="font-bold text-white text-sm">
              Change Account Status for {statusDialogUser.name}
            </h3>
            <div className="space-y-2 text-xs">
              <label className="text-[#8ba398] block">Select Account Status:</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full bg-[#121e19] border border-[#1c3229] rounded-xl px-3 py-2 text-white"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="PENDING">PENDING</option>
                <option value="BLOCKED">BLOCKED</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>

              <label className="text-[#8ba398] block pt-1">Reason for status change:</label>
              <input
                type="text"
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder="e.g. Identity verification passed / fraud suspicion"
                className="w-full bg-[#121e19] border border-[#1c3229] rounded-xl px-3 py-2 text-white text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#1c3229]">
              <button onClick={() => setStatusDialogUser(null)} className="px-3 py-1.5 text-xs text-[#8ba398]">Cancel</button>
              <button
                onClick={handleUpdateStatus}
                disabled={actionLoading}
                className="btn-glossy btn-glossy-emerald px-4 py-1.5 text-xs font-bold text-black"
              >
                Save Status
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Role Modal */}
      {roleDialogUser && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="font-bold text-white text-sm">
              Assign Platform Role to {roleDialogUser.name}
            </h3>
            <div className="space-y-2 text-xs">
              <label className="text-[#8ba398] block">Select Role:</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="w-full bg-[#121e19] border border-[#1c3229] rounded-xl px-3 py-2 text-white"
              >
                <option value="CUSTOMER">CUSTOMER (Driver / Rentee)</option>
                <option value="HOST">HOST (Vehicle Fleet Owner)</option>
                <option value="ADMIN">ADMIN (Full Platform Management)</option>
                <option value="SUPPORT">SUPPORT (Helpdesk Agent)</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#1c3229]">
              <button onClick={() => setRoleDialogUser(null)} className="px-3 py-1.5 text-xs text-[#8ba398]">Cancel</button>
              <button
                onClick={handleAssignRole}
                disabled={actionLoading}
                className="btn-glossy btn-glossy-emerald px-4 py-1.5 text-xs font-bold text-black"
              >
                Apply Role
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {passwordDialogUser && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="font-bold text-white text-sm">
              Reset Password for {passwordDialogUser.name}
            </h3>
            <div className="space-y-2 text-xs">
              <label className="text-[#8ba398] block">Enter New Password (min 8 chars):</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New secure password"
                className="w-full bg-[#121e19] border border-[#1c3229] rounded-xl px-3 py-2 text-white text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#1c3229]">
              <button onClick={() => setPasswordDialogUser(null)} className="px-3 py-1.5 text-xs text-[#8ba398]">Cancel</button>
              <button
                onClick={handleResetPassword}
                disabled={actionLoading}
                className="btn-glossy btn-glossy-emerald px-4 py-1.5 text-xs font-bold text-black"
              >
                Update Password
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Resolution Document Inspection Lightbox Modal */}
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

            <div className="bg-[#050907] rounded-xl overflow-hidden border border-[#1c3229] h-[70vh] flex items-center justify-center p-2">
              {lightboxMedia.mimeType === 'application/pdf' ? (
                <iframe src={lightboxMedia.url} title={lightboxMedia.title} className="h-full w-full rounded-lg" />
              ) : (
                <img
                  src={lightboxMedia.url}
                  alt={lightboxMedia.title}
                  className="max-h-[66vh] w-auto max-w-full object-contain rounded-lg"
                />
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-[#8ba398] pt-1">
              <span>Status: <strong className="text-white">{lightboxMedia.status || 'SUBMITTED'}</strong></span>
              <a
                href={lightboxMedia.url}
                target="_blank"
                rel="noreferrer"
                className="text-[#00D26A] hover:underline inline-flex items-center gap-1 font-semibold text-xs"
              >
                <span>Open Original {lightboxMedia.mimeType === 'application/pdf' ? 'Document' : 'Image'}</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
