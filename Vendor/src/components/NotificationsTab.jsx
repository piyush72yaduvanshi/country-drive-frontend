// Frontend/Vendor/components/NotificationsTab.js
import React, { useState } from 'react';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  Car,
  Calendar,
  AlertTriangle,
  Wallet,
  ShieldCheck,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { vendorApi } from '../lib/api';

export default function NotificationsTab({
  notifications = [],
  onRefresh,
  onNotificationRead,
}) {
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState('');

  const handleMarkAllRead = async () => {
    try {
      setActionError('');
      setMarkingAll(true);
      await vendorApi.markAllNotificationsAsRead();
      if (onRefresh) await onRefresh();
    } catch (err) {
      setActionError(err?.message || 'Could not mark notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleMarkOne = async (id) => {
    try {
      setActionError('');
      await vendorApi.markNotificationAsRead(id);
      if (onNotificationRead) onNotificationRead(id);
    } catch (err) {
      setActionError(err?.message || 'Could not mark this notification as read.');
    }
  };

  const getNotificationIcon = (type) => {
    const t = String(type || '').toUpperCase();
    if (t.includes('VEHICLE') || t.includes('FLEET')) return <Car className="h-4 w-4 text-[#FF7A00]" />;
    if (t.includes('BOOKING') || t.includes('TRIP')) return <Calendar className="h-4 w-4 text-blue-600" />;
    if (t.includes('PAYMENT') || t.includes('SETTLEMENT') || t.includes('EARNING')) return <Wallet className="h-4 w-4 text-emerald-600" />;
    if (t.includes('KYC') || t.includes('VERIFICATION')) return <ShieldCheck className="h-4 w-4 text-[#FF7900]" />;
    return <Bell className="h-4 w-4 text-slate-600" />;
  };

  const unreadCount = notifications.filter((n) => n.unread ?? !n.isRead).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Notifications</h2>
          <p className="mt-1 text-xs text-slate-500">
            Platform notifications refresh when you sync, revisit the page, or return to this browser tab.
          </p>
        </div>

        {actionError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{actionError}</p>}

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markingAll}
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5 text-[#FF7A00]" />
              Mark All as Read
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 shadow-sm"
            title="Refresh Notifications"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/50 px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#FF7A00]" />
            <span className="text-xs font-bold text-slate-900">Activity Feed</span>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {unreadCount} unread of {notifications.length} total
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {notifications.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Bell className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">No notifications yet</p>
              <p className="text-xs text-slate-500 mt-1">
                You will be notified whenever a customer books a vehicle or a settlement is issued.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              const isUnread = item.unread ?? !item.isRead;
              return (
                <div
                  key={item.id}
                  onClick={() => isUnread && handleMarkOne(item.id)}
                  className={`p-4 flex items-start gap-3.5 transition cursor-pointer ${
                    isUnread ? 'bg-orange-50/40 hover:bg-orange-50/60' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <div className="h-9 w-9 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center shrink-0 mt-0.5">
                    {getNotificationIcon(item.type || item.title)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`text-xs ${isUnread ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                        {item.title}
                      </p>
                      {isUnread && (
                        <span className="h-1.5 w-1.5 rounded-full cd-vendor-brand-gradient" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {item.message || item.desc || item.content}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1 font-medium">
                      <Clock className="h-3 w-3" />
                      {item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN') : item.time || 'Just now'}
                    </p>
                  </div>

                  {isUnread && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMarkOne(item.id);
                      }}
                      className="text-[11px] font-semibold text-[#FF7A00] hover:text-[#C2410C] shrink-0"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
