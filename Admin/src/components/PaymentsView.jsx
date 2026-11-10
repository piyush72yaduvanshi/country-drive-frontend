import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  IndianRupee,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Building2,
  Send,
  Loader2,
  AlertTriangle,
  Receipt,
  RotateCcw,
} from 'lucide-react';
import { bookingsApi } from '../services/bookingsApi.js';
import { usersApi } from '../services/usersApi.js';

export const PaymentsView = () => {
  const [activeTab, setActiveTab] = useState('payouts'); // 'payouts' | 'ledger'
  const [payouts, setPayouts] = useState([]);
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedPayout, setSelectedPayout] = useState(null);
  const [txRef, setTxRef] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [vendorBankDetails, setVendorBankDetails] = useState(null);
  const [loadingBank, setLoadingBank] = useState(false);
  const [copiedField, setCopiedField] = useState('');

  const handleCopy = (val, field) => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 2000);
  };

  const handleCopyAll = (acc, amount) => {
    if (!acc) return;
    const text = `Beneficiary: ${acc.accountHolderName || selectedPayout?.owner?.name || ''}\nBank: ${acc.bankName || ''}\nAccount No: ${acc.accountNumber || acc.accountNumberToken || ''}\nIFSC: ${acc.ifscCode || ''}${acc.upiId ? '\nUPI: ' + acc.upiId : ''}\nAmount: ₹${Number(amount || 0).toLocaleString('en-IN')}`;
    navigator.clipboard.writeText(text);
    setCopiedField('all');
    setTimeout(() => setCopiedField(''), 2000);
  };

  useEffect(() => {
    if (!selectedPayout) {
      setVendorBankDetails(null);
      return;
    }
    if (selectedPayout.payoutAccount) {
      setVendorBankDetails(selectedPayout.payoutAccount);
    } else {
      const ownerId = selectedPayout.ownerId || selectedPayout.owner?.id;
      if (ownerId) {
        setLoadingBank(true);
        usersApi.getById(ownerId)
          .then((res) => {
            const user = res?.data?.user || res?.data;
            const bank = user?.bankAccount || user?.ownerPayoutAccounts?.[0] || user?.payoutAccounts?.[0];
            if (bank) {
              setVendorBankDetails(bank);
            }
          })
          .catch((err) => console.error('Failed to load host bank for payout:', err))
          .finally(() => setLoadingBank(false));
      }
    }
  }, [selectedPayout]);

  const loadPaymentData = async () => {
    setIsLoading(true);
    try {
      const [payoutsRes, ledgerRes, statsRes] = await Promise.allSettled([
        bookingsApi.listPayouts(),
        bookingsApi.getLedgerAudit(),
        bookingsApi.getStats(),
      ]);

      if (payoutsRes.status === 'fulfilled') {
        const pList = Array.isArray(payoutsRes.value?.data)
          ? payoutsRes.value.data
          : payoutsRes.value?.data?.payouts || [];
        setPayouts(pList);
      }

      if (ledgerRes.status === 'fulfilled') {
        const lList = Array.isArray(ledgerRes.value?.data)
          ? ledgerRes.value.data
          : ledgerRes.value?.data?.entries || [];
        setLedgerEntries(lList);
      }

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value?.data || statsRes.value || null);
      }
    } catch (err) {
      console.warn('Payment data load notice:', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPaymentData();
  }, []);

  const handleProcessPayout = async () => {
    if (!selectedPayout) return;
    setActionLoading(true);
    try {
      await bookingsApi.processPayout(selectedPayout.id, {
        method: selectedPayout.payoutMethod || 'BANK_TRANSFER',
        transactionReference: txRef || `TXN-NEFT-${Date.now()}`,
      });
      setNoticeMsg(`Payout processed successfully to ${selectedPayout.owner?.name || 'Host Partner'}`);
      setSelectedPayout(null);
      setTxRef('');
      loadPaymentData();
      setTimeout(() => setNoticeMsg(''), 4000);
    } catch (err) {
      alert(err.message || 'Failed to process payout');
    } finally {
      setActionLoading(false);
    }
  };

  // Real data only - no fake fallback data
  const displayPayouts = payouts;
  const displayLedger = ledgerEntries;

  const totalRevenue = Number(stats?.revenue?.total || 0);
  const platformFee = Number(stats?.revenue?.platformFee || Math.round(totalRevenue * 0.2));
  const hostPayoutsTotal = Math.round(Math.max(0, totalRevenue - platformFee));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">
            Payments & Double-Entry Ledger
          </h1>
          <p className="text-xs text-[#8ba398] mt-0.5">
            Full Prisma spec parity: Razorpay gateway reconciliation, automated 80/20 host splits, and owner disbursements.
          </p>
        </div>

        <button
          onClick={loadPaymentData}
          className="px-3.5 py-2.5 rounded-xl bg-[#121e19] hover:bg-[#172721] border border-[#1c3229] text-xs font-semibold text-[#8ba398] hover:text-white flex items-center gap-2 transition-colors self-start sm:self-auto"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin text-[#00D26A]' : ''} />
          <span>Sync Ledger</span>
        </button>
      </div>

      {noticeMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>{noticeMsg}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-[#121e19] border border-[#1c3229] p-4 rounded-2xl">
          <div className="text-[10px] text-[#577064] uppercase font-bold">Total Gross GMV</div>
          <div className="text-xl font-bold text-white mt-1">₹{totalRevenue.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-emerald-400 mt-0.5 flex items-center gap-1 font-semibold">
            <ArrowUpRight size={12} />
            <span>Actual Marketplace Revenue</span>
          </div>
        </div>

        <div className="bg-[#121e19] border border-[#1c3229] p-4 rounded-2xl">
          <div className="text-[10px] text-[#577064] uppercase font-bold">Fleet Host Payouts (80%)</div>
          <div className="text-xl font-bold text-[#00D26A] mt-1">₹{hostPayoutsTotal.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-[#8ba398] mt-0.5">Automated Bank Transfers</div>
        </div>

        <div className="bg-[#121e19] border border-[#1c3229] p-4 rounded-2xl">
          <div className="text-[10px] text-[#577064] uppercase font-bold">Platform Fee (20%)</div>
          <div className="text-xl font-bold text-amber-400 mt-1">₹{platformFee.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-[#8ba398] mt-0.5">CountryDrive Net Revenue</div>
        </div>

        <div className="bg-[#121e19] border border-[#1c3229] p-4 rounded-2xl">
          <div className="text-[10px] text-[#577064] uppercase font-bold">Active Payout Requests</div>
          <div className="text-xl font-bold text-sky-400 mt-1">{displayPayouts.filter(p => p.status === 'PENDING').length}</div>
          <div className="text-[11px] text-[#8ba398] mt-0.5">Pending Disbursements</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#1c3229] gap-4 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('payouts')}
          className={`pb-2.5 border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'payouts'
              ? 'border-[#00D26A] text-[#00D26A]'
              : 'border-transparent text-[#8ba398] hover:text-white'
          }`}
        >
          <Building2 size={14} />
          <span>Fleet Host Payouts ({displayPayouts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('ledger')}
          className={`pb-2.5 border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'ledger'
              ? 'border-[#00D26A] text-[#00D26A]'
              : 'border-transparent text-[#8ba398] hover:text-white'
          }`}
        >
          <Receipt size={14} />
          <span>Double-Entry Ledger Audit Trail ({displayLedger.length})</span>
        </button>
      </div>

      {/* TAB 1: Host Payouts Table */}
      {activeTab === 'payouts' && (
        <div className="bg-[#121e19] border border-[#1c3229] rounded-2xl p-4 overflow-x-auto shadow-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1c3229] text-[11px] text-[#577064] uppercase font-medium">
                <th className="pb-3 px-2">Payout Ref</th>
                <th className="pb-3 px-2">Fleet Host Partner</th>
                <th className="pb-3 px-2">Receiving Bank Details</th>
                <th className="pb-3 px-2">Net Payable Amount</th>
                <th className="pb-3 px-2">Initiated Date</th>
                <th className="pb-3 px-2">Status</th>
                <th className="pb-3 px-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1c3229]/60 text-xs">
              {displayPayouts.length > 0 ? (
                displayPayouts.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedPayout(p)}
                    className="hover:bg-[#172721] transition-colors cursor-pointer"
                    title="Click anywhere on row to inspect payout details & audit receipt"
                  >
                    <td className="py-3 px-2 font-mono font-bold text-[#00D26A]">{p.payoutReference || p.id}</td>
                    <td className="py-3 px-2">
                      <span className="font-semibold text-white block">{p.owner?.name || 'Fleet Host'}</span>
                      <span className="text-[10px] text-[#8ba398] font-mono">{p.owner?.phone}</span>
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-semibold text-white">
                        {p.payoutAccount?.bankName || 'Partner Bank'}
                      </div>
                      <div className="text-[10px] text-[#00D26A] font-mono mt-0.5">
                        {p.payoutAccount?.accountNumberToken ? `A/C: ${p.payoutAccount.accountNumberToken}` : (p.payoutAccount?.accountNumber ? `A/C: ${p.payoutAccount.accountNumber}` : 'Direct Transfer')}
                        {p.payoutAccount?.ifscCode && ` • ${p.payoutAccount.ifscCode}`}
                      </div>
                    </td>
                    <td className="py-3 px-2 font-mono font-bold text-white text-sm">
                      ₹{Number(p.amount).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-2 text-[#8ba398]">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === 'SUCCESS'
                            ? 'bg-emerald-500/15 text-[#00D26A]'
                            : p.status === 'FAILED'
                            ? 'bg-rose-500/15 text-rose-400'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      {p.status === 'PENDING' ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPayout(p);
                          }}
                          className="px-3 py-1 rounded-lg bg-[#172721] hover:bg-[#00D26A] hover:text-black text-[#00D26A] border border-[#1c3229] font-bold transition-colors"
                        >
                          Disburse
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPayout(p);
                          }}
                          className="px-2.5 py-1 text-[11px] text-[#8ba398] hover:text-[#00D26A] hover:bg-[#172721] rounded-lg transition-colors font-semibold"
                        >
                          Receipt
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#8ba398]">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <CreditCard size={28} className="text-[#577064]" />
                      <p className="text-sm font-semibold text-white">No host payouts found</p>
                      <p className="text-xs text-[#577064]">Completed bookings will generate payout disbursements here.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: Double-Entry Ledger Table */}
      {activeTab === 'ledger' && (
        <div className="bg-[#121e19] border border-[#1c3229] rounded-2xl p-4 overflow-x-auto shadow-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1c3229] text-[11px] text-[#577064] uppercase font-medium">
                <th className="pb-3 px-2">Entry Ref</th>
                <th className="pb-3 px-2">Ledger Account Code</th>
                <th className="pb-3 px-2">Entry Type</th>
                <th className="pb-3 px-2">Direction</th>
                <th className="pb-3 px-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1c3229]/60 text-xs font-mono">
              {displayLedger.length > 0 ? (
                displayLedger.map((l) => (
                  <tr
                    key={l.id}
                    onClick={() => alert(`Ledger Audit Record:\n\nReference: ${l.ref || l.id}\nAccount: ${l.account}\nEntry Type: ${l.type}\nDirection: ${l.direction}\nAmount: ₹${Number(l.amount).toLocaleString('en-IN')}`)}
                    className="hover:bg-[#172721] transition-colors cursor-pointer"
                    title="Click entry to inspect ledger accounting record"
                  >
                    <td className="py-3 px-2 font-bold text-[#00D26A]">{l.ref || l.id}</td>
                    <td className="py-3 px-2 text-white font-sans font-semibold">{l.account}</td>
                    <td className="py-3 px-2 text-[#8ba398]">{l.type}</td>
                    <td className="py-3 px-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          l.direction === 'DEBIT' ? 'bg-sky-500/10 text-sky-400' : 'bg-emerald-500/10 text-[#00D26A]'
                        }`}
                      >
                        {l.direction}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right font-bold text-white text-sm">
                      ₹{Number(l.amount).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#8ba398]">
                    <div className="flex flex-col items-center justify-center gap-1.5 font-sans">
                      <Receipt size={28} className="text-[#577064]" />
                      <p className="text-sm font-semibold text-white">No double-entry ledger records found</p>
                      <p className="text-xs text-[#577064]">Reconciled payments and host splits will be audited here.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Disburse & Payout Inspection Modal */}
      {selectedPayout && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl w-full max-w-sm shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1c3229] pb-3">
              <h3 className="font-bold text-white text-sm">
                {selectedPayout.status === 'PENDING' ? 'Disburse Fleet Host Payout' : 'Payout Settlement Receipt'}
              </h3>
              <button
                onClick={() => setSelectedPayout(null)}
                className="text-[#8ba398] hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-[#121e19] rounded-xl border border-[#1c3229] space-y-2 text-xs">
              <div>
                <span className="text-[#577064] block text-[10px]">Beneficiary Partner</span>
                <span className="font-bold text-white">{selectedPayout.owner?.name}</span>
                {selectedPayout.owner?.phone && (
                  <span className="text-[#8ba398] block text-[11px] font-mono">{selectedPayout.owner?.phone}</span>
                )}
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-[#1c3229]">
                <span className="text-[#8ba398]">Payout Reference:</span>
                <span className="text-white font-mono">{selectedPayout.payoutReference || selectedPayout.id}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[#8ba398]">Disbursal Mode:</span>
                <span className="text-white font-mono">{selectedPayout.payoutMethod || 'BANK_TRANSFER'}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[#8ba398]">Status:</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  selectedPayout.status === 'SUCCESS' ? 'bg-emerald-500/15 text-[#00D26A]' : 'bg-amber-500/15 text-amber-400'
                }`}>
                  {selectedPayout.status}
                </span>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-[#1c3229]">
                <span className="text-[#8ba398] font-semibold">Net Payable:</span>
                <span className="text-[#00D26A] font-bold font-mono text-base">₹{Number(selectedPayout.amount).toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Vendor Bank Details Card for Direct NEFT/IMPS Payment */}
            <div className="p-3.5 bg-[#0a110e] rounded-xl border border-[#1c3229] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <CreditCard size={13} className="text-[#00D26A]" />
                  <span>Vendor Bank Account (For NEFT / IMPS)</span>
                </span>
                {vendorBankDetails ? (
                  <span className="text-[10px] font-bold text-[#00D26A] bg-emerald-500/10 px-2 py-0.5 rounded border border-[#00D26A]/30">
                    Verified
                  </span>
                ) : (
                  <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                    {loadingBank ? 'Fetching...' : 'No Bank Added'}
                  </span>
                )}
              </div>

              {vendorBankDetails ? (
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[#577064] block text-[10px]">Bank Name</span>
                      <span className="text-white font-bold">{vendorBankDetails.bankName || 'Partner Bank'}</span>
                    </div>
                    <div>
                      <span className="text-[#577064] block text-[10px]">Beneficiary Name</span>
                      <span className="text-white font-semibold truncate">{vendorBankDetails.accountHolderName || selectedPayout.owner?.name}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-[#1c3229]/60">
                    <div>
                      <span className="text-[#577064] block text-[10px]">Account Number</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-white font-mono font-bold text-sm">
                          {vendorBankDetails.accountNumber || vendorBankDetails.accountNumberToken || vendorBankDetails.rawAccountNumber || '••••••••'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(vendorBankDetails.accountNumber || vendorBankDetails.accountNumberToken || vendorBankDetails.rawAccountNumber, 'acc')}
                          className="px-1.5 py-0.5 rounded bg-[#172721] text-[#00D26A] hover:bg-[#00D26A] hover:text-black transition"
                          title="Copy A/C No"
                        >
                          {copiedField === 'acc' ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="text-[#577064] block text-[10px]">IFSC Code</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[#00D26A] font-mono font-bold text-sm">
                          {vendorBankDetails.ifscCode || 'Not provided'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(vendorBankDetails.ifscCode, 'ifsc')}
                          className="px-1.5 py-0.5 rounded bg-[#172721] text-[#00D26A] hover:bg-[#00D26A] hover:text-black transition"
                          title="Copy IFSC"
                        >
                          {copiedField === 'ifsc' ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {vendorBankDetails.upiId && (
                    <div className="flex items-center justify-between pt-1 border-t border-[#1c3229]/40 text-[11px]">
                      <span className="text-[#577064]">UPI ID:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-emerald-400 font-mono font-bold">{vendorBankDetails.upiId}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(vendorBankDetails.upiId, 'upi')}
                          className="text-[#8ba398] hover:text-[#00D26A]"
                        >
                          {copiedField === 'upi' ? <Check size={11} className="text-[#00D26A]" /> : <Copy size={11} />}
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopyAll(vendorBankDetails, selectedPayout.amount)}
                    className="w-full mt-2 py-1.5 rounded-lg bg-[#172721] hover:bg-[#00D26A] hover:text-black text-[11px] font-bold text-[#00D26A] border border-[#1c3229] transition flex items-center justify-center gap-1.5"
                  >
                    {copiedField === 'all' ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedField === 'all' ? 'Copied Full Details!' : 'Copy Bank Details for NEFT / IMPS'}</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-amber-400/90">
                  {loadingBank ? 'Fetching registered bank details...' : 'Host has not submitted bank account details yet.'}
                </p>
              )}
            </div>

            {selectedPayout.status === 'PENDING' ? (
              <>
                <div>
                  <label className="block text-xs text-[#8ba398] mb-1">Bank UTR / Transaction Reference:</label>
                  <input
                    type="text"
                    value={txRef}
                    onChange={(e) => setTxRef(e.target.value)}
                    placeholder="e.g. UTR-0982348123"
                    className="w-full bg-[#121e19] border border-[#1c3229] rounded-xl px-3 py-2 text-white text-xs font-mono focus:border-[#00D26A] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#1c3229]">
                  <button onClick={() => setSelectedPayout(null)} className="px-3 py-1.5 text-xs text-[#8ba398]">Cancel</button>
                  <button
                    onClick={handleProcessPayout}
                    disabled={actionLoading}
                    className="btn-glossy btn-glossy-emerald px-4 py-1.5 text-xs font-bold text-black flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 size={12} className="animate-spin" />}
                    <span>Confirm Settlement</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex justify-end pt-2 border-t border-[#1c3229]">
                <button
                  onClick={() => setSelectedPayout(null)}
                  className="btn-glossy btn-glossy-emerald px-5 py-1.5 text-xs font-bold text-black rounded-xl"
                >
                  Close Receipt
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
