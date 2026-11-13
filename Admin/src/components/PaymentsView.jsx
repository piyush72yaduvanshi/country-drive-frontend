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
  Copy,
  Check,
  Search,
  Car,
  Clock,
  Wallet,
  CheckCircle,
  X,
  ExternalLink,
} from 'lucide-react';
import { bookingsApi } from '../services/bookingsApi.js';
import { usersApi } from '../services/usersApi.js';

export const PaymentsView = () => {
  const [activeTab, setActiveTab] = useState('completed-rentals'); // 'completed-rentals' | 'payouts' | 'ledger'
  const [vendorSettlements, setVendorSettlements] = useState([]);
  const [settlementFilter, setSettlementFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'PAID'
  const [settlementSearch, setSettlementSearch] = useState('');
  
  const [payouts, setPayouts] = useState([]);
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [stats, setStats] = useState(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Modals state
  const [selectedSettlement, setSelectedSettlement] = useState(null);
  const [selectedPayout, setSelectedPayout] = useState(null);
  
  const [txRef, setTxRef] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('BANK_TRANSFER');
  const [payoutNotes, setPayoutNotes] = useState('');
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

  const handleCopyAll = (acc, amount, hostName) => {
    if (!acc) return;
    const text = `Beneficiary: ${acc.accountHolderName || hostName || ''}\nBank: ${acc.bankName || ''}\nAccount No: ${acc.accountNumber || acc.accountNumberToken || ''}\nIFSC: ${acc.ifscCode || ''}${acc.upiId ? '\nUPI: ' + acc.upiId : ''}\nAmount: ₹${Number(amount || 0).toLocaleString('en-IN')}`;
    navigator.clipboard.writeText(text);
    setCopiedField('all');
    setTimeout(() => setCopiedField(''), 2000);
  };

  const loadPaymentData = async () => {
    setIsLoading(true);
    try {
      const [settlementsRes, payoutsRes, ledgerRes, statsRes] = await Promise.allSettled([
        bookingsApi.listVendorSettlements(),
        bookingsApi.listPayouts(),
        bookingsApi.getLedgerAudit(),
        bookingsApi.getStats(),
      ]);

      if (settlementsRes.status === 'fulfilled') {
        const sList = Array.isArray(settlementsRes.value?.data)
          ? settlementsRes.value.data
          : settlementsRes.value?.data?.settlements || [];
        setVendorSettlements(sList);
      }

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

  // When opening pay modal for settlement
  const handleOpenPaySettlement = (item) => {
    setSelectedSettlement(item);
    setTxRef(`UTR-${Date.now().toString().slice(-8)}`);
    setPayoutMethod(item.bankDetails?.accountType || 'BANK_TRANSFER');
    setPayoutNotes('');
  };

  // Submit direct vendor payment
  const handleConfirmPayVendor = async () => {
    if (!selectedSettlement) return;
    setActionLoading(true);
    try {
      await bookingsApi.payVendor({
        bookingId: selectedSettlement.bookingId,
        transactionReference: txRef.trim() || `UTR-${Date.now()}`,
        payoutMethod,
        notes: payoutNotes.trim(),
      });

      setNoticeMsg(
        `Payment of ₹${Number(selectedSettlement.netPayableAmount).toLocaleString('en-IN')} successfully disbursed to Host ${selectedSettlement.host?.name || 'Partner'}! (UTR: ${txRef.trim()})`
      );
      setSelectedSettlement(null);
      setTxRef('');
      await loadPaymentData();
      setTimeout(() => setNoticeMsg(''), 6000);
    } catch (err) {
      alert(err.message || 'Failed to process vendor payout');
    } finally {
      setActionLoading(false);
    }
  };

  // Process batch payout modal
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
      await loadPaymentData();
      setTimeout(() => setNoticeMsg(''), 4000);
    } catch (err) {
      alert(err.message || 'Failed to process payout');
    } finally {
      setActionLoading(false);
    }
  };

  // Filter settlements
  const filteredSettlements = vendorSettlements.filter((item) => {
    // Status filter
    if (settlementFilter === 'PENDING' && item.payableStatus !== 'PENDING') return false;
    if (settlementFilter === 'PAID' && item.payableStatus !== 'PAID') return false;

    // Search filter
    if (settlementSearch.trim()) {
      const q = settlementSearch.toLowerCase();
      const matchBooking = (item.bookingNumber || '').toLowerCase().includes(q);
      const matchHost = (item.host?.name || '').toLowerCase().includes(q) || (item.host?.phone || '').includes(q);
      const matchVehicle = (item.vehicle?.model || '').toLowerCase().includes(q) || (item.vehicle?.registrationNumber || '').toLowerCase().includes(q);
      if (!matchBooking && !matchHost && !matchVehicle) return false;
    }

    return true;
  });

  const totalRevenue = Number(stats?.revenue?.total || 0);
  const platformFee = Number(stats?.revenue?.platformFee || Math.round(totalRevenue * 0.2));
  const hostPayoutsTotal = Math.round(Math.max(0, totalRevenue - platformFee));

  // Calculations from actual settlements
  const pendingSettlements = vendorSettlements.filter((s) => s.payableStatus === 'PENDING');
  const paidSettlements = vendorSettlements.filter((s) => s.payableStatus === 'PAID');
  
  const totalPendingAmount = pendingSettlements.reduce((sum, s) => sum + Number(s.netPayableAmount || 0), 0);
  const totalPaidAmount = paidSettlements.reduce((sum, s) => sum + Number(s.netPayableAmount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight flex items-center gap-2.5">
            <Wallet className="text-[#00D26A]" size={26} />
            <span>Vendor Payouts &amp; Settlements</span>
          </h1>
          <p className="text-xs text-[#8ba398] mt-0.5">
            Automated 80/20 host earnings calculation, completed rental payouts, and NEFT/IMPS bank disbursements.
          </p>
        </div>

        <button
          onClick={loadPaymentData}
          className="px-3.5 py-2.5 rounded-xl bg-[#121e19] hover:bg-[#172721] border border-[#1c3229] text-xs font-semibold text-[#8ba398] hover:text-white flex items-center gap-2 transition-colors self-start sm:self-auto"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin text-[#00D26A]' : ''} />
          <span>Sync Payments &amp; Settlements</span>
        </button>
      </div>

      {noticeMsg && (
        <div className="p-3.5 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 size={16} className="text-[#00D26A] flex-shrink-0" />
            <span>{noticeMsg}</span>
          </div>
          <button onClick={() => setNoticeMsg('')} className="text-[#8ba398] hover:text-white">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-[#121e19] border border-[#1c3229] p-4 rounded-2xl">
          <div className="text-[10px] text-[#577064] uppercase font-bold tracking-wider">Total Completed Rentals</div>
          <div className="text-xl font-bold text-white mt-1">{vendorSettlements.length}</div>
          <div className="text-[11px] text-emerald-400 mt-0.5 flex items-center gap-1 font-semibold">
            <ArrowUpRight size={12} />
            <span>Finished Trips</span>
          </div>
        </div>

        <div className="bg-[#121e19] border border-[#1c3229] p-4 rounded-2xl relative overflow-hidden">
          <div className="text-[10px] text-[#577064] uppercase font-bold tracking-wider">Pending Host Payouts</div>
          <div className="text-xl font-bold text-amber-400 mt-1">₹{totalPendingAmount.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-[#8ba398] mt-0.5 font-semibold">
            {pendingSettlements.length} rentals ready to disburse
          </div>
          <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-400 animate-pulse"></div>
        </div>

        <div className="bg-[#121e19] border border-[#1c3229] p-4 rounded-2xl">
          <div className="text-[10px] text-[#577064] uppercase font-bold tracking-wider">Disbursed to Hosts (80%)</div>
          <div className="text-xl font-bold text-[#00D26A] mt-1">₹{totalPaidAmount.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-[#8ba398] mt-0.5 font-semibold">
            {paidSettlements.length} settled payouts
          </div>
        </div>

        <div className="bg-[#121e19] border border-[#1c3229] p-4 rounded-2xl">
          <div className="text-[10px] text-[#577064] uppercase font-bold tracking-wider">Platform Fee Retained (20%)</div>
          <div className="text-xl font-bold text-sky-400 mt-1">
            ₹{Math.round(vendorSettlements.reduce((sum, s) => sum + Number(s.commissionAmount || 0), 0)).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-[#8ba398] mt-0.5">CountryDrive Marketplace Take Rate</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#1c3229] gap-4 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('completed-rentals')}
          className={`pb-2.5 border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'completed-rentals'
              ? 'border-[#00D26A] text-[#00D26A]'
              : 'border-transparent text-[#8ba398] hover:text-white'
          }`}
        >
          <Car size={14} />
          <span>Completed Rentals &amp; Pay Host ({vendorSettlements.length})</span>
          {pendingSettlements.length > 0 && (
            <span className="ml-1 px-1.5 py-0.2 bg-amber-400/20 text-amber-400 rounded-full text-[10px] font-bold">
              {pendingSettlements.length} pending
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('payouts')}
          className={`pb-2.5 border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'payouts'
              ? 'border-[#00D26A] text-[#00D26A]'
              : 'border-transparent text-[#8ba398] hover:text-white'
          }`}
        >
          <Building2 size={14} />
          <span>Payout Batches ({payouts.length})</span>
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
          <span>Double-Entry Ledger Audit ({ledgerEntries.length})</span>
        </button>
      </div>

      {/* TAB 1: Completed Rentals & Host Disbursements */}
      {activeTab === 'completed-rentals' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#121e19] p-3 rounded-xl border border-[#1c3229]">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#577064] font-medium mr-1">Status:</span>
              {[
                { id: 'ALL', label: 'All Completed' },
                { id: 'PENDING', label: `Pending Payout (${pendingSettlements.length})` },
                { id: 'PAID', label: `Paid (${paidSettlements.length})` },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setSettlementFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    settlementFilter === f.id
                      ? 'bg-[#00D26A] text-black font-bold'
                      : 'bg-[#172721] text-[#8ba398] hover:text-white hover:bg-[#1c3229]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[240px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#577064]" />
              <input
                type="text"
                placeholder="Search booking, host, vehicle..."
                value={settlementSearch}
                onChange={(e) => setSettlementSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#0e1713] border border-[#1c3229] text-xs text-white placeholder-[#577064] focus:outline-none focus:border-[#00D26A]"
              />
            </div>
          </div>

          {/* Table */}
          <div className="bg-[#121e19] border border-[#1c3229] rounded-2xl p-4 overflow-x-auto shadow-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1c3229] text-[11px] text-[#577064] uppercase font-medium">
                  <th className="pb-3 px-2">Booking &amp; Vehicle</th>
                  <th className="pb-3 px-2">Fleet Host Partner</th>
                  <th className="pb-3 px-2">Trip Completed</th>
                  <th className="pb-3 px-2">Gross (100%)</th>
                  <th className="pb-3 px-2">Fee (20%)</th>
                  <th className="pb-3 px-2">Payable to Host (80%)</th>
                  <th className="pb-3 px-2">Receiving Bank Details</th>
                  <th className="pb-3 px-2">Payout Status</th>
                  <th className="pb-3 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1c3229]/60 text-xs">
                {filteredSettlements.length > 0 ? (
                  filteredSettlements.map((item) => {
                    const isPaid = item.payableStatus === 'PAID';
                    const hasBank = !!item.bankDetails;

                    return (
                      <tr key={item.bookingId} className="hover:bg-[#172721] transition-colors">
                        {/* Booking & Vehicle */}
                        <td className="py-3 px-2 font-mono">
                          <span className="font-bold text-[#00D26A] block">{item.bookingNumber}</span>
                          <span className="text-[11px] font-sans font-medium text-white block">
                            {item.vehicle?.make} {item.vehicle?.model}
                          </span>
                          <span className="text-[10px] font-mono text-[#577064]">
                            {item.vehicle?.registrationNumber || item.vehicle?.category}
                          </span>
                        </td>

                        {/* Fleet Host */}
                        <td className="py-3 px-2">
                          <span className="font-semibold text-white block">{item.host?.name || 'Fleet Host'}</span>
                          {item.host?.businessName && (
                            <span className="text-[10px] text-[#8ba398] block">{item.host?.businessName}</span>
                          )}
                          <span className="text-[10px] text-[#577064] font-mono">{item.host?.phone}</span>
                        </td>

                        {/* Trip Completed */}
                        <td className="py-3 px-2 text-[#8ba398]">
                          {item.completedAt ? (
                            <>
                              <span className="block text-white font-medium">
                                {new Date(item.completedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                              <span className="text-[10px] text-[#577064]">
                                {new Date(item.completedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </>
                          ) : (
                            <span className="text-[#577064]">Completed</span>
                          )}
                        </td>

                        {/* Gross Amount */}
                        <td className="py-3 px-2 font-mono text-white">
                          ₹{Number(item.grossAmount || 0).toLocaleString('en-IN')}
                        </td>

                        {/* Commission */}
                        <td className="py-3 px-2 font-mono text-amber-400">
                          -₹{Number(item.commissionAmount || 0).toLocaleString('en-IN')}
                        </td>

                        {/* Net Host Share */}
                        <td className="py-3 px-2 font-mono font-bold text-[#00D26A] text-sm">
                          ₹{Number(item.netPayableAmount || 0).toLocaleString('en-IN')}
                        </td>

                        {/* Bank Details */}
                        <td className="py-3 px-2">
                          {hasBank ? (
                            <div>
                              <span className="font-semibold text-white block">
                                {item.bankDetails.bankName || 'Verified Bank'}
                              </span>
                              <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#00D26A] mt-0.5">
                                <span>A/C: {item.bankDetails.accountNumberToken || item.bankDetails.accountNumber || '••••••••'}</span>
                                {item.bankDetails.ifscCode && <span>• {item.bankDetails.ifscCode}</span>}
                                <button
                                  type="button"
                                  onClick={() => handleCopy(item.bankDetails.accountNumberToken || item.bankDetails.accountNumber, `${item.bookingId}-acc`)}
                                  className="text-[#577064] hover:text-[#00D26A]"
                                  title="Copy Account Number"
                                >
                                  {copiedField === `${item.bookingId}-acc` ? <Check size={11} className="text-[#00D26A]" /> : <Copy size={11} />}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[10px] text-amber-400/80 bg-amber-400/10 px-2 py-0.5 rounded">
                              Bank Details Pending
                            </span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3 px-2">
                          {isPaid ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-[#00D26A] border border-emerald-500/30 flex items-center gap-1 w-fit">
                              <CheckCircle2 size={11} />
                              <span>Paid &amp; Settled</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1 w-fit">
                              <Clock size={11} />
                              <span>Ready for Payout</span>
                            </span>
                          )}
                        </td>

                        {/* Action */}
                        <td className="py-3 px-2 text-right">
                          {isPaid ? (
                            <button
                              type="button"
                              onClick={() => {
                                alert(
                                  `Settlement Receipt:\n\nBooking: ${item.bookingNumber}\nHost: ${item.host?.name}\nAmount Paid: ₹${Number(item.netPayableAmount).toLocaleString('en-IN')}\nDisbursed Date: ${item.paidAt ? new Date(item.paidAt).toLocaleString() : 'Done'}\nUTR / Ref: ${item.transactionReference || 'Direct Bank Settlement'}`
                                );
                              }}
                              className="px-2.5 py-1 text-[11px] text-[#8ba398] hover:text-[#00D26A] hover:bg-[#172721] rounded-lg transition-colors font-semibold"
                            >
                              View Receipt
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenPaySettlement(item)}
                              className="px-3.5 py-1.5 rounded-xl bg-[#00D26A] hover:bg-[#00F078] text-black font-bold text-xs shadow-md hover:shadow-emerald-500/20 transition-all flex items-center gap-1.5 ml-auto"
                            >
                              <Send size={12} />
                              <span>Pay Host</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-[#8ba398]">
                      <div className="flex flex-col items-center justify-center gap-1.5 font-sans">
                        <Car size={32} className="text-[#577064]" />
                        <p className="text-sm font-semibold text-white">No completed rental settlements found</p>
                        <p className="text-xs text-[#577064]">
                          {settlementFilter === 'PENDING'
                            ? 'All completed vehicle rentals have already been disbursed to hosts!'
                            : 'When customer vehicle rentals are completed, host earnings (80%) appear here for payment.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Host Payout Batches Table */}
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
              {payouts.length > 0 ? (
                payouts.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedPayout(p)}
                    className="hover:bg-[#172721] transition-colors cursor-pointer"
                    title="Click row to inspect payout details"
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
                      <p className="text-sm font-semibold text-white">No host payout batches found</p>
                      <p className="text-xs text-[#577064]">Completed bookings will generate payout disbursements here.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: Double-Entry Ledger Table */}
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
              {ledgerEntries.length > 0 ? (
                ledgerEntries.map((l) => (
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

      {/* MODAL 1: PAY HOST FOR COMPLETED RENTAL */}
      {selectedSettlement && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#1c3229] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#00D26A]/10 text-[#00D26A] flex items-center justify-center">
                  <Send size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Disburse Host Payment</h3>
                  <span className="text-[11px] font-mono text-[#00D26A]">{selectedSettlement.bookingNumber}</span>
                </div>
              </div>
              <button
                onClick={() => setSelectedSettlement(null)}
                className="text-[#8ba398] hover:text-white text-xs font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* Host & Trip Info */}
            <div className="p-3 bg-[#121e19] rounded-xl border border-[#1c3229] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[#577064] block text-[10px] uppercase font-bold">Fleet Host Partner</span>
                  <span className="font-bold text-white text-sm">{selectedSettlement.host?.name || 'Partner Host'}</span>
                  {selectedSettlement.host?.phone && (
                    <span className="text-[#8ba398] block text-[11px] font-mono">{selectedSettlement.host?.phone}</span>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-[#577064] block text-[10px] uppercase font-bold">Vehicle</span>
                  <span className="font-semibold text-white">
                    {selectedSettlement.vehicle?.make} {selectedSettlement.vehicle?.model}
                  </span>
                  <span className="text-[10px] text-[#577064] block font-mono">
                    {selectedSettlement.vehicle?.registrationNumber || selectedSettlement.vehicle?.category}
                  </span>
                </div>
              </div>

              {/* Commercial Split 80/20 Breakdown */}
              <div className="pt-2 border-t border-[#1c3229] grid grid-cols-3 gap-2 text-center">
                <div className="bg-[#0a110e] p-2 rounded-lg border border-[#1c3229]">
                  <span className="text-[9px] text-[#577064] uppercase block font-bold">Gross Total</span>
                  <span className="font-mono font-bold text-white">₹{Number(selectedSettlement.grossAmount).toLocaleString('en-IN')}</span>
                </div>
                <div className="bg-[#0a110e] p-2 rounded-lg border border-[#1c3229]">
                  <span className="text-[9px] text-amber-400 uppercase block font-bold">Platform (20%)</span>
                  <span className="font-mono font-bold text-amber-400">-₹{Number(selectedSettlement.commissionAmount).toLocaleString('en-IN')}</span>
                </div>
                <div className="bg-[#00D26A]/10 p-2 rounded-lg border border-[#00D26A]/30">
                  <span className="text-[9px] text-[#00D26A] uppercase block font-bold">Net Host (80%)</span>
                  <span className="font-mono font-extrabold text-[#00D26A] text-sm">₹{Number(selectedSettlement.netPayableAmount).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Host Receiving Bank Details Card */}
            <div className="p-3.5 bg-[#0a110e] rounded-xl border border-[#1c3229] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <CreditCard size={14} className="text-[#00D26A]" />
                  <span>Host Receiving Bank Account</span>
                </span>
                {selectedSettlement.bankDetails ? (
                  <span className="text-[10px] font-bold text-[#00D26A] bg-emerald-500/10 px-2 py-0.5 rounded border border-[#00D26A]/30">
                    Verified
                  </span>
                ) : (
                  <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                    Bank Not Added
                  </span>
                )}
              </div>

              {selectedSettlement.bankDetails ? (
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[#577064] block text-[10px]">Bank Name</span>
                      <span className="text-white font-bold">{selectedSettlement.bankDetails.bankName || 'Partner Bank'}</span>
                    </div>
                    <div>
                      <span className="text-[#577064] block text-[10px]">Beneficiary Name</span>
                      <span className="text-white font-semibold truncate">
                        {selectedSettlement.bankDetails.accountHolderName || selectedSettlement.host?.name}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-[#1c3229]/60">
                    <div>
                      <span className="text-[#577064] block text-[10px]">Account Number</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-white font-mono font-bold text-sm">
                          {selectedSettlement.bankDetails.accountNumber || selectedSettlement.bankDetails.accountNumberToken || '••••••••'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(selectedSettlement.bankDetails.accountNumber || selectedSettlement.bankDetails.accountNumberToken, 'acc')}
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
                          {selectedSettlement.bankDetails.ifscCode || 'Not provided'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(selectedSettlement.bankDetails.ifscCode, 'ifsc')}
                          className="px-1.5 py-0.5 rounded bg-[#172721] text-[#00D26A] hover:bg-[#00D26A] hover:text-black transition"
                          title="Copy IFSC"
                        >
                          {copiedField === 'ifsc' ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {selectedSettlement.bankDetails.upiId && (
                    <div className="flex items-center justify-between pt-1 border-t border-[#1c3229]/40 text-[11px]">
                      <span className="text-[#577064]">UPI ID:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-emerald-400 font-mono font-bold">{selectedSettlement.bankDetails.upiId}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(selectedSettlement.bankDetails.upiId, 'upi')}
                          className="text-[#8ba398] hover:text-[#00D26A]"
                        >
                          {copiedField === 'upi' ? <Check size={11} className="text-[#00D26A]" /> : <Copy size={11} />}
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopyAll(selectedSettlement.bankDetails, selectedSettlement.netPayableAmount, selectedSettlement.host?.name)}
                    className="w-full mt-2 py-1.5 rounded-lg bg-[#172721] hover:bg-[#00D26A] hover:text-black text-[11px] font-bold text-[#00D26A] border border-[#1c3229] transition flex items-center justify-center gap-1.5"
                  >
                    {copiedField === 'all' ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedField === 'all' ? 'Copied Full Bank Details!' : '1-Click Copy Details for NEFT / IMPS'}</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-amber-400/90">
                  Host has not provided bank details yet. You can still record direct payment or contact host at {selectedSettlement.host?.phone}.
                </p>
              )}
            </div>

            {/* Payment Input Form */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#8ba398] mb-1">Payment Method / Channel:</label>
                <select
                  value={payoutMethod}
                  onChange={(e) => setPayoutMethod(e.target.value)}
                  className="w-full bg-[#121e19] border border-[#1c3229] rounded-xl px-3 py-2 text-white text-xs font-semibold focus:border-[#00D26A] focus:outline-none"
                >
                  <option value="BANK_TRANSFER">Bank Transfer (NEFT / IMPS / RTGS)</option>
                  <option value="UPI">UPI Direct Payment</option>
                  <option value="CHEQUE">Cheque / Cash Settlement</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#8ba398] mb-1">
                  Bank UTR / Transaction Reference Number:
                </label>
                <input
                  type="text"
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="e.g. UTR-928374928"
                  className="w-full bg-[#121e19] border border-[#1c3229] rounded-xl px-3 py-2 text-white text-xs font-mono focus:border-[#00D26A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-[#8ba398] mb-1">Admin Notes (Optional):</label>
                <input
                  type="text"
                  value={payoutNotes}
                  onChange={(e) => setPayoutNotes(e.target.value)}
                  placeholder="e.g. Disbursed via ICICI Corporate Banking"
                  className="w-full bg-[#121e19] border border-[#1c3229] rounded-xl px-3 py-2 text-white text-xs focus:border-[#00D26A] focus:outline-none"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-2 border-t border-[#1c3229]">
              <button
                type="button"
                onClick={() => setSelectedSettlement(null)}
                className="px-3 py-1.5 text-xs text-[#8ba398] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPayVendor}
                disabled={actionLoading}
                className="btn-glossy btn-glossy-emerald px-4 py-2 text-xs font-bold text-black flex items-center gap-1.5 shadow-lg"
              >
                {actionLoading && <Loader2 size={13} className="animate-spin" />}
                <span>Confirm Payment (₹{Number(selectedSettlement.netPayableAmount).toLocaleString('en-IN')})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Existing Payout Batch Inspection Modal */}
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
