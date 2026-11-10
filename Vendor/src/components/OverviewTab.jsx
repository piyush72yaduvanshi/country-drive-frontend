import React from 'react';
import { TrendingUp, Wallet, Car, Clock } from 'lucide-react';

export default function OverviewTab({ stats, bookings, bookingsError = '', onOpenInspection }) {
  const formatINR = (amount) => Number(amount || 0).toLocaleString('en-IN');
  const activeBookings = (Array.isArray(bookings) ? bookings : []).filter(
    (b) => b.status === 'ACTIVE'
  );

  return (
    <div className="space-y-6">
      {bookingsError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{bookingsError}</p>}

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Gross Revenue */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-orange-200 hover:shadow-md">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Gross Revenue
            </span>
            <div className="rounded-lg bg-orange-50 p-2 text-[#FF7A00]">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-slate-900">
            ₹{formatINR(stats.totalRevenue || 0)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            From verified completed rentals
          </p>
        </div>

        {/* Owner Earnings */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow-md">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Owner earnings
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-emerald-700">
            ₹{formatINR(stats.ownerEarnings || 0)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            80% of gross revenue
          </p>
        </div>

        {/* Platform Fee */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-orange-200 hover:shadow-md">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Platform commission
            </span>
            <div className="rounded-lg bg-orange-50 p-2 text-[#FF7A00]">
              <Car className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-[#E56A00]">
            ₹{formatINR(stats.platformCommission || 0)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            20% of gross revenue
          </p>
        </div>

        {/* Pending Payout */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-amber-200 hover:shadow-md">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending Payout
            </span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-700">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-amber-700">
            ₹{formatINR(stats.pendingSettlement || 0)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Available for withdrawal
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Total vehicles', stats?.totalVehicles],
          ['Available vehicles', stats?.availableVehicles],
          ['Upcoming bookings', stats?.upcomingBookings],
          ['Completed rentals', stats?.completedRentals],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-2 text-xl font-bold text-slate-900">{value ?? 0}</p>
          </div>
        ))}
      </div>

      {/* Active Rentals */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <div className="rounded-lg bg-orange-50 p-2 text-[#FF7A00]">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Active & Pending Rentals
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Review active rentals and submit a backend-verified return inspection.
            </p>
          </div>
          <span className="ml-auto rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
            {activeBookings.length} rentals
          </span>
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          {activeBookings.length > 0 ? (
            activeBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-orange-200 hover:bg-slate-50/70 md:flex-row md:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">
                      {b.vehicleName}
                    </span>

                    <span className="rounded-md border border-orange-200 bg-orange-50 px-2 py-1 text-xs font-medium text-[#E56A00]">
                      {b.id}
                    </span>

                    {b.status === 'RETURN_PENDING' && (
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                        Return Due
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    Customer:{' '}
                    <span className="font-medium text-slate-800">
                      {b.customerName}
                    </span>{' '}
                    <span className="text-slate-500">
                      ({b.customerPhone || 'Phone unavailable'})
                    </span>
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Pickup:{' '}
                    <span className="text-slate-700">
                      {b.pickupTime}
                    </span>{' '}
                    <span className="mx-1 text-slate-300">|</span>
                    Return:{' '}
                    <span className="text-slate-700">
                      {b.returnTime}
                    </span>
                  </p>
                </div>

                <div className="flex w-full justify-end border-t border-slate-100 pt-3 md:w-auto md:border-0 md:pt-0">
                  <button
                    type="button"
                    onClick={() => onOpenInspection(b)}
                    className="rounded-xl cd-vendor-brand-gradient px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-orange-200/50 transition hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:ring-offset-2"
                  >
                    Inspect & Return
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="py-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                <Car className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800">
                No active rentals
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Active and pending rentals will appear here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
