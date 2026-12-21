import React, { useState, useMemo, useEffect } from 'react';
import { vendorApi } from '../lib/api';
import VendorRecurringBookings from './VendorRecurringBookings';
import {
  Calendar,
  Search,
  Filter,
  Eye,
  X,
  User,
  Car,
  Clock,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  FileText,
  DollarSign,
  ChevronRight,
  RefreshCw,
  Camera,
  CheckCircle2,
  Maximize2
} from 'lucide-react';

const normalizeMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  const raw = url.trim();
  if (!raw) return '';
  if (raw.startsWith('data:') || raw.startsWith('blob:')) return raw;
  const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const storageOrigin = `${typeof window !== 'undefined' ? window.location.protocol : 'http:'}//${host}:9000`;
  if (raw.startsWith('/rental-vehicle-assets/')) return `${storageOrigin}${raw}`;
  if (raw.startsWith('/')) return raw;
  return raw.replace(/https?:\/\/(?:host\.docker\.internal|minio|localhost|127\.0\.0\.1):9000/gi, storageOrigin);
};

function VehiclePhoto({ images = [], fallback, alt, className }) {
  const candidates = [...new Set([...(images || []), fallback].filter(Boolean).map(normalizeMediaUrl))];
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [candidates.join('|')]);
  if (!candidates[index]) {
    return <div className={`${className} flex items-center justify-center text-slate-400`}><Car className="h-5 w-5" /></div>;
  }
  return <img src={candidates[index]} alt={alt || 'Vehicle'} className={className} onError={() => setIndex((current) => current + 1)} />;
}

const EMPTY_BOOKINGS = [];

