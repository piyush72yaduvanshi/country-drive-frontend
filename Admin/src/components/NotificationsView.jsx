import React, { useState, useEffect } from 'react';
import {
  Bell,
  Send,
  CheckCircle,
  Smartphone,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  Loader2,
  CheckCheck,
} from 'lucide-react';
import { notificationsApi } from '@/services/notificationsApi.js';

export const NotificationsView = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState('ALL');
  const [broadcastAlert, setBroadcastAlert] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const res = await notificationsApi.getNotifications();
      const items = res?.data || [];
      setNotifications(items);

      const unreadRes = await notificationsApi.getUnreadCount();
      setUnreadCount(unreadRes?.data?.unreadCount || 0);
    } catch (err) {
      console.warn('Failed to load notifications from backend:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleSelectNotif = async (n) => {
    setSelectedNotif(n);
    if (!n.readAt) {
      try {
        await notificationsApi.markAsRead(n.id);
        setNotifications((prev) =>
          prev.map((item) => (item.id === n.id ? { ...item, readAt: new Date().toISOString() } : item))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        console.warn('Failed to mark notification as read:', err);
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications((prev) =>
        prev.map((item) => ({ ...item, readAt: new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch (err) {
      console.warn('Failed to mark all as read:', err);
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;

    setIsSubmitting(true);
    try {
      await notificationsApi.sendBroadcast({
        title: title.trim(),
        message: message.trim(),
        audience,
        channel: 'IN_APP',
      });

      setBroadcastAlert('✅ Push Broadcast sent successfully! Dispatched to all users & hosts.');
      setTimeout(() => setBroadcastAlert(null), 5000);

      await loadNotifications();
      setBroadcastModalOpen(false);
      setTitle('');
      setMessage('');
      setAudience('ALL');
    } catch (err) {
      console.error('Failed to send broadcast:', err);
      setBroadcastAlert('❌ Error sending broadcast. Please try again.');
      setTimeout(() => setBroadcastAlert(null), 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-white tracking-tight">
              Notifications & Broadcast Hub
            </h1>
            {unreadCount > 0 && (
              <span className="bg-rose-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="text-xs text-[#8ba398] mt-0.5">
            Real-time automated alerts (KYC submissions, Host listings, Booking status, Payout settlements) from PostgreSQL database.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="px-3 py-2 text-xs rounded-xl border border-[#1c3229] bg-[#0a110e] text-[#8ba398] hover:text-white transition flex items-center gap-1.5"
            >
              <CheckCheck size={14} className="text-[#00D26A]" />
              <span>Mark all read</span>
            </button>
          )}

          <button
            onClick={loadNotifications}
            className="p-2 text-xs rounded-xl border border-[#1c3229] bg-[#0a110e] text-[#8ba398] hover:text-white transition"
            title="Refresh notifications"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin text-[#00D26A]' : ''} />
          </button>

          <button
            onClick={() => setBroadcastModalOpen(true)}
            className="btn-glossy btn-glossy-emerald px-4 py-2 text-xs rounded-xl self-start sm:self-auto"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>New Push Broadcast</span>
          </button>
        </div>
      </div>

      {/* Broadcast Alert Banner */}
      {broadcastAlert && (
        <div className="bg-[#00D26A]/15 border border-[#00D26A]/30 rounded-xl p-3 text-xs text-[#00D26A] font-semibold flex items-center justify-between">
          <span>{broadcastAlert}</span>
          <button onClick={() => setBroadcastAlert(null)} className="text-[#8ba398] hover:text-white">✕</button>
        </div>
      )}

      {/* Notifications History List */}
      <div className="bg-[#121e19] border border-[#1c3229] rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-[#1c3229] pb-3 mb-2">
          <h3 className="font-semibold text-white text-base">Live Database Trigger Stream</h3>
          <span className="text-xs font-mono text-[#8ba398]">{notifications.length} Total Alerts</span>
        </div>

        {isLoading && notifications.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-[#8ba398]">
            <Loader2 size={24} className="animate-spin text-[#00D26A]" />
            <p className="text-xs font-mono">Fetching real notifications...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-12 text-center text-[#8ba398] text-xs">
            No notifications found in the database.
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => {
              const isUnread = !n.readAt;
              const dateStr = n.sentAt || n.createdAt;
              const timeDisplay = dateStr
                ? new Date(dateStr).toLocaleString('en-IN', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })
                : 'Recent';

              return (
                <div
                  key={n.id}
                  onClick={() => handleSelectNotif(n)}
                  className={`p-3 rounded-xl flex items-center justify-between border transition-all cursor-pointer select-none group ${
                    isUnread
                      ? 'bg-[#172721] border-[#00D26A]/40 shadow-sm shadow-[#00D26A]/5'
                      : 'bg-[#0a110e] border-[#1c3229] hover:bg-[#172721]'
                  }`}
                  title="Click notification to inspect trigger payload"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold group-hover:scale-105 transition-transform ${
                        isUnread
                          ? 'bg-[#00D26A]/20 text-[#00D26A]'
                          : 'bg-[#1c3229] text-[#8ba398]'
                      }`}
                    >
                      <Bell size={16} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-white text-xs flex items-center gap-2 group-hover:text-[#00D26A] transition-colors">
                        {n.title}
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-rose-500 inline-block animate-pulse" />
                        )}
                        {n.isBroadcast && (
                          <span className="bg-[#FF7A00]/20 text-[#FFA048] text-[10px] font-bold px-2 py-0.2 rounded border border-[#FF7A00]/40">
                            📢 BROADCAST
                          </span>
                        )}
                        <span className="bg-[#0a110e] text-[#8ba398] text-[10px] px-2 py-0.2 rounded border border-[#1c3229]">
                          {n.channel || 'IN_APP'}
                        </span>
                      </h4>
                      <p className="text-[11px] text-[#8ba398] mt-0.5">{n.message || n.description}</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-[#577064] font-mono whitespace-nowrap ml-3">
                    {timeDisplay}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Notification Inspection Modal */}
      {selectedNotif && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0e1713] border border-[#1c3229] rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-[#1c3229] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#00D26A]/15 text-[#00D26A] flex items-center justify-center">
                  <Bell size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Notification Event Log</h3>
                  <span className="text-[10px] font-mono text-[#8ba398]">
                    {selectedNotif.sentAt ? new Date(selectedNotif.sentAt).toLocaleString('en-IN') : 'Live'}
                  </span>
                </div>
              </div>
              <button onClick={() => setSelectedNotif(null)} className="text-[#8ba398] hover:text-white">✕</button>
            </div>

            <div className="p-4 bg-[#121e19] rounded-xl border border-[#1c3229] space-y-2">
              <h4 className="text-white font-bold text-sm">{selectedNotif.title}</h4>
              <p className="text-xs text-[#8ba398] leading-relaxed">{selectedNotif.message || selectedNotif.description}</p>
              <div className="flex justify-between items-center pt-2 border-t border-[#1c3229] text-[11px]">
                <span className="text-[#577064]">Delivery Channel:</span>
                <span className="text-[#00D26A] font-semibold">{selectedNotif.channel || 'IN_APP'}</span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-[#577064]">Event Status:</span>
                <span className="text-[#8ba398] font-mono">{selectedNotif.status || 'SENT'}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#1c3229]">
              <button
                onClick={() => setSelectedNotif(null)}
                className="btn-glossy btn-glossy-emerald px-5 py-1.5 rounded-xl text-xs font-bold text-black"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Broadcast Modal */}
      {broadcastModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#121e19] border border-[#1c3229] rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-[#1c3229] pb-3">
              <h3 className="font-semibold text-white text-base flex items-center gap-2">
                <Send size={18} className="text-[#00D26A]" />
                Send Push Notification Broadcast
              </h3>
              <button onClick={() => setBroadcastModalOpen(false)} className="text-[#8ba398] hover:text-white">✕</button>
            </div>

            <form onSubmit={handleBroadcast} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#8ba398] mb-1 font-medium">Target Audience</label>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="w-full bg-[#0a110e] border border-[#1c3229] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#00D26A]"
                >
                  <option value="ALL">All Users &amp; Fleet Hosts (Global Broadcast)</option>
                  <option value="CUSTOMER">Customers Only</option>
                  <option value="HOST">Fleet Hosts &amp; Vendors Only</option>
                </select>
              </div>

              <div>
                <label className="block text-[#8ba398] mb-1 font-medium">Notification Title</label>
                <input
                  type="text"
                  placeholder="e.g. Special Weekend Offer 20% Off!"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full bg-[#0a110e] border border-[#1c3229] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#00D26A]"
                />
              </div>
              <div>
                <label className="block text-[#8ba398] mb-1 font-medium">Message Body</label>
                <textarea
                  placeholder="Type broadcast announcement message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={3}
                  className="w-full bg-[#0a110e] border border-[#1c3229] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#00D26A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#1c3229]">
                <button
                  type="button"
                  onClick={() => setBroadcastModalOpen(false)}
                  className="btn-glossy btn-glossy-dark px-4 py-2 text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-glossy btn-glossy-emerald px-4 py-2 text-xs rounded-xl flex items-center gap-1.5"
                >
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  <span>Send Broadcast</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
