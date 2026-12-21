import { apiClient, setStoredAuth, clearStoredAuth, getStoredUser, ApiError } from './apiClient';

const customerAccountError = () => new ApiError(
  'This account cannot sign in to the Customer panel. Hosts should use the Vendor panel.',
  403,
  'CUSTOMER_ROLE_REQUIRED'
);

async function acceptCustomerSession(data) {
  if (data?.user?.role !== 'CUSTOMER') {
    if (data?.token) {
      try {
        await apiClient.post('/auth/logout', undefined, {
          headers: {
            Authorization: `Bearer ${data.token}`,
            ...(data.csrfToken ? { 'X-CSRF-Token': data.csrfToken } : {}),
          },
        });
      } catch {
        // The rejected session must never be retained locally.
      }
    }
    clearStoredAuth();
    throw customerAccountError();
  }

  if (data.token) setStoredAuth(data.token, data.user, data.csrfToken);
  return data;
}

function requireCustomer(user) {
  if (user?.role !== 'CUSTOMER') {
    clearStoredAuth();
    throw customerAccountError();
  }
  return user;
}

export const authService = {
  /**
   * Register a new customer
   */
  async register({ phone, password, name, email, role = 'CUSTOMER' }) {
    let normalizedPhone = phone?.trim();
    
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
    
    const res = await apiClient.post('/auth/register', {
      phone: normalizedPhone,
      password,
      name: name || undefined,
      email: email || undefined,
      role,
    });
    return acceptCustomerSession(res.data);
  },

  /**
   * Login with email or phone and password
   */
  async login({ email, password }) {
    const res = await apiClient.post('/auth/login/customer', {
      email: email.trim().toLowerCase(),
      password,
    });
    return acceptCustomerSession(res.data);
  },

  /**
   * Google OAuth authentication
   */
  async googleAuth({ idToken, email, googleId, name, avatarUrl, role = 'CUSTOMER' }) {
    const res = await apiClient.post('/auth/google', {
      idToken,
      email,
      googleId,
      name,
      avatarUrl,
      role,
    });
    return acceptCustomerSession(res.data);
  },

  /**
   * Get current authenticated user profile
   */
  async getMe() {
    const res = await apiClient.get('/auth/me');
    if (res.data) {
      requireCustomer(res.data);
      // Update local storage user profile with latest data
      const token = localStorage.getItem('cd_user_token');
      setStoredAuth(token, res.data);
    }
    return res.data;
  },

  /**
   * Progressive profile update
   */
  async updateProfile(profileData) {
    const res = await apiClient.patch('/auth/me', profileData);
    if (res.data) {
      requireCustomer(res.data);
      const token = localStorage.getItem('cd_user_token');
      setStoredAuth(token, res.data);
    }
    return res.data;
  },

  /**
   * Change user password
   */
  async changePassword({ currentPassword, newPassword }) {
    const res = await apiClient.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return res.data;
  },

  async sendEmailVerification(email) {
    const res = await apiClient.post('/auth/send-email-verification', { email });
    return res.data;
  },

  async verifyEmail(email, otp) {
    const res = await apiClient.post('/auth/verify-email', { email, otp });
    return res.data;
  },

  async forgotPassword(email) {
    const res = await apiClient.post('/auth/forgot-password', { email });
    return res.data;
  },

  async resetPassword({ email, otp, newPassword }) {
    const res = await apiClient.post('/auth/reset-password', { email, otp, newPassword });
    return res.data;
  },

  /**
   * Logout user
   */
  async logout() {
    try {
      await apiClient.post('/auth/logout');
    } catch (err) {
      console.warn('Logout API notification failed (session locally cleared anyway):', err);
    } finally {
      clearStoredAuth();
    }
  },

  getCurrentUser() {
    return getStoredUser();
  },

  isAuthenticated() {
    return Boolean(localStorage.getItem('cd_user_token') && getStoredUser()?.role === 'CUSTOMER');
  },
};
