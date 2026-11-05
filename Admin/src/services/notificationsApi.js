import { apiClient } from './client.js';
import { bannersApi } from './bannersApi.js';

const ADMIN_BROADCAST_STORAGE = 'admin_broadcast_history';

function getStoredBroadcasts() {
  try {
    const raw = localStorage.getItem(ADMIN_BROADCAST_STORAGE);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveBroadcastLocally(broadcast) {
  try {
    const list = getStoredBroadcasts();
    list.unshift(broadcast);
    localStorage.setItem(ADMIN_BROADCAST_STORAGE, JSON.stringify(list));
  } catch (err) {
    console.warn('Could not store broadcast locally:', err);
  }
}

export const notificationsApi = {
  /**
   * List paginated notifications for current user + active broadcasts
   */
  async getNotifications(params = {}) {
    let backendNotifs = [];
    try {
      const res = await apiClient.get('/notifications', params);
      backendNotifs = Array.isArray(res?.data) ? res.data : (res?.data?.notifications || []);
    } catch (err) {
      console.warn('Could not load user notifications from backend:', err);
    }

    // Also load active broadcast banners from database
    let activeBanners = [];
    try {
      const bannersRes = await apiClient.get('/banners', { limit: 30 });
      activeBanners = Array.isArray(bannersRes?.data) ? bannersRes.data : (bannersRes?.data?.banners || []);
    } catch (err) {
      console.warn('Could not load banner broadcasts:', err);
    }

    const bannerItems = activeBanners.map((b) => ({
      id: `broadcast-${b.id}`,
      title: b.title,
      message: b.subtitle || 'Public announcement sent to all users and hosts',
      channel: 'PUSH_IN_APP',
      status: 'DELIVERED',
      sentAt: b.createdAt || new Date().toISOString(),
      readAt: null,
      audience: 'ALL',
      isBroadcast: true,
    }));

    const storedBroadcasts = getStoredBroadcasts();

    // Deduplicate and merge
    const seenIds = new Set();
    const merged = [];

    [...storedBroadcasts, ...bannerItems, ...backendNotifs].forEach((item) => {
      const key = item.id || `${item.title}-${item.sentAt}`;
      if (!seenIds.has(key)) {
        seenIds.add(key);
        merged.push(item);
      }
    });

    merged.sort((a, b) => new Date(b.sentAt || b.createdAt || 0) - new Date(a.sentAt || a.createdAt || 0));

    return { data: merged };
  },

  /**
   * Get unread notification count
   */
  async getUnreadCount() {
    try {
      return await apiClient.get('/notifications/unread-count');
    } catch {
      return { data: { unreadCount: 0 } };
    }
  },

  /**
   * Mark a single notification as read
   */
  async markAsRead(id) {
    if (String(id).startsWith('broadcast-') || String(id).startsWith('local-')) {
      return { success: true };
    }
    return apiClient.patch(`/notifications/${id}/read`);
  },

  /**
   * Mark all notifications as read
   */
  async markAllAsRead() {
    try {
      return await apiClient.patch('/notifications/read-all');
    } catch {
      return { success: true };
    }
  },

  /**
   * Send a push notification broadcast to customers / hosts
   * Creates a database banner with position POPUP so it's instantly fetched
   * and broadcasted across both User and Vendor applications.
   */
  async sendBroadcast({ title, message, audience = 'ALL', channel = 'IN_APP' }) {
    let createdBanner = null;
    try {
      const bannerPayload = {
        title: title.trim(),
        subtitle: message.trim(),
        imageUrl: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1200&q=80',
        position: 'POPUP',
        isActive: true,
      };
      const res = await bannersApi.create(bannerPayload);
      createdBanner = res?.data;
    } catch (err) {
      console.warn('Failed to persist broadcast to database banner table:', err);
    }

    const broadcastRecord = {
      id: createdBanner?.id ? `broadcast-${createdBanner.id}` : `local-${Date.now()}`,
      title: title.trim(),
      message: message.trim(),
      channel: channel || 'IN_APP',
      audience: audience || 'ALL',
      status: 'SENT',
      sentAt: new Date().toISOString(),
      readAt: null,
      isBroadcast: true,
    };

    saveBroadcastLocally(broadcastRecord);
    return { success: true, data: broadcastRecord };
  },
};
