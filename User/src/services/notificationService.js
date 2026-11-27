import { apiClient } from './apiClient';

const READ_STORAGE_KEY = 'cd_read_announcements';

function getReadIds() {
  try {
    const raw = localStorage.getItem(READ_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function markIdAsReadLocally(id) {
  try {
    const current = getReadIds();
    if (!current.includes(id)) {
      current.push(id);
      localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(current));
    }
  } catch (err) {
    console.warn('Failed to save read state locally', err);
  }
}

function markAllIdsAsReadLocally(ids) {
  try {
    const current = new Set(getReadIds());
    ids.forEach((id) => current.add(id));
    localStorage.setItem(READ_STORAGE_KEY, JSON.stringify([...current]));
  } catch (err) {
    console.warn('Failed to save read state locally', err);
  }
}

async function getActiveBroadcasts() {
  try {
    const res = await apiClient.get('/banners', { limit: 20 });
    const rawBanners = Array.isArray(res?.data) ? res.data : (res?.data?.banners || []);
    const readIds = new Set(getReadIds());

    return rawBanners.map((b) => {
      const broadcastId = `broadcast-${b.id}`;
      return {
        id: broadcastId,
        bannerId: b.id,
        title: `📢 ${b.title}`,
        message: b.subtitle || 'Announcement from Country Drive Admin',
        type: 'ADMIN_BROADCAST',
        channel: 'IN_APP',
        createdAt: b.createdAt || new Date().toISOString(),
        isRead: readIds.has(broadcastId),
        isBroadcast: true,
        targetUrl: b.targetUrl || null,
        imageUrl: b.imageUrl || null,
      };
    });
  } catch (err) {
    return [];
  }
}

export const notificationService = {
  /**
   * GET /api/v1/notifications + public broadcasts
   * List combined notifications
   */
  async list(params = { page: 1, limit: 10 }) {
    let userNotifs = [];
    try {
      const res = await apiClient.get('/notifications', params);
      userNotifs = Array.isArray(res?.data) ? res.data : (res?.data?.notifications || []);
    } catch {
      userNotifs = [];
    }

    const broadcasts = await getActiveBroadcasts();
    const normalizedUserNotifs = userNotifs.map((notification) => ({
      ...notification,
      isRead: notification.isRead ?? (notification.readAt != null || notification.status === 'READ'),
    }));
    const combined = [...broadcasts, ...normalizedUserNotifs];

    combined.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return combined;
  },

  /**
   * GET unread count for badge display
   */
  async getUnreadCount(includePersonal = true) {
    let userCount = 0;
    if (includePersonal) {
      try {
        const res = await apiClient.get('/notifications/unread-count');
        userCount = res.data?.unreadCount ?? 0;
      } catch {
        userCount = 0;
      }
    }

    const broadcasts = await getActiveBroadcasts();
    const unreadBroadcasts = broadcasts.filter((b) => !b.isRead).length;

    return userCount + unreadBroadcasts;
  },

  /**
   * Mark a specific notification as read
   */
  async markAsRead(id) {
    if (String(id).startsWith('broadcast-')) {
      markIdAsReadLocally(id);
      return { success: true };
    }
    const res = await apiClient.patch(`/notifications/${id}/read`);
    return res.data;
  },

  /**
   * Mark all notifications as read
   */
  async markAllAsRead() {
    try {
      await apiClient.patch('/notifications/read-all');
    } catch {
      // ignore
    }

    const broadcasts = await getActiveBroadcasts();
    const broadcastIds = broadcasts.map((b) => b.id);
    markAllIdsAsReadLocally(broadcastIds);

    return { success: true };
  },
};
