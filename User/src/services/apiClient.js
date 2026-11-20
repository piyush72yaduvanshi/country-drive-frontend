/**
 * Centralized HTTP Client for CountryDrive User Frontend
 * Handles authentication header injection, query string serialization, 
 * standardized error parsing, and API communication with the Fastify backend.
 */

const TOKEN_KEY = 'cd_user_token';
const USER_KEY = 'cd_user_profile';
const CSRF_KEY = 'cd_user_csrf_token';

export const getStoredToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
};

export const getStoredCsrfToken = () => {
  try {
    return localStorage.getItem(CSRF_KEY) || null;
  } catch {
    return null;
  }
};

export const normalizeUserData = (rawUser) => {
  if (!rawUser || typeof rawUser !== 'object') return rawUser;
  const isKycVerified = Boolean(
    rawUser.isKycVerified ||
    rawUser.customerProfile?.isKycVerified ||
    rawUser.kycStatus === 'VERIFIED'
  );
  return {
    ...rawUser,
    isKycVerified,
    kycStatus: isKycVerified ? 'VERIFIED' : (rawUser.kycStatus || 'PENDING'),
    licenseNumber: rawUser.customerProfile?.licenseNumber || rawUser.licenseNumber || '',
    emergencyPhone: rawUser.customerProfile?.emergencyPhone || rawUser.emergencyPhone || '',
  };
};

export const setStoredAuth = (token, user, csrfToken) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (csrfToken) localStorage.setItem(CSRF_KEY, csrfToken);
    if (user) {
      const normalized = normalizeUserData(user);
      localStorage.setItem(USER_KEY, JSON.stringify(normalized));
    }
  } catch (err) {
    console.error('Error saving user auth to localStorage', err);
  }
};

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? normalizeUserData(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

export const clearStoredAuth = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(CSRF_KEY);
  } catch (err) {
    console.error('Error clearing user auth from localStorage', err);
  }
};

// Base URL resolution - Uses proxy in development
export const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 
  (typeof window !== 'undefined' ? '/api/v1' : 'http://localhost:4000/api/v1')
).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Builds a query string safely from an object
 */
function buildQueryString(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      query.append(key, String(value));
    }
  }
  const str = query.toString();
  return str ? `?${str}` : '';
}

/**
 * Core HTTP Request Function
 */
export async function apiRequest(endpoint, {
  method = 'GET',
  params,
  body,
  headers = {},
  signal,
  isFormData = false,
} = {}) {
  const token = getStoredToken();
  const csrfToken = getStoredCsrfToken();
  const url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}${buildQueryString(params)}`;

  const isStateChanging = !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());

  const requestHeaders = {
    'Accept': 'application/json',
    ...(isFormData ? {} : (body ? { 'Content-Type': 'application/json' } : {})),
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(isStateChanging && csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
    ...headers,
  };

  try {
    const response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: isFormData ? body : (body ? JSON.stringify(body) : undefined),
      signal,
    });

    let json;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      json = await response.json();
    } else {
      const text = await response.text();
      try {
        json = JSON.parse(text);
      } catch {
        json = { message: text };
      }
    }

    if (!response.ok) {
      let errorMessage = json?.message || json?.error?.message || `HTTP error ${response.status}: ${response.statusText}`;
      const errorCode = json?.error?.code || `HTTP_${response.status}`;
      const errorDetails = json?.error?.details || json?.details || json;

      // Extract Zod / field-level validation messages if available
      if (Array.isArray(errorDetails) && errorDetails.length > 0) {
        const issues = errorDetails
          .map((iss) => {
            const field = Array.isArray(iss.path) ? iss.path.join('.') : iss.field || '';
            const msg = iss.message || (typeof iss === 'string' ? iss : '');
            return field && msg ? `${field}: ${msg}` : msg || field;
          })
          .filter(Boolean);
        if (issues.length > 0) {
          errorMessage = `${errorMessage}: ${issues.join(', ')}`;
        }
      }

      if (response.status === 401) {
        // Optional session expiration handling
        console.warn('Unauthorized access detected (401). Invalid or expired token.');
      }

      throw new ApiError(errorMessage, response.status, errorCode, errorDetails);
    }

    if (json?.data?.csrfToken) {
      try { localStorage.setItem(CSRF_KEY, json.data.csrfToken); } catch {}
    } else if (json?.csrfToken) {
      try { localStorage.setItem(CSRF_KEY, json.csrfToken); } catch {}
    }

    return json;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      err?.message || 'Network request failed. Please check if the backend server is running.',
      0,
      'NETWORK_FAILURE',
      err
    );
  }
}

export const apiClient = {
  get: (endpoint, params, options) => apiRequest(endpoint, { method: 'GET', params, ...options }),
  post: (endpoint, body, options) => apiRequest(endpoint, { method: 'POST', body, ...options }),
  put: (endpoint, body, options) => apiRequest(endpoint, { method: 'PUT', body, ...options }),
  patch: (endpoint, body, options) => apiRequest(endpoint, { method: 'PATCH', body, ...options }),
  delete: (endpoint, options) => apiRequest(endpoint, { method: 'DELETE', ...options }),
  upload: (endpoint, formData, options) => apiRequest(endpoint, { method: 'POST', body: formData, isFormData: true, ...options }),
};
