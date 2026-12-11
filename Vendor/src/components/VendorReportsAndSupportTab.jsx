// components/VendorReportsAndSupportTab.jsx
import React, { useState, useCallback, useEffect } from 'react';
import {
  Users,
  Bell,
  LifeBuoy,
  BarChart3,
  CheckCircle,
  AlertTriangle,
  Clock,
  Plus,
  FileText,
  Search,
  Filter,
  ArrowUpRight,
  ShieldAlert,
  ChevronRight,
  Download,
  MessageSquare,
  X
} from 'lucide-react';
import { vendorApi } from '../lib/api';

export default function VendorReportsAndSupportTab({
  initialBookingId = null,
  bookings = [],
  ledger = [],
  vehicles = [],
  notifications = [],
  onUpdateNotifications = (_updatedNotifications) => {},
}) {
  const [activeSubTab, setActiveSubTab] = useState('SUPPORT');

  // Support Tickets State
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [ticketsError, setTicketsError] = useState('');

  const [newTicket, setNewTicket] = useState({ category: 'Booking', subject: '', description: '' });
  const [showNewTicketModal, setShowNewTicketModal] = useState(Boolean(initialBookingId));
  const [ticketBookingId, setTicketBookingId] = useState(initialBookingId);
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [supportSection, setSupportSection] = useState('TICKETS');
  const [disputes, setDisputes] = useState([]);
  const [loadingDisputes, setLoadingDisputes] = useState(false);
  const [disputesError, setDisputesError] = useState('');
  const [showNewDisputeModal, setShowNewDisputeModal] = useState(false);
  const [newDispute, setNewDispute] = useState({ bookingId: '', disputeType: 'DAMAGE', title: '', description: '' });
  const [submittingDispute, setSubmittingDispute] = useState(false);
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [disputeMessage, setDisputeMessage] = useState('');
  const [savingDisputeMessage, setSavingDisputeMessage] = useState(false);
  const [disputeDetailsError, setDisputeDetailsError] = useState('');
  const [notificationActionError, setNotificationActionError] = useState('');

  const fetchTickets = useCallback(async () => {
    try {
      setLoadingTickets(true);
      setTicketsError('');
      const res = await vendorApi.getSupportTickets();
      if (Array.isArray(res)) {
        setTickets(res.map((t) => ({
          id: t.id || 'ID unavailable',
          category: t.category || 'General',
          subject: t.subject || 'Inquiry',
          status: t.status || 'OPEN',
          date: t.createdAt ? t.createdAt.split('T')[0] : 'Unavailable',
        })));
      } else {
        throw new Error('The server returned an unexpected support tickets response.');
      }
    } catch (error) {
      setTicketsError(error?.message || 'Could not load support tickets.');
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  const fetchDisputes = useCallback(async () => {
    try {
      setLoadingDisputes(true);
      setDisputesError('');
      const response = await vendorApi.getDisputes();
      if (!Array.isArray(response)) throw new Error('The server returned an unexpected disputes response.');
      setDisputes(response);
    } catch (error) {
      setDisputesError(error?.message || 'Could not load disputes.');
    } finally {
      setLoadingDisputes(false);
    }
  }, []);

  useEffect(() => {
    if (activeSubTab !== 'SUPPORT') return;
    if (supportSection === 'TICKETS') void fetchTickets();
    else void fetchDisputes();
  }, [activeSubTab, supportSection, fetchTickets, fetchDisputes]);

  const formatCurrency = (amount) => Number(amount || 0).toLocaleString('en-IN');

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!newTicket.subject) return;

    try {
      setSubmittingTicket(true);
      await vendorApi.createSupportTicket({
        subject: newTicket.subject,
        description: newTicket.description || newTicket.subject,
        category: newTicket.category,
        bookingId: ticketBookingId || undefined,
      });
      await fetchTickets();
      setNewTicket({ category: 'Booking', subject: '', description: '' });
      setShowNewTicketModal(false);
      setTicketBookingId(null);
    } catch (err) {
      alert(err.message || 'Failed to submit ticket');
    } finally {
      setSubmittingTicket(false);
    }
  };

  const handleRaiseDispute = async (e) => {
    e.preventDefault();
    if (!newDispute.bookingId) return;
    try {
      setSubmittingDispute(true);
      setDisputesError('');
      await vendorApi.raiseDispute(newDispute.bookingId, {
        disputeType: newDispute.disputeType,
        title: newDispute.title,
        description: newDispute.description,
      });
      setShowNewDisputeModal(false);
      setNewDispute({ bookingId: '', disputeType: 'DAMAGE', title: '', description: '' });
      await fetchDisputes();
    } catch (error) {
      setDisputesError(error?.message || 'Could not submit the dispute.');
    } finally {
      setSubmittingDispute(false);
    }
  };

  const openDispute = async (dispute) => {
    try {
      setDisputeDetailsError('');
      const details = await vendorApi.getDisputeDetails(dispute.id);
      setSelectedDispute(details);
    } catch (error) {
      const message = error?.message || 'Could not load dispute details.';
      setDisputeDetailsError(message);
      setDisputesError(message);
    }
  };

  const handleDisputeMessage = async (e) => {
    e.preventDefault();
    if (!selectedDispute || !disputeMessage.trim()) return;
    try {
      setSavingDisputeMessage(true);
      setDisputeDetailsError('');
      await vendorApi.addDisputeMessage(selectedDispute.id, disputeMessage.trim());
      const details = await vendorApi.getDisputeDetails(selectedDispute.id);
      setSelectedDispute(details);
      setDisputeMessage('');
    } catch (error) {
      setDisputeDetailsError(error?.message || 'Could not send dispute message.');
    } finally {
      setSavingDisputeMessage(false);
    }
  };

  const markAllRead = async () => {
    try {
      setNotificationActionError('');
      await vendorApi.markAllNotificationsAsRead();
      onUpdateNotifications(notifications.map((notification) => ({
        ...notification,
        unread: false,
        isRead: true,
      })));
    } catch (error) {
      setNotificationActionError(error?.message || 'Could not mark notifications as read.');
    }
  };

  const customerRows = Array.from(bookings.reduce((customers, booking) => {
    if (!booking.customerId) return customers;
    const customer = customers.get(booking.customerId) || {
      id: booking.customerId,
      name: booking.customerName,
      phone: booking.customerPhone,
      bookings: 0,
      verified: false,
    };
    customer.bookings += 1;
    customer.verified = customer.verified || booking.faceVerified;
    customers.set(booking.customerId, customer);
    return customers;
  }, new Map()).values());

  return (
    <div className="space-y-5">
      {/* Top Header & Sub-Tab Navigation */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Analytics, Notifications & Support Center
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Review backend records, customer history, platform notifications, and support tickets or disputes.
            </p>
          </div>
        </div>

        <div className="flex border-b border-slate-100 bg-slate-50/50 px-5 py-2.5 overflow-x-auto gap-2">
          {[
            { id: 'REPORTS', label: 'Reports & Analytics', icon: BarChart3 },
            { id: 'CUSTOMERS', label: 'Customer History', icon: Users },
            { id: 'NOTIFICATIONS', label: 'Notifications', icon: Bell },
            { id: 'SUPPORT', label: 'Support & Disputes', icon: LifeBuoy },
          ].map((tab) => {
            const IconComp = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  activeSubTab === tab.id
                    ? 'cd-vendor-brand-gradient text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <IconComp className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= 1. REPORTS & ANALYTICS TAB ================= */}
      {activeSubTab === 'REPORTS' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Vendor bookings</span>
              <p className="mt-2 text-2xl font-bold text-slate-900">{bookings.length}</p>
              <p className="mt-1 text-[11px] text-slate-500 font-semibold">Records loaded across backend pages</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Fleet Utilization Rate</span>
              <p className="mt-2 text-2xl font-bold text-slate-900">Unavailable</p>
              <p className="mt-1 text-[11px] text-slate-500 font-semibold">No vendor analytics endpoint</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Average Booking Value</span>
              <p className="mt-2 text-2xl font-bold text-slate-900">Unavailable</p>
              <p className="mt-1 text-[11px] text-slate-500">No vendor-scoped completed-rental analytics</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Vehicle Performance Breakdown</h3>
                <p className="text-xs text-slate-500">Revenue and trip metrics per vehicle</p>
              </div>
              <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-md font-semibold">All listed vehicles</span>
            </div>

            <div className="divide-y text-xs">
              {vehicles.map((v) => (
                <div key={v.id} className="py-3 flex justify-between items-center">
                  <div>
                    <p className="font-bold text-slate-900">{v.name}</p>
                    <p className="text-slate-500 font-mono text-[11px]">{v.regNumber} — {v.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-700">{v.totalEarned == null ? 'Earnings unavailable' : `₹${formatCurrency(v.totalEarned)}`}</p>
                    <p className="text-slate-500 text-[11px]">{v.totalTrips == null ? 'Trip count unavailable' : `${v.totalTrips} trips`}</p>
                  </div>
                </div>
              ))}
              {vehicles.length === 0 && <p className="py-8 text-center text-slate-500">No vehicle performance records available.</p>}
            </div>
          </div>
        </div>
      )}

      {/* ================= 2. CUSTOMER HISTORY TAB ================= */}
      {activeSubTab === 'CUSTOMERS' && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="p-5 border-b bg-slate-50 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Authorized Customer Directory</h3>
              <p className="text-xs text-slate-500">Associated renters and permitted contact records</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 uppercase text-[10px] text-slate-500 font-semibold border-b">
                <tr>
                  <th className="p-4">Customer Name</th>
                  <th className="p-4">Phone Number</th>
                  <th className="p-4">KYC Status</th>
                  <th className="p-4">Bookings</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {customerRows.map((customer) => (
                  <tr key={customer.id} className="hover:bg-slate-50">
                    <td className="p-4 font-bold text-slate-900">{customer.name || 'Customer'}</td>
                    <td className="p-4 font-mono text-slate-600">{customer.phone || 'Unavailable'}</td>
                    <td className="p-4">
                      <span className={`border px-2 py-0.5 rounded-full text-[10px] font-semibold ${customer.verified ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                        {customer.verified ? 'Verified at booking' : 'Not verified / unavailable'}
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-slate-800">{customer.bookings}</td>
                  </tr>
                ))}
                {customerRows.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-slate-500">No customer history returned by the booking API.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= 3. NOTIFICATIONS TAB ================= */}
      {activeSubTab === 'NOTIFICATIONS' && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="p-5 border-b bg-slate-50 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Notification Center</h3>
              <p className="text-xs text-slate-500">Platform notifications. Refreshing is on demand; lifecycle push updates are not available.</p>
            </div>
            <button
              onClick={markAllRead}
              className="text-xs font-semibold text-[#FF7A00] hover:underline bg-orange-50 px-3 py-1.5 rounded-lg"
            >
              Mark all as read
            </button>
          </div>
          {notificationActionError && <p role="alert" className="border-t border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{notificationActionError}</p>}

          <div className="divide-y">
            {notifications.length === 0 && <p className="p-8 text-center text-xs text-slate-500">No notifications returned by the backend.</p>}
            {notifications.map((n) => (
              <div key={n.id} className={`p-4 flex items-start gap-3 transition ${(n.unread ?? !n.isRead) ? 'bg-orange-50/40' : 'bg-white'}`}>
                <div className={`mt-0.5 p-2 rounded-xl ${(n.unread ?? !n.isRead) ? 'cd-vendor-brand-gradient text-white' : 'bg-slate-100 text-slate-500'}`}>
                  <Bell className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-slate-900">{n.title}</h4>
                    <span className="text-[10px] text-slate-400">{n.createdAt ? new Date(n.createdAt).toLocaleString('en-IN') : 'Date unavailable'}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{n.message || n.desc || n.content || ''}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= 4. SUPPORT & DISPUTES TAB ================= */}
      {activeSubTab === 'SUPPORT' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border shadow-sm">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{supportSection === 'TICKETS' ? 'Vendor Support Tickets' : 'Booking Disputes'}</h3>
              <p className="text-xs text-slate-500">Authenticated vendor records from the support API</p>
            </div>
            <button
              onClick={() => supportSection === 'TICKETS' ? setShowNewTicketModal(true) : setShowNewDisputeModal(true)}
              className="inline-flex items-center gap-1.5 cd-vendor-brand-gradient text-white px-4 py-2 rounded-lg text-xs font-semibold hover:opacity-95 shadow-sm"
            >
              <Plus className="h-4 w-4" /> {supportSection === 'TICKETS' ? 'Raise New Ticket' : 'Raise Dispute'}
            </button>
          </div>

          <div className="flex gap-2">
            {[
              ['TICKETS', 'Support tickets'],
              ['DISPUTES', 'Booking disputes'],
            ].map(([section, label]) => (
              <button
                key={section}
                type="button"
                onClick={() => setSupportSection(section)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${supportSection === section ? 'cd-vendor-brand-gradient text-white' : 'border border-slate-200 bg-white text-slate-600'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {supportSection === 'TICKETS' && <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            {ticketsError && <p role="alert" className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{ticketsError}</p>}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 uppercase text-[10px] text-slate-500 font-semibold border-b">
                  <tr>
                    <th className="p-4">Ticket ID</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Subject</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {loadingTickets && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Loading support tickets…</td></tr>}
                  {!loadingTickets && !ticketsError && tickets.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">No support tickets found.</td></tr>}
                  {tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="p-4 font-mono font-medium text-slate-700">{t.id}</td>
                      <td className="p-4 font-semibold text-slate-900">{t.category}</td>
                      <td className="p-4 text-slate-800">{t.subject}</td>
                      <td className="p-4 text-slate-500">{t.date}</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                          t.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>}

            {supportSection === 'DISPUTES' && (
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                {disputesError && <p role="alert" className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{disputesError}</p>}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="border-b bg-slate-50 text-[10px] font-semibold uppercase text-slate-500">
                      <tr><th className="p-4">Dispute</th><th className="p-4">Booking</th><th className="p-4">Type</th><th className="p-4">Date</th><th className="p-4">Status</th><th className="p-4">Action</th></tr>
                    </thead>
                    <tbody className="divide-y">
                      {loadingDisputes && <tr><td colSpan={6} className="p-8 text-center text-slate-500">Loading disputes…</td></tr>}
                      {!loadingDisputes && !disputesError && disputes.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate-500">No disputes found for this vendor.</td></tr>}
                      {disputes.map((dispute) => (
                        <tr key={dispute.id}>
                          <td className="p-4 font-semibold text-slate-900">{dispute.title || 'Untitled dispute'}</td>
                          <td className="p-4 font-mono">{dispute.booking?.bookingNumber || 'Unavailable'}</td>
                          <td className="p-4">{dispute.disputeType || 'Unavailable'}</td>
                          <td className="p-4">{dispute.createdAt ? new Date(dispute.createdAt).toLocaleDateString('en-IN') : 'Unavailable'}</td>
                          <td className="p-4">{dispute.status || 'Unavailable'}</td>
                          <td className="p-4"><button type="button" onClick={() => void openDispute(dispute)} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-semibold text-[#E56A00]"><MessageSquare className="h-3.5 w-3.5" /> View</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          {/* New Ticket Modal */}
          {showNewTicketModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
                <h3 className="text-base font-bold text-slate-900 border-b pb-3">Create Support Ticket</h3>
                <form onSubmit={handleCreateTicket} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Category</label>
                    <select
                      value={newTicket.category}
                      onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}
                      className="w-full border rounded-lg p-2.5 bg-white text-slate-800"
                    >
                      <option value="Booking">Booking</option>
                      <option value="Payment">Payment / Settlement</option>
                      <option value="Vehicle">Vehicle Verification</option>
                      <option value="Damage">Damage / Accident Dispute</option>
                      <option value="Technical">Technical Issue</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Subject *</label>
                    <input
                      type="text"
                      required
                      placeholder="Brief summary of issue"
                      value={newTicket.subject}
                      onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                      className="w-full border rounded-lg p-2.5 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Description</label>
                    <textarea
                      rows={3}
                      placeholder="Provide detailed context or booking reference..."
                      value={newTicket.description}
                      onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                      className="w-full border rounded-lg p-2.5 text-slate-800"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewTicketModal(false);
                        setTicketBookingId(null);
                      }}
                      className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 cd-vendor-brand-gradient text-white rounded-lg font-semibold hover:opacity-95"
                    >
                      Submit Ticket
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {showNewDisputeModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
              <form onSubmit={handleRaiseDispute} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
                <h3 className="border-b pb-3 text-base font-bold text-slate-900">Raise a booking dispute</h3>
                <label className="block text-xs font-semibold text-slate-700">
                  Booking *
                  <select required value={newDispute.bookingId} onChange={(e) => setNewDispute({ ...newDispute, bookingId: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5">
                    <option value="">Select a booking</option>
                    {bookings.map((booking) => <option key={booking.dbId} value={booking.dbId}>{booking.id} — {booking.vehicleName}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Dispute type *
                  <select value={newDispute.disputeType} onChange={(e) => setNewDispute({ ...newDispute, disputeType: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5">
                    {['DAMAGE', 'PAYMENT', 'REFUND', 'BOOKING', 'VEHICLE_CONDITION', 'PICKUP', 'RETURN', 'OWNER_BEHAVIOR', 'CUSTOMER_BEHAVIOR', 'OTHER'].map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Title *
                  <input required maxLength={200} value={newDispute.title} onChange={(e) => setNewDispute({ ...newDispute, title: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Description *
                  <textarea required maxLength={5000} rows={4} value={newDispute.description} onChange={(e) => setNewDispute({ ...newDispute, description: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" />
                </label>
                {disputesError && <p role="alert" className="text-xs text-rose-700">{disputesError}</p>}
                <div className="flex justify-end gap-2">
                  <button type="button" disabled={submittingDispute} onClick={() => setShowNewDisputeModal(false)} className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
                  <button type="submit" disabled={submittingDispute || bookings.length === 0} className="rounded-lg cd-vendor-brand-gradient px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{submittingDispute ? 'Submitting…' : 'Submit dispute'}</button>
                </div>
              </form>
            </div>
          )}

          {selectedDispute && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
              <div className="w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
                <div className="flex items-start justify-between border-b pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{selectedDispute.title || 'Dispute details'}</h3>
                    <p className="mt-1 text-xs text-slate-500">{selectedDispute.booking?.bookingNumber || 'Booking unavailable'} · {selectedDispute.status || 'Status unavailable'}</p>
                  </div>
                  <button type="button" onClick={() => setSelectedDispute(null)} aria-label="Close dispute details"><X className="h-5 w-5" /></button>
                </div>
                {disputeDetailsError && <p role="alert" className="text-xs text-rose-700">{disputeDetailsError}</p>}
                <p className="text-sm text-slate-700">{selectedDispute.description}</p>
                <div className="max-h-60 space-y-2 overflow-y-auto rounded-lg border p-3">
                  {(selectedDispute.messages || []).map((message) => (
                    <div key={message.id} className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] font-semibold text-slate-700">{message.sender?.name || 'Support participant'} · {message.createdAt ? new Date(message.createdAt).toLocaleString('en-IN') : 'Date unavailable'}</p>
                      <p className="mt-1 text-xs text-slate-700">{message.message}</p>
                    </div>
                  ))}
                  {(!selectedDispute.messages || selectedDispute.messages.length === 0) && <p className="text-xs text-slate-500">No messages in this dispute.</p>}
                </div>
                <form onSubmit={handleDisputeMessage} className="flex gap-2">
                  <input value={disputeMessage} onChange={(e) => setDisputeMessage(e.target.value)} maxLength={5000} placeholder="Reply to this dispute…" className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-xs" />
                  <button type="submit" disabled={savingDisputeMessage || !disputeMessage.trim() || ['RESOLVED', 'REJECTED'].includes(selectedDispute.status)} className="rounded-lg cd-vendor-brand-gradient px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{savingDisputeMessage ? 'Sending…' : 'Send'}</button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
