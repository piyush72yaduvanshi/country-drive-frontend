import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';
import { getStoredToken, getStoredUser, normalizeUserData, clearStoredAuth } from '../services/apiClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const storedUser = getStoredUser();
    return storedUser?.role === 'CUSTOMER' ? storedUser : null;
  });
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');

  // Sync with backend /auth/me on mount if token exists
  const refreshUser = useCallback(async () => {
    if (!getStoredToken()) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const liveUser = await authService.getMe();
      const normalized = normalizeUserData(liveUser);
      setUser(normalized);
      return normalized;
    } catch (err) {
      console.warn('Failed to refresh user profile from backend:', err.message);
      // If 401 Unauthorized, clear stale session locally without redundant logout API call
      if (err.status === 401 || err.code === 'CUSTOMER_ROLE_REQUIRED') {
        clearStoredAuth();
        setUser(null);
        setToken(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    try {
      const data = await authService.login(credentials);
      const normalized = normalizeUserData(data.user);
      setUser(normalized);
      setToken(data.token);
      return data;
    } catch (error) {
      if (error.code === 'CUSTOMER_ROLE_REQUIRED') {
        clearStoredAuth();
        setUser(null);
        setToken(null);
      }
      throw error;
    }
  };

  const register = async (userData) => {
    const data = await authService.register(userData);
    const normalized = normalizeUserData(data.user);
    setUser(normalized);
    setToken(data.token);
    return data;
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setToken(null);
    setAuthModalOpen(false);
    setAuthModalMode('login');
  };

  const updateProfile = async (profileData) => {
    const updated = await authService.updateProfile(profileData);
    const normalized = normalizeUserData(updated);
    setUser(normalized);
    return normalized;
  };

  const isPhoneVerified = Boolean(user?.isPhoneVerified);
  const isEmailVerified = Boolean(user?.emailVerifiedAt);
  const isAuthenticated = Boolean(token && user?.role === 'CUSTOMER' && isEmailVerified);
  const isPendingVerification = Boolean(token && user?.role === 'CUSTOMER' && !isEmailVerified);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isPhoneVerified,
        isEmailVerified,
        isPendingVerification,
        loading,
        login,
        register,
        logout,
        refreshUser,
        updateProfile,
        authModalOpen,
        authModalMode,
        openAuthModal: (mode = 'login') => {
          const validMode = typeof mode === 'string' && ['login', 'register', 'verify-otp', 'forgot'].includes(mode)
            ? mode
            : 'login';
          setAuthModalMode(validMode);
          setAuthModalOpen(true);
        },
        closeAuthModal: () => {
          setAuthModalOpen(false);
          setAuthModalMode('login');
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
