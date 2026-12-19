import { apiClient, setStoredAuth, clearStoredAuth } from './client.js';

export const authApi = {
  /**
   * Admin Login: POST /api/v1/auth/login
   */
  async login({ email, password }) {
    const normalizedEmail = email?.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      throw new Error('Admin email and password are required.');
    }

    const res = await apiClient.post('/auth/login', {
      email: normalizedEmail,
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
