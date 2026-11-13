// Frontend/Vendor/components/SettlementsTab.jsx
import React, { useState, useEffect } from 'react';
import {
  Landmark,
  Wallet,
  TrendingUp,
  Clock,
  Building2,
  Filter,
  CheckCircle2,
  PlusCircle,
  X,
  CreditCard,
  Copy,
  Check,
  AlertCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import { vendorApi } from '../lib/api';

export default function SettlementsTab({ ledger = [], currentHost }) {
  const [filter, setFilter] = useState('ALL');
  const [payoutAccounts, setPayoutAccounts] = useState([]);
  const [earningsSummary, setEarningsSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [copiedField, setCopiedField] = useState('');
  const [showFullAccount, setShowFullAccount] = useState(false);

  // Form state for adding/editing bank account
  const [formData, setFormData] = useState({
    accountHolderName: currentHost?.name || '',
    bankName: '',
    accountNumber: '',
    confirmAccountNumber: '',
    ifscCode: '',
    accountType: 'BANK_TRANSFER',
    upiId: '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [successNotice, setSuccessNotice] = useState('');

  const formatINR = (amt) => Number(amt || 0).toLocaleString('en-IN');

  const fetchSettlementData = async () => {
    setLoading(true);
    try {
      const [accountsRes, earningsRes] = await Promise.allSettled([
        vendorApi.getPayoutAccounts(),
        vendorApi.getEarningsSummary(),
      ]);

      if (accountsRes.status === 'fulfilled') {
        const rawAccounts = Array.isArray(accountsRes.value)
          ? accountsRes.value
          : accountsRes.value?.accounts || accountsRes.value?.data || [];
        setPayoutAccounts(rawAccounts);
      }

      if (earningsRes.status === 'fulfilled' && earningsRes.value) {
        setEarningsSummary(earningsRes.value);
      }
    } catch (err) {
      console.warn('Failed to load settlement details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlementData();
  }, []);

  const handleCopy = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(''), 2000);
  };

  const activeAccount = payoutAccounts.find((a) => a.isDefault || a.isPrimary) || payoutAccounts[0] || null;

  const handleSaveBank = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccessNotice('');

    if (!formData.accountHolderName.trim()) {
      setFormError('Account Holder Name is required.');
      return;
    }

    if (!formData.bankName.trim()) {
      setFormError('Bank Name is required.');
      return;
    }

    if (!formData.accountNumber.trim()) {
      setFormError('Account Number is required.');
      return;
    }

    if (formData.accountNumber.trim() !== formData.confirmAccountNumber.trim()) {
      setFormError('Account numbers do not match.');
      return;
    }

    if (!formData.ifscCode.trim() || formData.ifscCode.trim().length < 4) {
      setFormError('Valid IFSC Code is required (e.g. HDFC0001234).');
      return;
    }

    setSaving(true);
    try {
      await vendorApi.savePayoutAccount({
        accountType: 'BANK_TRANSFER',
        accountHolderName: formData.accountHolderName.trim(),
        bankName: formData.bankName.trim(),
        accountNumber: formData.accountNumber.trim(),
        ifscCode: formData.ifscCode.trim().toUpperCase(),
        upiId: formData.upiId?.trim() || undefined,
        isDefault: true,
      });

      setSuccessNotice('Bank account details saved successfully. Verified for payouts!');
      setShowModal(false);
      await fetchSettlementData();
    } catch (err) {
      setFormError(err.message || 'Failed to save bank account. Please check your details.');
    } finally {
      setSaving(false);
    }
  };

  const filteredLedger = ledger.filter((item) => {
    if (filter === 'ALL') return true;
    if (filter === 'SETTLED') return item.status === 'SETTLED';
    if (filter === 'PENDING') return item.status === 'PENDING';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-[#102A43]">Payouts & Settlements</h2>
          <p className="mt-1 text-xs text-slate-500">
            Manage your verified receiving bank account for automated vehicle rental earnings disbursals.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeAccount ? (
            <span className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Bank Payouts Active
            </span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
              <Clock className="h-3.5 w-3.5" />
              Bank Details Needed
            </span>
          )}
        </div>
      </div>

      {successNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {successNotice}
          </span>
          <button onClick={() => setSuccessNotice('')} className="text-emerald-600 hover:text-emerald-800">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Net Earned</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#102A43]">
            ₹{formatINR(earningsSummary?.totalEarnings ?? ledger.reduce((sum, r) => sum + Number(r.ownerEarning || 0), 0))}
          </p>
          <p className="text-xs text-slate-500 mt-1">Host share from completed bookings</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Disbursed</span>
            <div className="p-2 rounded-lg bg-orange-50 text-[#FF7900]">
              <Landmark className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#FF7900]">
            ₹{formatINR(earningsSummary?.paidOut ?? 0)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Settled directly to your bank account</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Available Balance</span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-amber-600">
            ₹{formatINR(earningsSummary?.availableBalance ?? earningsSummary?.pendingPayouts ?? 0)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Ready for next automated cycle</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Revenue Split</span>
            <div className="p-2 rounded-lg bg-slate-100 text-[#102A43]">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#102A43]">80% / 20%</p>
          <p className="text-xs text-slate-500 mt-1">80% Host Share • 20% CountryDrive</p>
        </div>
      </div>

      {/* Verified Bank Account Details Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-orange-50 text-[#FF7900]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#102A43]">Settlement & Payout Receiving Bank Account</h3>
              <p className="text-xs text-slate-500">All earnings from rental trips are disbursed to this account.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (activeAccount) {
                setFormData({
                  accountHolderName: activeAccount.accountHolderName || '',
                  bankName: activeAccount.bankName || '',
                  accountNumber: activeAccount.accountNumber || activeAccount.rawAccountNumber || activeAccount.accountNumberToken || '',
                  confirmAccountNumber: activeAccount.accountNumber || activeAccount.rawAccountNumber || activeAccount.accountNumberToken || '',
                  ifscCode: activeAccount.ifscCode || '',
                  accountType: 'BANK_TRANSFER',
                  upiId: activeAccount.upiId || '',
                });
              }
              setShowModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-[#FF7900] hover:bg-[#E86B00] transition shadow-sm"
          >
            {activeAccount ? (
              <>
                <CreditCard className="h-3.5 w-3.5" />
                Update Bank Details
              </>
            ) : (
              <>
                <PlusCircle className="h-3.5 w-3.5" />
                Add Bank Account
              </>
            )}
          </button>
        </div>

        {activeAccount ? (
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#102A43]">{activeAccount.bankName || 'Verified Bank'}</span>
                <span className="rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 border border-emerald-300">
                  Verified for Disbursal
                </span>
                {activeAccount.isDefault && (
                  <span className="rounded bg-orange-100 text-[#FF7900] text-[10px] font-bold px-2 py-0.5 border border-orange-200">
                    Primary
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-500 font-medium">NEFT / RTGS / IMPS Enabled</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <p className="text-slate-400 font-medium">Account Holder</p>
                <p className="text-[#102A43] font-bold mt-0.5">{activeAccount.accountHolderName || currentHost?.name}</p>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Account Number</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-[#102A43] font-bold font-mono">
                    {showFullAccount
                      ? (activeAccount.rawAccountNumber || activeAccount.accountNumber || activeAccount.accountNumberToken || activeAccount.accountNumberMasked)
                      : (activeAccount.accountNumberMasked || activeAccount.accountNumber || '••••••••')}
                  </p>
                  {(activeAccount.rawAccountNumber || activeAccount.accountNumber) && (
                    <button
                      type="button"
                      onClick={() => setShowFullAccount(!showFullAccount)}
                      className="text-slate-400 hover:text-slate-600"
                      title={showFullAccount ? 'Hide account' : 'Show full account'}
                    >
                      {showFullAccount ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopy(activeAccount.rawAccountNumber || activeAccount.accountNumber || activeAccount.accountNumberToken || activeAccount.accountNumberMasked, 'acc')}
                    className="text-slate-400 hover:text-[#FF7900] transition"
                    title="Copy Account Number"
                  >
                    {copiedField === 'acc' ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  </button>
                </div>
              </div>

              <div>
                <p className="text-slate-400 font-medium">IFSC Code</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-[#102A43] font-bold font-mono">{activeAccount.ifscCode || 'HDFC0001234'}</p>
                  <button
                    type="button"
                    onClick={() => handleCopy(activeAccount.ifscCode, 'ifsc')}
                    className="text-slate-400 hover:text-[#FF7900] transition"
                    title="Copy IFSC"
                  >
                    {copiedField === 'ifsc' ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  </button>
                </div>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Payout Method</p>
                <p className="text-slate-700 font-medium mt-0.5">
                  {activeAccount.upiId ? `UPI: ${activeAccount.upiId}` : 'Direct Bank Transfer'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 px-4 bg-orange-50/40 rounded-xl border border-dashed border-orange-200">
            <Building2 className="h-8 w-8 text-[#FF7900] mx-auto mb-2 opacity-80" />
            <p className="text-sm font-bold text-[#102A43]">No payout bank account configured</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
              Add your receiving bank account so admin can disburse your 80% earnings seamlessly upon trip completion.
            </p>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-[#FF7900] hover:bg-[#E86B00] transition shadow-sm"
            >
              <PlusCircle className="h-4 w-4" />
              Add Receiving Bank Account Now
            </button>
          </div>
        )}
      </div>

      {/* Settlement Batches Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/50 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-[#FF7900]" />
            <h3 className="text-sm font-bold text-[#102A43]">Settlement Transactions & Payouts</h3>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            {['ALL', 'SETTLED', 'PENDING'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  filter === f
                    ? 'bg-[#FF7900] text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Tx ID / Booking</th>
                <th className="py-3 px-4">Vehicle</th>
                <th className="py-3 px-4">Gross Amount</th>
                <th className="py-3 px-4 text-[#FF7900]">Platform Fee</th>
                <th className="py-3 px-4 text-emerald-700">Net Host Payout</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredLedger.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                    No settlement records found for this filter.
                  </td>
                </tr>
              ) : (
                filteredLedger.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {row.id}
                      <span className="block text-[10px] text-slate-400 font-sans font-normal">
                        {row.bookingId}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">{row.vehicleName}</td>
                    <td className="py-3.5 px-4 font-medium">₹{formatINR(row.grossAmount)}</td>
                    <td className="py-3.5 px-4 font-medium text-[#FF7900]">-₹{formatINR(row.platformFee)}</td>
                    <td className="py-3.5 px-4 font-bold text-emerald-700">₹{formatINR(row.ownerEarning)}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          row.status === 'SETTLED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {row.status === 'SETTLED' ? 'Paid to Host' : 'Pending Payout'}
                      </span>
                      {row.paidAt && <span className="mt-1 block text-[10px] text-slate-500">Paid {new Date(row.paidAt).toLocaleDateString('en-IN')}</span>}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">{row.date}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Bank Account Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-orange-50 text-[#FF7900]">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#102A43]">Receiving Bank Account Details</h3>
                  <p className="text-xs text-slate-500">Provide bank information for direct earnings payout transfers.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setFormError('');
                }}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveBank} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Account Holder Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sudhanshu Yadav"
                  value={formData.accountHolderName}
                  onChange={(e) => setFormData({ ...formData, accountHolderName: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg p-2.5 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Bank Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. State Bank of India / HDFC Bank / ICICI Bank"
                  value={formData.bankName}
                  onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg p-2.5 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Account Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Enter account number"
                    value={formData.accountNumber}
                    onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg p-2.5 bg-white text-slate-900 font-mono font-medium outline-none focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Confirm Account Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Re-enter account number"
                    value={formData.confirmAccountNumber}
                    onChange={(e) => setFormData({ ...formData, confirmAccountNumber: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg p-2.5 bg-white text-slate-900 font-mono font-medium outline-none focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    IFSC Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SBIN0001234"
                    value={formData.ifscCode}
                    onChange={(e) => setFormData({ ...formData, ifscCode: e.target.value.toUpperCase() })}
                    className="w-full border border-slate-300 rounded-lg p-2.5 bg-white text-slate-900 font-mono uppercase font-medium outline-none focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    UPI ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. mobile@upi"
                    value={formData.upiId}
                    onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg p-2.5 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#FF7900] hover:bg-[#E86B00] text-white font-bold transition shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                >
                  {saving ? (
                    <>
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Saving...
                    </>
                  ) : (
                    'Save Bank Account'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
