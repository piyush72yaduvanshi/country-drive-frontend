import { apiClient, setStoredAuth, clearStoredAuth } from './client.js';

export const authApi = {
  /**
   * Admin Login: POST /api/v1/auth/login
   */
  async login({ phone, password }) {
    let normalizedPhone = phone?.trim();
    if (!normalizedPhone || !password) {
      throw new Error('Admin phone number and password are required.');
    }

    // Auto-add +91 if not present
    if (normalizedPhone && !normalizedPhone.startsWith('+')) {
      // Remove leading 0 if present
      if (normalizedPhone.startsWith('0')) {
        normalizedPhone = normalizedPhone.substring(1);
      }
      // Remove 91 prefix if already there without +
      if (normalizedPhone.startsWith('91') && normalizedPhone.length === 12) {
        normalizedPhone = '+' + normalizedPhone;
      } else if (normalizedPhone.length === 10) {
        // Standard 10-digit number
        normalizedPhone = '+91' + normalizedPhone;
      }
    }

    const res = await apiClient.post('/auth/login', {
      phone: normalizedPhone,
      password,
    });
    if (res?.data?.token) {
      setStoredAuth(res.data.token, res.data.user, res.data.csrfToken);
    }
    return res;
  },

  /**
   * Get Current Authenticated Admin Profile: GET /api/v1/auth/me
   */
  async getMe() {
    return apiClient.get('/auth/me');
  },

  /**
   * Update Profile: PATCH /api/v1/auth/me
   */
  async updateProfile(data) {
    return apiClient.patch('/auth/me', data);
  },

  /**
   * Change Password: POST /api/v1/auth/change-password
   */
  async changePassword({ oldPassword, newPassword }) {
    return apiClient.post('/auth/change-password', { oldPassword, newPassword });
  },

  /**
   * Logout: POST /api/v1/auth/logout
   */
  async logout() {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      clearStoredAuth();
    }
  },

  /**
   * Test Admin Access Verification: GET /api/v1/auth/test/admin
   */
  async verifyAdminAccess() {
    return apiClient.get('/auth/test/admin');
  },
};
