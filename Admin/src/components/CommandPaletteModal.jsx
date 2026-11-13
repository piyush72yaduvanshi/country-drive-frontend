import React, { useState, useEffect } from 'react';
import { Search, Car, Calendar, User, X, ArrowRight, Loader2 } from 'lucide-react';
import { vehiclesApi } from '@/services/vehiclesApi.js';
import { bookingsApi } from '@/services/bookingsApi.js';
import { adaptVehicle, adaptBooking } from '@/utils/adapters.js';
import { usersApi } from '@/services/usersApi.js';

export const CommandPaletteModal = ({
  isOpen,
  onClose,
  onNavigateTab,
  setActiveTab,
  initialQuery = '',
  onSelectResult,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [liveVehicles, setLiveVehicles] = useState([]);
  const [liveBookings, setLiveBookings] = useState([]);
  const [liveUsers, setLiveUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = onNavigateTab || setActiveTab;

  useEffect(() => {
    if (isOpen) setQuery(initialQuery || '');
  }, [isOpen, initialQuery]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onClose();
      }
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const fetchSearchData = async () => {
      setLoading(true);
      try {
        const [vRes, bRes, uRes] = await Promise.allSettled([
          vehiclesApi.list({ page: 1, limit: 100 }),
          bookingsApi.getBookings({ page: 1, limit: 100 }),
          usersApi.list({ page: 1, limit: 100 }),
        ]);

        if (!cancelled && !query.trim() && vRes.status === 'fulfilled' && vRes.value?.data) {
          const rawV = Array.isArray(vRes.value.data) ? vRes.value.data : vRes.value.data?.vehicles || [];
          setLiveVehicles(rawV.map(adaptVehicle).filter(Boolean));
        }

        if (!cancelled && !query.trim() && bRes.status === 'fulfilled' && bRes.value?.data) {
          const rawB = Array.isArray(bRes.value.data) ? bRes.value.data : bRes.value.data?.bookings || [];
          setLiveBookings(rawB.map(adaptBooking).filter(Boolean));
        }
        if (!cancelled && !query.trim() && uRes.status === 'fulfilled' && uRes.value?.data) {
          const rawU = Array.isArray(uRes.value.data) ? uRes.value.data : uRes.value.data?.users || [];
          setLiveUsers(rawU);
        }
      } catch (err) {
        console.warn('CommandPalette fetch error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchSearchData();
    return () => { cancelled = true; };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !query.trim()) return undefined;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const [vRes, bRes, uRes] = await Promise.allSettled([
          vehiclesApi.list({ page: 1, limit: 100 }),
          bookingsApi.getBookings({ page: 1, limit: 100 }),
          usersApi.list({ page: 1, limit: 100, search: query.trim() }),
        ]);
        if (!cancelled && vRes.status === 'fulfilled') {
          const rows = Array.isArray(vRes.value?.data) ? vRes.value.data : vRes.value?.data?.vehicles || [];
          setLiveVehicles(rows.map(adaptVehicle).filter(Boolean));
        } else if (!cancelled) {
          setLiveVehicles([]);
        }
        if (!cancelled && bRes.status === 'fulfilled') {
          const rows = Array.isArray(bRes.value?.data) ? bRes.value.data : bRes.value?.data?.bookings || [];
          setLiveBookings(rows.map(adaptBooking).filter(Boolean));
        } else if (!cancelled) {
          setLiveBookings([]);
        }
        if (!cancelled && uRes.status === 'fulfilled') {
          const rows = Array.isArray(uRes.value?.data) ? uRes.value.data : uRes.value?.data?.users || [];
          setLiveUsers(rows);
        } else if (!cancelled) {
          setLiveUsers([]);
        }
      } catch (err) {
        console.warn('Admin search request failed:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, query]);

  if (!isOpen) return null;

  const qLower = query.toLowerCase().trim();

  const matchedVehicles = qLower
    ? liveVehicles.filter(
        (v) =>
          v.name?.toLowerCase().includes(qLower) ||
          v.registrationNo?.toLowerCase().includes(qLower) ||
          v.make?.toLowerCase().includes(qLower) ||
          v.model?.toLowerCase().includes(qLower)
      )
    : [];

  const matchedBookings = qLower
    ? liveBookings.filter(
        (b) =>
          b.id?.toLowerCase().includes(qLower) ||
          b.bookingNumber?.toLowerCase().includes(qLower) ||
          b.customerName?.toLowerCase().includes(qLower) ||
          b.vehicleName?.toLowerCase().includes(qLower)
      )
    : [];

  const matchedUsers = qLower
    ? liveUsers.filter((u) => [u.name, u.email, u.phone, u.role, u.ownerProfile?.businessName, u.customerProfile?.businessName]
        .some((value) => String(value || '').toLowerCase().includes(qLower)))
    : [];

  const chooseResult = (tab) => {
    if (onSelectResult) onSelectResult(tab, query.trim());
    else {
      navigate && navigate(tab);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-20 px-4 animate-in fade-in duration-200">
      <div className="bg-[#121e19] border border-[#1c3229] rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Search Header Input */}
        <div className="p-4 border-b border-[#1c3229] flex items-center gap-3 bg-[#172721]">
          <Search size={18} className="text-[#00D26A]" />
          <input
            type="text"
            placeholder="Search live vehicles, bookings, customers, or commands..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full bg-transparent text-sm text-white placeholder-[#8ba398] focus:outline-none"
          />
          {loading && <Loader2 size={16} className="animate-spin text-[#00D26A]" />}
          <button
            onClick={onClose}
            className="p-1 text-[#8ba398] hover:text-white rounded-lg bg-[#0a110e]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Results List */}
        <div className="p-3 max-h-96 overflow-y-auto space-y-4">
          {/* Quick Pages */}
          {!qLower && (
            <div>
              <p className="text-[10px] font-bold uppercase text-[#577064] px-2 mb-1.5">
                Quick Navigation
              </p>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {[
                  { name: 'Dashboard Overview', tab: 'dashboard' },
                  { name: 'Vehicles Inventory', tab: 'vehicles' },
                  { name: 'Bookings Directory', tab: 'bookings' },
                  { name: 'Users & KYC Reviews', tab: 'users' },
                  { name: 'Fleet Hosts & Owners', tab: 'owners' },
                  { name: 'Offers & Coupons', tab: 'offers' },
                  { name: 'Banners & Hero', tab: 'banners' },
                  { name: 'Subscriptions Hub', tab: 'subscriptions' },
                  { name: 'Pricing & Split Rules', tab: 'pricing' },
                  { name: 'Payment Transactions', tab: 'payments' },
                  { name: 'Support Helpdesk', tab: 'support' },
                  { name: 'Notifications Stream', tab: 'notifications' },
                  { name: 'Reports & Analytics', tab: 'reports' },
                  { name: 'Audit Security Logs', tab: 'audit' },
                  { name: 'Platform Settings', tab: 'settings' },
                ].map((item) => (
                  <button
                    key={item.tab}
                    onClick={() => {
                      navigate && navigate(item.tab);
                      onClose();
                    }}
                    className="flex items-center justify-between p-2 rounded-xl text-[#8ba398] hover:text-white hover:bg-[#172721] transition-colors text-left"
                  >
                    <span>{item.name}</span>
                    <ArrowRight size={13} className="text-[#00D26A]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Vehicles Results */}
          {matchedVehicles.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase text-[#577064] px-2 mb-1.5">
                Vehicles ({matchedVehicles.length})
              </p>
              <div className="space-y-1">
                {matchedVehicles.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => chooseResult('vehicles')}
                    className="w-full flex items-center justify-between p-2 rounded-xl text-xs hover:bg-[#172721] transition-colors text-left group"
                  >
                    <div className="flex items-center gap-2.5">
                      <Car size={15} className="text-[#00D26A]" />
                      <div>
                        <p className="font-semibold text-white">{v.name}</p>
                        <p className="text-[10px] text-[#577064]">{v.registrationNo || v.registrationNumber}</p>
                      </div>
                    </div>
                    <span className="text-[#00D26A] font-semibold">₹{v.pricePerDay || v.dailyRate}/day</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bookings Results */}
          {matchedBookings.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase text-[#577064] px-2 mb-1.5">
                Bookings ({matchedBookings.length})
              </p>
              <div className="space-y-1">
                {matchedBookings.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => chooseResult('bookings')}
                    className="w-full flex items-center justify-between p-2 rounded-xl text-xs hover:bg-[#172721] transition-colors text-left group"
                  >
                    <div className="flex items-center gap-2.5">
                      <Calendar size={15} className="text-amber-400" />
                      <div>
                        <p className="font-semibold text-white">
                          {b.bookingNumber || b.id} - {b.customerName}
                        </p>
                        <p className="text-[10px] text-[#577064]">{b.vehicleName}</p>
                      </div>
                    </div>
                    <span className="text-white font-semibold">₹{b.totalAmount || b.amount || 0}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedUsers.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase text-[#577064] px-2 mb-1.5">Customers &amp; Hosts ({matchedUsers.length})</p>
              <div className="space-y-1">
                {matchedUsers.map((u) => (
                  <button key={u.id} onClick={() => chooseResult(u.role === 'HOST' ? 'owners' : 'users')} className="w-full flex items-center justify-between p-2 rounded-xl text-xs hover:bg-[#172721] text-left">
                    <div className="flex items-center gap-2.5"><User size={15} className="text-sky-400" /><div><p className="font-semibold text-white">{u.name || 'User'}</p><p className="text-[10px] text-[#577064]">{u.phone || u.email || u.role}</p></div></div>
                    <span className="text-[#8ba398]">{u.role || 'USER'}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {qLower && matchedVehicles.length === 0 && matchedBookings.length === 0 && matchedUsers.length === 0 && !loading && (
            <div className="py-8 text-center text-xs text-[#8ba398]">
              No results found matching &quot;{query}&quot;. Try searching for vehicle make, model, registration no, or booking ID.
            </div>
          )}
        </div>

        <div className="p-2.5 border-t border-[#1c3229] bg-[#0a110e] text-[11px] text-[#577064] flex items-center justify-between px-4">
          <span>Press <kbd className="bg-[#1c3229] px-1 rounded text-white">ESC</kbd> to close</span>
          <span>Country Drive Command Palette</span>
        </div>
      </div>
    </div>
  );
};
