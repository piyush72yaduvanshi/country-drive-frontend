// Frontend/Vendor/components/SettlementsTab.js
'use client';

import React, { useState } from 'react';
import {
  Landmark,
  Wallet,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  Building2,
  FileSpreadsheet,
  Download,
  Filter,
  ArrowUpRight
} from 'lucide-react';

export default function SettlementsTab({ stats, ledger = [], currentHost }) {
  const [filter, setFilter] = useState('ALL');

  const formatINR = (amt) => Number(amt || 0).toLocaleString('en-IN');

  const filteredLedger = ledger.filter((item) => {
    if (filter === 'ALL') return true;
    if (filter === 'SETTLED') return item.status === 'SETTLED';
    if (filter === 'PENDING') return item.status === 'PENDING';
    return true;
  });

  const settledTotal = ledger
    .filter((l) => l.status === 'SETTLED')
    .reduce((sum, l) => sum + Number(l.ownerEarning || 0), 0);

  const pendingTotal = ledger
    .filter((l) => l.status === 'PENDING')
    .reduce((sum, l) => sum + Number(l.ownerEarning || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Payouts & Double-Entry Settlements</h2>
          <p className="mt-1 text-xs text-slate-500">
            Track bank disbursements, 80/20 commission splits, and automated bank settlements.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Auto Payouts Active (Weekly)
          </span>
        </div>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Net Earned</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900">₹{formatINR(stats?.ownerEarnings || 0)}</p>
          <p className="text-xs text-slate-500 mt-1">80% Host Revenue Share</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Settled</span>
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <Landmark className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-indigo-700">₹{formatINR(settledTotal)}</p>
          <p className="text-xs text-slate-500 mt-1">Transferred to Bank</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pending Settlement</span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-amber-600">₹{formatINR(pendingTotal || stats?.pendingSettlement || 0)}</p>
          <p className="text-xs text-slate-500 mt-1">Next Settlement Batch</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Platform Fee</span>
            <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-purple-700">₹{formatINR(stats?.platformCommission || 0)}</p>
          <p className="text-xs text-slate-500 mt-1">20% Technology & Insurance Fee</p>
        </div>
      </div>

      {/* Verified Bank Account Details */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Registered Settlement Bank Account</h3>
          </div>
          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
            Penny Drop Verified
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100">
          <div>
            <p className="text-slate-400 font-medium">Bank Name</p>
            <p className="text-slate-900 font-bold mt-0.5">{currentHost?.bankDetails?.bankName || 'HDFC Bank'}</p>
          </div>
          <div>
            <p className="text-slate-400 font-medium">Account Number</p>
            <p className="text-slate-900 font-bold mt-0.5 font-mono">{currentHost?.bankDetails?.accountNo || '•••• •••• 4821'}</p>
          </div>
          <div>
            <p className="text-slate-400 font-medium">IFSC Code</p>
            <p className="text-slate-900 font-bold mt-0.5 font-mono">{currentHost?.bankDetails?.ifsc || 'HDFC0001234'}</p>
          </div>
        </div>
      </div>

      {/* Settlement Batches Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/50 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Settlement Transactions & Payouts</h3>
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
                    ? 'bg-indigo-600 text-white'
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
                <th className="py-3 px-4 text-indigo-700">Platform Fee (20%)</th>
                <th className="py-3 px-4 text-emerald-700">Net Host Payout (80%)</th>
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
                    <td className="py-3.5 px-4 font-medium text-indigo-700">-₹{formatINR(row.platformFee)}</td>
                    <td className="py-3.5 px-4 font-bold text-emerald-700">₹{formatINR(row.ownerEarning)}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          row.status === 'SETTLED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {row.status === 'SETTLED' ? 'Settled to Bank' : 'In Hold Period'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">{row.date}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
