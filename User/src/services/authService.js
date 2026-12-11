import { apiClient, setStoredAuth, clearStoredAuth, getStoredUser } from './apiClient';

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
    if (res.data?.token && res.data?.user) {
      setStoredAuth(res.data.token, res.data.user, res.data.csrfToken);
    }
    return res.data;
  },

  /**
   * Login with email or phone and password
   */
  async login({ phone, email, password }) {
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
    
    const identifier = email ? { email: email.trim() } : { phone: normalizedPhone };
    const res = await apiClient.post('/auth/login', { ...identifier, password });
    if (res.data?.token && res.data?.user) {
      setStoredAuth(res.data.token, res.data.user, res.data.csrfToken);
    }
    return res.data;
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
    if (res.data?.token && res.data?.user) {
      setStoredAuth(res.data.token, res.data.user, res.data.csrfToken);
    }
    return res.data;
  },

  /**
   * Get current authenticated user profile
   */
  async getMe() {
    const res = await apiClient.get('/auth/me');
    if (res.data) {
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

  /**
   * Send OTP to phone
   */
  async sendOtp(phone) {
    let normalizedPhone = phone?.trim();
    
    // Auto-add +91 if not present
    if (normalizedPhone && !normalizedPhone.startsWith('+')) {
      if (normalizedPhone.startsWith('0')) {
        normalizedPhone = normalizedPhone.substring(1);
      }
      if (normalizedPhone.startsWith('91') && normalizedPhone.length === 12) {
        normalizedPhone = '+' + normalizedPhone;
      } else if (normalizedPhone.length === 10) {
        normalizedPhone = '+91' + normalizedPhone;
      }
    }
    
    const res = await apiClient.post('/auth/send-otp', { phone: normalizedPhone });
    return res.data;
  },

  /**
   * Verify OTP
   */
  async verifyOtp(phone, otp) {
    let normalizedPhone = phone?.trim();
    
    // Auto-add +91 if not present
    if (normalizedPhone && !normalizedPhone.startsWith('+')) {
      if (normalizedPhone.startsWith('0')) {
        normalizedPhone = normalizedPhone.substring(1);
      }
      if (normalizedPhone.startsWith('91') && normalizedPhone.length === 12) {
        normalizedPhone = '+' + normalizedPhone;
      } else if (normalizedPhone.length === 10) {
        normalizedPhone = '+91' + normalizedPhone;
      }
    }
    
    const res = await apiClient.post('/auth/verify-otp', { phone: normalizedPhone, otp });
    return res.data;
  },

  /**
   * Forgot password request
   */
  async forgotPassword(phone) {
    let normalizedPhone = phone?.trim();
    
    // Auto-add +91 if not present
    if (normalizedPhone && !normalizedPhone.startsWith('+')) {
      if (normalizedPhone.startsWith('0')) {
        normalizedPhone = normalizedPhone.substring(1);
      }
      if (normalizedPhone.startsWith('91') && normalizedPhone.length === 12) {
        normalizedPhone = '+' + normalizedPhone;
      } else if (normalizedPhone.length === 10) {
        normalizedPhone = '+91' + normalizedPhone;
      }
    }
    
    const res = await apiClient.post('/auth/forgot-password', { phone: normalizedPhone });
    return res.data;
  },

  /**
   * Reset password with OTP
   */
  async resetPassword({ phone, otp, newPassword }) {
    let normalizedPhone = phone?.trim();
    
    // Auto-add +91 if not present
    if (normalizedPhone && !normalizedPhone.startsWith('+')) {
      if (normalizedPhone.startsWith('0')) {
        normalizedPhone = normalizedPhone.substring(1);
      }
      if (normalizedPhone.startsWith('91') && normalizedPhone.length === 12) {
        normalizedPhone = '+' + normalizedPhone;
      } else if (normalizedPhone.length === 10) {
        normalizedPhone = '+91' + normalizedPhone;
      }
    }
    
    const res = await apiClient.post('/auth/reset-password', {
      phone: normalizedPhone,
      otp,
      newPassword,
    });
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
    return !!localStorage.getItem('cd_user_token');
  },
};