export default function BookingsTab({
  bookings = EMPTY_BOOKINGS,
  bookingsError = '',
  isRefreshing = false,
  onRefresh,
  onOpenInspection,
  onRaiseTicket,
}) {
  const bookingList = useMemo(() => Array.isArray(bookings) ? bookings : [], [bookings]);

  // Filter & Search states
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal for Detailed Booking View Page
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [bookingDetails, setBookingDetails] = useState(null);
  const [detailsError, setDetailsError] = useState('');
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState(null);

  const formatCurrency = (amount) =>
    Number(amount || 0).toLocaleString('en-IN');

  useEffect(() => {
    if (!selectedBooking?.dbId) {
      setBookingDetails(null);
      setDetailsError('');
      return;
    }
    let active = true;
    setDetailsLoading(true);
    setDetailsError('');
    Promise.all([
      vendorApi.getBooking(selectedBooking.dbId),
      vendorApi.getBookingPayment(selectedBooking.dbId),
      vendorApi.getRentalDetails(selectedBooking.dbId),
    ])
      .then(([booking, payment, rental]) => {
        if (active) setBookingDetails({ booking, payment, rental });
      })
      .catch((error) => {
        if (active) setDetailsError(error?.message || 'Could not load complete booking details.');
      })
      .finally(() => {
        if (active) setDetailsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedBooking?.dbId]);

  // Filter logic
  const filteredBookings = useMemo(() => {
    return bookingList.filter((b) => {
      const matchesSearch =
        (b.id || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (b.vehicleName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (b.customerName || '').toLowerCase().includes(searchQuery.toLowerCase());

      if (activeTab === 'ALL') return matchesSearch;
      if (activeTab === 'PAYMENT_PENDING') return matchesSearch && b.status === 'PAYMENT_PENDING';
      if (activeTab === 'UPCOMING') return matchesSearch && (b.status === 'UPCOMING' || b.status === 'CONFIRMED');
      if (activeTab === 'ACTIVE') return matchesSearch && (b.status === 'ACTIVE' || b.status === 'PICKUP_PENDING' || b.status === 'RETURN_PENDING');
      if (activeTab === 'COMPLETED') return matchesSearch && b.status === 'COMPLETED';
      if (activeTab === 'CANCELLED') return matchesSearch && b.status === 'CANCELLED';
      if (activeTab === 'DISPUTED') return matchesSearch && b.status === 'DISPUTED';

      return matchesSearch;
    });
  }, [bookingList, searchQuery, activeTab]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'COMPLETED':
        return 'border-emerald-200 bg-emerald-50 text-emerald-700';
      case 'ACTIVE':
        return 'border-blue-200 bg-blue-50 text-blue-700';
      case 'PICKUP_PENDING':
      case 'RETURN_PENDING':
      case 'INSPECTION':
      case 'PAYMENT_PENDING':
        return 'border-amber-200 bg-amber-50 text-amber-700';
      case 'UPCOMING':
      case 'CONFIRMED':
        return 'border-orange-200 bg-orange-50 text-[#E56A00]';
      case 'CANCELLED':
        return 'border-rose-200 bg-rose-50 text-rose-700';
      case 'DISPUTED':
        return 'border-amber-200 bg-amber-50 text-amber-700';
      default:
        return 'border-slate-200 bg-slate-100 text-slate-600';
    }
  };

  return (
    <div className="space-y-4">
      <VendorRecurringBookings />
      {/* Header & Stats Bar */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Booking Management & Lifecycle
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Monitor active rentals, upcoming pickups, settlements & dispute resolutions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-fit rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
              {bookingList.length} Bookings Loaded
            </span>
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#FF7A00] ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh bookings'}
            </button>
          </div>
        </div>

        {bookingsError && (
          <div role="alert" className="border-b border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-700">
            {bookingsError}
          </div>
        )}

        {/* Filter Navigation Tabs */}
        <div className="flex border-b border-slate-100 bg-slate-50/50 px-5 py-2.5 overflow-x-auto gap-2">
          {[
            { id: 'ALL', label: 'All Bookings' },
            { id: 'PAYMENT_PENDING', label: 'Payment Pending' },
            { id: 'UPCOMING', label: 'Upcoming' },
            { id: 'ACTIVE', label: 'Active Rentals' },
            { id: 'COMPLETED', label: 'Completed' },
            { id: 'CANCELLED', label: 'Cancelled' },
            { id: 'DISPUTED', label: 'Disputed' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                activeTab === tab.id
                  ? 'cd-vendor-brand-gradient text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-slate-100 bg-white">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by ID, vehicle, or customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-800 outline-none focus:border-[#FF7A00] focus:bg-white"
            />
          </div>
        </div>

        {/* Bookings Table */}
        <div className="overflow-x-auto">
          <table className="host-bookings-table w-full min-w-[1000px] text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-4">Booking ID</th>
                <th className="whitespace-nowrap px-4 py-4">Vehicle</th>
                <th className="whitespace-nowrap px-4 py-4">Customer</th>
                <th className="whitespace-nowrap px-4 py-4">Pickup / Return</th>
                <th className="whitespace-nowrap px-4 py-4">Status</th>
                <th className="whitespace-nowrap px-4 py-4">Total Paid by User</th>
                <th className="whitespace-nowrap px-4 py-4">
                  Payment Status
                </th>
                <th className="whitespace-nowrap px-4 py-4 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredBookings.length > 0 ? (
                filteredBookings.map((b) => {
                  const statusStyle = getStatusBadge(b.status);
                  const totalPaid = b.customerPaid || (Number(b.totalAmount || b.grossAmount || 0) + Number(b.securityDepositAmount || 0));

                  return (
                    <tr
                      key={b.id}
                      className="transition-colors hover:bg-slate-50/80 cursor-pointer"
                      onClick={() => setSelectedBooking(b)}
                    >
                      <td data-label="Booking ID" className="whitespace-nowrap px-4 py-4 font-mono font-medium text-slate-700">
                        {b.id}
                      </td>

                      <td data-label="Vehicle" className="whitespace-nowrap px-4 py-4">
                        <div className="flex items-center gap-3">
                          <VehiclePhoto
                            images={b.vehicleImages}
                            fallback={b.vehicleImage}
                            alt={b.vehicleName}
                            className="h-10 w-14 rounded-lg object-cover border border-slate-200 bg-slate-100 flex-shrink-0"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">{b.vehicleName}</span>
                            {b.vehicleRegistration && (
                              <span className="text-[10px] font-mono text-slate-500 block">{b.vehicleRegistration}</span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td data-label="Customer" className="px-4 py-4">
                        <div className="whitespace-nowrap font-medium text-slate-800">
                          {b.customerName || 'Customer'}
                        </div>
                        <div className="mt-0.5 whitespace-nowrap text-[11px] text-slate-500">
                          {b.customerPhone || 'N/A'}
                        </div>
                      </td>

                      <td data-label="Pickup / Return" className="px-4 py-4">
                        <div className="whitespace-nowrap text-[11px] font-medium text-slate-700">
                          {b.pickupTime || 'N/A'}
                        </div>
                        <div className="whitespace-nowrap text-[10px] text-slate-400">
                          to {b.returnTime || 'N/A'}
                        </div>
                      </td>

                      <td data-label="Status" className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyle}`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {b.status}
                        </span>
                      </td>

                      <td data-label="Total Paid" className="whitespace-nowrap px-4 py-4">
                        <span className="block text-sm font-bold text-slate-900">
                          ₹{formatCurrency(totalPaid)}
                        </span>
                        {b.securityDepositAmount ? (
                          <span className="block text-[10px] text-slate-500 font-normal">
                            Incl. ₹{formatCurrency(b.securityDepositAmount)} deposit
                          </span>
                        ) : null}
                      </td>

                      <td data-label="Payment Status" className="whitespace-nowrap px-4 py-4 font-semibold text-emerald-700">
                        {b.paymentStatus || 'Unavailable'}
                      </td>

                      <td data-label="" className="whitespace-nowrap px-4 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(b)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#FF7A00]" /> View
                          </button>

                          {['CONFIRMED', 'ACTIVE'].includes(b.status) && (
                            <button
                              type="button"
                              onClick={() => onOpenInspection?.(b)}
                              className="rounded-lg cd-vendor-brand-gradient px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:opacity-95"
                            >
                              Inspect
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-4 py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                      <Calendar className="h-6 w-6" />
                    </div>
                    <p className="mt-3 font-semibold text-slate-800">
                      No bookings found
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      No bookings match your current search or tab filters.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-white px-5 py-3">
          <span className="text-xs text-slate-500">
            Booking Management System
          </span>
          <span className="text-xs font-medium text-slate-500">
            {filteredBookings.length} records shown
          </span>
        </div>
      </div>

      {/* DETAILED BOOKING PAGE / MODAL SHEET */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm sm:p-5"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl p-6 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">
                    Booking Details ({selectedBooking.id})
                  </h3>
                  <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${getStatusBadge(selectedBooking.status)}`}>
                    {selectedBooking.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Comprehensive breakdown of customer, vehicle, pricing & lifecycle state.
                </p>
              </div>

              <button
                onClick={() => setSelectedBooking(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Section 1: Customer & Booking Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs">
              <div>
                <span className="text-slate-400 font-medium block">Customer Information</span>
                <p className="font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-[#FF7A00]" />
                  {selectedBooking.customerName || 'Customer'}
                </p>
                <p className="text-slate-600 mt-0.5">{selectedBooking.customerPhone || 'N/A'}</p>
                {selectedBooking.faceVerified && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-semibold mt-1">
                    <ShieldCheck className="h-3 w-3" /> Face KYC Verified
                  </span>
                )}
              </div>

              <div>
                <span className="text-slate-400 font-medium block">Rental Duration & Timing</span>
                <p className="font-semibold text-slate-800 mt-1">
                  Pickup: <span className="text-slate-900">{selectedBooking.pickupTime || 'N/A'}</span>
                </p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  Return: <span className="text-slate-900">{selectedBooking.returnTime || 'N/A'}</span>
                </p>
              </div>
            </div>

            {/* Section 2: Vehicle & Location Details */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Vehicle & Pickup Details</h4>
              <div className="rounded-xl border p-4 space-y-3 text-xs bg-white">
                <div className="flex items-center gap-3.5">
                  <VehiclePhoto
                    images={[
                      ...(selectedBooking.vehicleImages || []),
                      ...(bookingDetails?.booking?.vehicle?.media || []).map((media) => media.fileUrl || media.url || media.thumbnailUrl),
                    ]}
                    fallback={selectedBooking.vehicleImage || bookingDetails?.booking?.vehicle?.coverImageUrl}
                    alt={selectedBooking.vehicleName}
                    className="h-16 w-24 rounded-lg object-cover border border-slate-200 bg-slate-100 flex-shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-900 text-sm">
                        {selectedBooking.vehicleName}
                      </span>
                      {selectedBooking.vehicleCategory && (
                        <span className="bg-orange-50 text-[#E56A00] text-[10px] font-bold px-2 py-0.5 rounded border border-orange-100 uppercase">
                          {selectedBooking.vehicleCategory}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-slate-500 text-[11px]">
                      {selectedBooking.vehicleRegistration && (
                        <span className="bg-slate-100 px-2 py-0.5 rounded font-mono font-bold text-slate-800">
                          {selectedBooking.vehicleRegistration}
                        </span>
                      )}
                      {selectedBooking.vehicleFuel && <span>• {selectedBooking.vehicleFuel}</span>}
                    </div>
                  </div>
                </div>
                <div className="text-slate-600 pt-2 border-t flex items-start gap-1.5">
                  <MapPin className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    Pickup Location:{' '}
                    {[
                      bookingDetails?.booking?.pickupLocation?.addressLine,
                      bookingDetails?.booking?.pickupLocation?.area,
                      bookingDetails?.booking?.pickupLocation?.city,
                      bookingDetails?.booking?.pickupLocation?.state,
                    ].filter(Boolean).join(', ') || selectedBooking?.pickupLocation || 'Station Hub'}
                  </span>
                </div>
              </div>
            </div>

            {/* Section 3: Financial & Revenue Split */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Payment & Fare Details</h4>
              {detailsLoading && <p className="text-xs text-slate-500">Loading authenticated booking, payment, and rental details…</p>}
              {detailsError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{detailsError}</p>}
              
              {(() => {
                const subtotal = Number(bookingDetails?.payment?.subtotal ?? bookingDetails?.booking?.subtotal ?? selectedBooking?.subtotal ?? 0);
                const discount = Number(bookingDetails?.payment?.discountAmount ?? bookingDetails?.booking?.discountAmount ?? selectedBooking?.discountAmount ?? 0);
                const platformFee = Number(bookingDetails?.payment?.platformFee ?? bookingDetails?.booking?.platformFee ?? selectedBooking?.platformFee ?? 99);
                const tax = Number(bookingDetails?.payment?.taxAmount ?? bookingDetails?.booking?.taxAmount ?? selectedBooking?.taxAmount ?? 0);
                const deposit = Number(bookingDetails?.payment?.securityDepositAmount ?? bookingDetails?.booking?.securityDepositAmount ?? selectedBooking?.securityDepositAmount ?? 0);
                const totalAmount = Number(bookingDetails?.payment?.totalAmount ?? bookingDetails?.booking?.totalAmount ?? selectedBooking?.grossAmount ?? 0);
                const customerPaid = bookingDetails?.payment?.customerPaidAmount != null
                  ? Number(bookingDetails.payment.customerPaidAmount)
                  : (selectedBooking?.customerPaid || (totalAmount + deposit));
                const ownerPayable = bookingDetails?.payment?.ownerPayable?.netPayableAmount != null
                  ? Number(bookingDetails.payment.ownerPayable.netPayableAmount)
                  : (selectedBooking?.ownerShare || Math.round(subtotal * 0.8));

                return (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                        <span className="text-emerald-700 font-medium block">Total Customer Paid</span>
                        <span className="text-base font-bold text-emerald-800 mt-1 block">
                          ₹{formatCurrency(customerPaid)}
                        </span>
                        <span className="text-[10px] text-emerald-600">Full checkout payment</span>
                      </div>

                      <div className="rounded-xl border bg-slate-50 p-3">
                        <span className="text-slate-500 block">Payment status</span>
                        <span className="text-sm font-bold text-slate-900 mt-1 block">
                          {bookingDetails?.payment?.paymentStatus || selectedBooking.paymentStatus || 'Unavailable'}
                        </span>
                      </div>

                      <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-3">
                        <span className="text-[#E56A00] font-medium block">Rental status</span>
                        <span className="text-sm font-bold text-[#C2410C] mt-1 block">
                          {bookingDetails?.rental?.rentalSession?.status || selectedBooking.status}
                        </span>
                      </div>

                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                        <span className="text-emerald-700 font-medium block">Host Net Payout</span>
                        <span className="text-base font-bold text-emerald-800 mt-1 block">
                          ₹{formatCurrency(ownerPayable)}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-slate-500">
                          {bookingDetails?.payment?.ownerPayable?.status || '80% Host Share'}
                        </span>
                      </div>
                    </div>

                    {onRaiseTicket && (
                      <button type="button" onClick={() => onRaiseTicket(selectedBooking.id)}
                        className="w-fit rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-800">
                        Raise Ticket
                      </button>
                    )}

                    {/* Complete Itemized Fare Summary */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                      <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block border-b pb-1.5">
                        Itemized Booking Breakdown
                      </span>
                      <div className="flex justify-between text-slate-600">
                        <span>Base Vehicle Rental:</span>
                        <span className="font-mono font-semibold text-slate-900">₹{formatCurrency(subtotal)}</span>
                      </div>
                      {discount > 0 && (
                        <div className="flex justify-between text-emerald-700 font-medium">
                          <span>Offer / Promo Discount Applied:</span>
                          <span className="font-mono font-semibold">-₹{formatCurrency(discount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-600">
                        <span>Platform & Facilitation Fee:</span>
                        <span className="font-mono text-slate-900">₹{formatCurrency(platformFee)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>GST & Government Levies (18%):</span>
                        <span className="font-mono text-slate-900">₹{formatCurrency(tax)}</span>
                      </div>
                      <div className="flex justify-between text-sky-700">
                        <span>Refundable Security Deposit:</span>
                        <span className="font-mono font-semibold">₹{formatCurrency(deposit)}</span>
                      </div>
                      <div className="flex justify-between border-t border-slate-200 pt-2 text-slate-900 font-bold text-sm">
                        <span>Final Customer Payment:</span>
                        <span className="font-mono text-emerald-700">₹{formatCurrency(customerPaid)}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {bookingDetails?.payment?.payments?.length > 0 && (
                <div className="rounded-lg border border-slate-200 p-3 text-xs">
                  <p className="mb-2 font-semibold text-slate-700">Payment records</p>
                  {bookingDetails.payment.payments.map((payment) => (
                    <p key={payment.id} className="text-slate-600">
                      {payment.status} · ₹{formatCurrency(payment.amount)} · {payment.createdAt ? new Date(payment.createdAt).toLocaleString('en-IN') : 'Date unavailable'}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Section 4: Pickup & Inspection Metrics */}
            {(() => {
              const rentalSession = bookingDetails?.rental?.rentalSession;
              const allInspections = rentalSession?.inspections || [];
              const pickupInsp = allInspections.find((i) => i.inspectionType === 'PICKUP');
              const returnInsp = allInspections.find((i) => i.inspectionType === 'RETURN');
              const pickupPhotos = pickupInsp?.media || [];
              const returnPhotos = returnInsp?.media || [];
              const damageReports = bookingDetails?.rental?.damageReports || rentalSession?.damageReports || [];

              const REQUIRED_CATEGORIES = [
                { key: 'FRONT', label: 'Front Exterior' },
                { key: 'REAR', label: 'Rear Exterior' },
                { key: 'LEFT', label: 'Left Side' },
                { key: 'RIGHT', label: 'Right Side' },
                { key: 'INTERIOR_DASHBOARD', label: 'Dashboard & Console' },
                { key: 'INTERIOR_SEATS', label: 'Seats & Cabin' },
              ];

              return (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Camera className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Pickup & Inspection Audit</span>
                    </h4>
                    {pickupPhotos.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="h-3 w-3" /> {pickupPhotos.length}/6 Photos
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div className="rounded-lg border p-2.5 bg-slate-50">
                      <span className="text-slate-500 text-[11px]">Start Odometer</span>
                      <p className="font-mono font-bold text-slate-800 mt-0.5">
                        {rentalSession?.startOdometer != null ? `${rentalSession.startOdometer} KM` : 'Pending'}
                      </p>
                    </div>

                    <div className="rounded-lg border p-2.5 bg-slate-50">
                      <span className="text-slate-500 text-[11px]">Start Fuel / Charge</span>
                      <p className="font-bold text-slate-800 mt-0.5">
                        {rentalSession?.startFuelLevel != null ? `${rentalSession.startFuelLevel}%` : 'Pending'}
                      </p>
                    </div>

                    <div className="rounded-lg border p-2.5 bg-slate-50">
                      <span className="text-slate-500 text-[11px]">Return Odometer</span>
                      <p className="font-mono font-bold text-slate-800 mt-0.5">
                        {rentalSession?.endOdometer != null ? `${rentalSession.endOdometer} KM` : 'Pending'}
                      </p>
                    </div>

                    <div className="rounded-lg border p-2.5 bg-slate-50">
                      <span className="text-slate-500 text-[11px]">Return Fuel</span>
                      <p className="font-bold text-slate-800 mt-0.5">
                        {rentalSession?.endFuelLevel != null ? `${rentalSession.endFuelLevel}%` : 'Pending'}
                      </p>
                    </div>
                  </div>

                  {/* Pickup Photos Grid */}
                  <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-800">
                        Pickup Verification Photos ({pickupPhotos.length}/6)
                      </span>
                      {pickupInsp?.inspectedAt && (
                        <span className="text-[10px] text-slate-500">
                          {new Date(pickupInsp.inspectedAt).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    {pickupPhotos.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                        No inspection photos uploaded yet. When customer or host completes the pickup inspection checklist, photos will be displayed here.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {REQUIRED_CATEGORIES.map((cat) => {
                          const media = pickupPhotos.find((m) => m.category === cat.key) || pickupPhotos.find((m) => m.category?.includes(cat.key));
                          const src = media?.fileUrl ? normalizeMediaUrl(media.fileUrl) : null;

                          return (
                            <div
                              key={cat.key}
                              className={`rounded-lg border p-1.5 flex flex-col justify-between transition-all ${
                                src
                                  ? 'border-slate-200 bg-slate-50/50 hover:border-emerald-300'
                                  : 'border-dashed border-slate-200 bg-slate-50/20'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10px] font-medium text-slate-700 mb-1 px-0.5">
                                <span className="truncate">{cat.label}</span>
                                {src ? (
                                  <span className="text-[9px] text-emerald-600 font-bold">✓</span>
                                ) : (
                                  <span className="text-[9px] text-slate-400">—</span>
                                )}
                              </div>

                              <div className="relative aspect-video w-full rounded bg-slate-100 overflow-hidden flex items-center justify-center">
                                {src ? (
                                  <>
                                    <img
                                      src={src}
                                      alt={cat.label}
                                      className="h-full w-full object-cover cursor-pointer hover:scale-105 transition-transform"
                                      onClick={() => setPreviewPhoto({ url: src, label: `Pickup: ${cat.label}` })}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setPreviewPhoto({ url: src, label: `Pickup: ${cat.label}` })}
                                      className="absolute bottom-1 right-1 p-1 rounded bg-black/60 text-white hover:bg-black"
                                    >
                                      <Maximize2 className="h-2.5 w-2.5" />
                                    </button>
                                  </>
                                ) : (
                                  <Camera className="h-4 w-4 text-slate-300" />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Return Photos Grid (if any) */}
                  {returnPhotos.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-800">
                          Return Inspection Photos ({returnPhotos.length})
                        </span>
                        {returnInsp?.inspectedAt && (
                          <span className="text-[10px] text-slate-500">
                            {new Date(returnInsp.inspectedAt).toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {returnPhotos.map((photo, idx) => {
                          const src = normalizeMediaUrl(photo.fileUrl);
                          return (
                            <div key={photo.id || idx} className="rounded-lg border border-slate-200 bg-slate-50/50 p-1.5">
                              <span className="text-[10px] font-medium text-slate-700 block mb-1 truncate">
                                {photo.category || photo.caption || `Return Photo ${idx + 1}`}
                              </span>
                              <div className="relative aspect-video w-full rounded bg-slate-100 overflow-hidden">
                                <img
                                  src={src}
                                  alt="Return inspection"
                                  className="h-full w-full object-cover cursor-pointer hover:scale-105 transition-transform"
                                  onClick={() => setPreviewPhoto({ url: src, label: `Return: ${photo.caption || photo.category || 'Inspection'}` })}
                                />
                                <button
                                  type="button"
                                  onClick={() => setPreviewPhoto({ url: src, label: `Return: ${photo.caption || photo.category || 'Inspection'}` })}
                                  className="absolute bottom-1 right-1 p-1 rounded bg-black/60 text-white"
                                >
                                  <Maximize2 className="h-2.5 w-2.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Damage Reports */}
                  {damageReports.length > 0 && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 space-y-2 text-xs">
                      <span className="font-bold text-rose-800 flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                        <span>Reported Vehicle Damages ({damageReports.length})</span>
                      </span>
                      {damageReports.map((dmg, idx) => (
                        <div key={dmg.id || idx} className="rounded-lg bg-white p-2 border border-rose-100 text-slate-700">
                          <div className="font-semibold text-rose-900">{dmg.damageType} • {dmg.severity}</div>
                          <div>{dmg.description}</div>
                          {dmg.estimatedCost > 0 && (
                            <div className="font-mono text-rose-700 font-bold mt-1">
                              Repair Estimate: ₹{Number(dmg.estimatedCost).toLocaleString('en-IN')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Section 5: Extra Usage & Dispute Status */}
            {selectedBooking.status === 'DISPUTED' ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600" /> Disputed Booking
                </p>
                <p>This booking is currently under support review regarding damages or late fee calculation.</p>
              </div>
            ) : null}

            {/* Modal Actions Footer */}
            <div className="flex justify-end gap-3 border-t pt-4">
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-200"
              >
                Close Window
              </button>

              {['CONFIRMED', 'ACTIVE'].includes(selectedBooking.status) && (
                <button
                  type="button"
                  onClick={() => {
                    const b = selectedBooking;
                    setSelectedBooking(null);
                    onOpenInspection?.(b);
                  }}
                  className="px-4 py-2 cd-vendor-brand-gradient text-white rounded-lg text-xs font-semibold hover:opacity-95 shadow-sm"
                >
                  {selectedBooking.status === 'CONFIRMED' ? 'Start Pickup Inspection' : 'Start Return Inspection'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Inspection Photos */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl w-full rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3 text-slate-800 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-emerald-700">
                <Camera className="h-4 w-4" />
                <span>{previewPhoto.label || 'Inspection Photo'}</span>
              </span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex items-center justify-center p-3">
              <img
                src={previewPhoto.url}
                alt="Inspection Preview"
                className="max-h-[75vh] max-w-full rounded-xl object-contain border"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
