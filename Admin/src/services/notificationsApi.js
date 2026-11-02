import { apiClient } from './client.js';

export const notificationsApi = {
  /**
   * List paginated notifications for current user: GET /api/v1/notifications
   */
  async getNotifications(params = {}) {
    return apiClient.get('/notifications', params);
  },

  /**
   * Get unread notification count: GET /api/v1/notifications/unread-count
   */
  async getUnreadCount() {
    return apiClient.get('/notifications/unread-count');
  },

  /**
   * Mark a single notification as read: PATCH /api/v1/notifications/:id/read
   */
  async markAsRead(id) {
    return apiClient.patch(`/notifications/${id}/read`);
  },

  /**
   * Mark all notifications as read: PATCH /api/v1/notifications/read-all
   */
  async markAllAsRead() {
    return apiClient.patch('/notifications/read-all');
  },
};
