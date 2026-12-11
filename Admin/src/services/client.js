/**
 * HTTP Client & Base Service for CountryDrive Admin Frontend
 * Handles authentication header injection, query string serialization, 
 * standardized error parsing, and API communication with Fastify backend.
 */

const TOKEN_KEY = 'cd_admin_token';
const USER_KEY = 'cd_admin_user';
const CSRF_KEY = 'cd_admin_csrf_token';

export const getStoredToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
};

export const setStoredAuth = (token, user, csrfToken) => {
  try {
    if (token) {
      if (csrfToken) localStorage.setItem(CSRF_KEY, csrfToken);
      else localStorage.removeItem(CSRF_KEY);
      localStorage.setItem(TOKEN_KEY, token);
    }
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (err) {
    console.error('Error saving auth tokens to localStorage', err);
  }
};

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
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
    console.error('Error clearing auth from localStorage', err);
  }
};

// Base URL resolution: prefers Vite proxy '/api/v1', or environment variable, or direct localhost:4000
const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== 'undefined' && window.location.origin ? '/api/v1' : 'http://localhost:4000/api/v1')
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
} = {}) {
  const token = getStoredToken();
  const isWrite = !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
  let csrfToken = null;
  if (token && isWrite) {
    try {
      csrfToken = localStorage.getItem(CSRF_KEY);
    } catch {
      // Storage can be unavailable in restricted browser contexts.
    }
  }
  const url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}${buildQueryString(params)}`;

  const requestHeaders = {
    'Accept': 'application/json',
    ...(body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
    ...headers,
  };

  try {
    const response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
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

      if (['CSRF_TOKEN_MISSING', 'CSRF_TOKEN_NOT_FOUND', 'CSRF_TOKEN_INVALID'].includes(errorCode)) {
        throw new ApiError('Sign out and sign in again to refresh your Admin security token, then retry.', response.status, errorCode, errorDetails);
      }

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
};
