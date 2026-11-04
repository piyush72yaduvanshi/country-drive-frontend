import { apiClient, getStoredToken } from './client.js';

// Base URL resolution: matches client.js
const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== 'undefined' && window.location.origin ? '/api/v1' : 'http://localhost:4000/api/v1')
).replace(/\/+$/, '');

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

export const reportsApi = {
  /**
   * Bookings report: GET /api/v1/admin/reports/bookings
   */
  async getBookingsReport(params = {}) {
    return apiClient.get('/admin/reports/bookings', params);
  },

  /**
   * Revenue report: GET /api/v1/admin/reports/revenue
   */
  async getRevenueReport(params = {}) {
    return apiClient.get('/admin/reports/revenue', params);
  },

  /**
   * Vehicles report: GET /api/v1/admin/reports/vehicles
   */
  async getVehiclesReport(params = {}) {
    return apiClient.get('/admin/reports/vehicles', params);
  },

  /**
   * Users report: GET /api/v1/admin/reports/users
   */
  async getUsersReport(params = {}) {
    return apiClient.get('/admin/reports/users', params);
  },

  /**
   * KYC report: GET /api/v1/admin/reports/kyc
   */
  async getKycReport(params = {}) {
    return apiClient.get('/admin/reports/kyc', params);
  },

  /**
   * Payouts report: GET /api/v1/admin/reports/payouts
   */
  async getPayoutsReport(params = {}) {
    return apiClient.get('/admin/reports/payouts', params);
  },

  /**
   * Export report: GET /api/v1/admin/reports/export
   * Handles both CSV (text) and Excel (binary) formats
   */
  async exportReport(params = {}) {
    const { format = 'csv', type, ...rest } = params;
    
    // Map 'type' to 'reportType' for backend compatibility
    const reportType = type;
    
    if (!reportType) {
      throw new Error('Report type is required');
    }
    
    // For Excel format, handle binary response directly
    if (format === 'xlsx') {
      const token = getStoredToken();
      const url = `${BASE_URL}/admin/reports/export${buildQueryString({ format, reportType, ...rest })}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = `Export failed with status ${response.status}`;
        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.message || errorJson.error?.message || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      // Return binary data as ArrayBuffer for Excel files
      return await response.arrayBuffer();
    }
    
    // For CSV format, use standard JSON/text parsing
    return apiClient.get('/admin/reports/export', { format, reportType, ...rest });
  },

  // Backwards compatibility alias
  async getReports(params = {}) {
    return this.getRevenueReport(params);
  },
};
