// Frontend/Vendor/lib/api.ts
// Comprehensive Vendor API client connected to real Fastify backend endpoints

const API_BASE = '/api/v1';
export const VENDOR_SESSION_EXPIRED = 'vendor-session-expired';
let globalRetryAt = 0;

function rateLimitError(retryAfterMs: number) {
  return Object.assign(
    new Error(`Too many requests. Please try again in ${Math.ceil(retryAfterMs / 1000)} seconds.`),
    { status: 429, retryAfterMs },
  );
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`;
  return phone.trim();
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('vendor_token');
}

const CSRF_KEY = 'vendor_csrf_token';

export function getStoredCsrfToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(CSRF_KEY);
}

export function setStoredCsrfToken(csrfToken: string | null): void {
  if (typeof window !== 'undefined') {
    if (csrfToken) {
      localStorage.setItem(CSRF_KEY, csrfToken);
    } else {
      localStorage.removeItem(CSRF_KEY);
    }
  }
}

export function setStoredToken(token: string | null, csrfToken: string | null = null): void {
  if (typeof window !== 'undefined') {
    if (token) {
      setStoredCsrfToken(csrfToken);
      localStorage.setItem('vendor_token', token);
    } else {
      localStorage.removeItem('vendor_token');
      localStorage.removeItem(CSRF_KEY);
    }
  }
}

// Request helper with automatic bearer token & CSRF token attachment & error formatting
async function request(endpoint: string, options: RequestInit = {}): Promise<any> {
  if (globalRetryAt > Date.now()) throw rateLimitError(globalRetryAt - Date.now());
  const token = getStoredToken();
  const csrfToken = getStoredCsrfToken();
  const method = (options.method || 'GET').toUpperCase();
  const isStateChanging = !['GET', 'HEAD', 'OPTIONS'].includes(method);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (isStateChanging && csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const code = data?.error?.code;
    const invalidCsrf = ['CSRF_TOKEN_MISSING', 'CSRF_TOKEN_NOT_FOUND', 'CSRF_TOKEN_INVALID'].includes(code);
    const expiredSession = response.status === 401 &&
      (endpoint === '/auth/me' || !endpoint.startsWith('/auth/'));
    if ((expiredSession || invalidCsrf) && token && token === getStoredToken()) {
      setStoredToken(null);
      window.dispatchEvent(new Event(VENDOR_SESSION_EXPIRED));
    }
    const errorMsg = data?.message || `Request to ${endpoint} failed with status ${response.status}`;
    const err: any = new Error(errorMsg);
    err.status = response.status;
    err.data = data;
    if (response.status === 429) {
      const retryAfter = Number(response.headers.get('Retry-After'));
      const retryAfterMs = Number(data?.retryAfter);
      err.retryAfterMs = retryAfter > 0 ? retryAfter * 1000 : retryAfterMs > 0 ? retryAfterMs : 60_000;
      if (data?.message === 'Rate limit exceeded. Please try again later.') {
        globalRetryAt = Date.now() + err.retryAfterMs;
        throw rateLimitError(err.retryAfterMs);
      }
    }
    throw err;
  }

  return data?.data ?? data;
}

export const vendorApi = {
  async getRecurringBookings(page = 1) {
    return request(`/owner/recurring-bookings?page=${page}`);
  },

  // ==========================================
  // REAL AUTHENTICATION & PROFILE
  // ==========================================

  /**
   * Real Vendor Login: POST /api/v1/auth/login
   */
  async login(phone: string, password: string) {
    if (!phone || !password) {
      throw new Error('Phone number and password are required.');
    }

    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone: normalizePhone(phone), password }),
    });

    if (data?.token) {
      setStoredToken(data.token, data.csrfToken ?? null);
    }

    return data;
  },

  /**
   * Real Vendor Registration: POST /api/v1/auth/register as HOST
   */
  async register(payload: {
    phone: string;
    password: string;
    name?: string;
    email?: string;
    businessName?: string;
  }) {
    if (!payload.phone || !payload.password) {
      throw new Error('Phone number and password are required.');
    }

    const regData = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        phone: normalizePhone(payload.phone),
        password: payload.password,
        name: payload.name?.trim() || undefined,
        email: payload.email?.trim() || undefined,
        role: 'HOST',
      }),
    });

    if (regData?.token) {
      setStoredToken(regData.token, regData.csrfToken ?? null);

      // If business / fleet name provided, update host profile
      if (payload.businessName?.trim()) {
        try {
          await this.updateProfile({
            ownerProfile: {
              businessName: payload.businessName.trim(),
            },
          });
        } catch (error: any) {
          throw new Error(`Account was created, but business profile details could not be saved: ${error.message}`);
        }
      }
    }

    return regData;
  },

  async sendOtp(phone: string) {
    return request('/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({ phone: normalizePhone(phone) }),
    });
  },

  async verifyOtp(phone: string, otp: string) {
    return request('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone: normalizePhone(phone), otp }),
    });
  },

  async forgotPassword(phone: string) {
    return request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ phone: normalizePhone(phone) }),
    });
  },

  async resetPassword(phone: string, otp: string, newPassword: string) {
    return request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        phone: normalizePhone(phone),
        otp,
        newPassword,
      }),
    });
  },

  /**
   * Check if current session token is valid via GET /auth/me
   */
  async checkSession() {
    const token = getStoredToken();
    if (!token) return null;

    try {
      const user = await this.getProfile();
      if (user && user.id) {
        return { user, token };
      }
      throw new Error('The server returned an invalid vendor profile response.');
    } catch (err: any) {
      if (err.status === 401 || err.status === 403) {
        setStoredToken(null);
        return null;
      }
      throw err;
    }
  },

  /**
   * Get current user profile using existing /auth/me endpoint
   */
  async getProfile() {
    return request('/auth/me');
  },

  /**
   * Update current user profile using existing /auth/me endpoint
   */
  async updateProfile(profileData: any) {
    return request('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(profileData),
    });
  },

  /**
   * Logout from backend session and clear stored token
   */
  async logout() {
    try {
      await request('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    } finally {
      setStoredToken(null);
    }
  },

  // ==========================================
  // VEHICLE FLEET MANAGEMENT
  // ==========================================

  /**
   * Fetch vehicles owned by authenticated host using existing /vehicles/my-listings
   */
  async getVehicles() {
    const res = await request('/vehicles/my-listings');
    const normalizeVehicle = (v: any) => {
      if (!v) return v;
      return {
        ...v,
        media: (v.media || []).map((m: any) => ({
          ...m,
          fileUrl: m.fileUrl ? m.fileUrl.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000') : m.fileUrl,
        })),
        documents: (v.documents || []).map((d: any) => ({
          ...d,
          fileUrl: d.fileUrl ? d.fileUrl.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000') : d.fileUrl,
        })),
      };
    };

    if (Array.isArray(res)) return res.map(normalizeVehicle);
    if (res?.data && Array.isArray(res.data)) {
      res.data = res.data.map(normalizeVehicle);
    }
    return res;
  },

  /**
   * Get vehicle detail by ID
   */
  async getVehicle(vehicleId: string) {
    const res = await request(`/vehicles/${vehicleId}`);
    const v = res?.data ?? res;
    if (v && v.media && Array.isArray(v.media)) {
      v.media = v.media.map((m: any) => ({
        ...m,
        fileUrl: m.fileUrl ? m.fileUrl.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000') : m.fileUrl,
      }));
    }
    if (v && v.documents && Array.isArray(v.documents)) {
      v.documents = v.documents.map((d: any) => ({
        ...d,
        fileUrl: d.fileUrl ? d.fileUrl.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000') : d.fileUrl,
      }));
    }
    return res;
  },

  /**
   * Add new vehicle using existing /vehicles endpoint
   */
  async createVehicle(payload: any) {
    return request('/vehicles', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Update vehicle using existing /vehicles/:id endpoint
   */
  async updateVehicle(vehicleId: string, payload: any) {
    return request(`/vehicles/${vehicleId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async updateVehicleStatus(vehicleId: string, status: 'AVAILABLE' | 'MAINTENANCE' | 'INACTIVE') {
    try {
      return await request(`/vehicles/${vehicleId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
    } catch (err: any) {
      if (err.status === 404 || err.status === 400) {
        return await request(`/vehicles/${vehicleId}`, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        });
      }
      throw err;
    }
  },

  /** Delete or de-list vehicle when supported by the backend. */
  async deleteVehicle(vehicleId: string) {
    return request(`/vehicles/${vehicleId}`, { method: 'DELETE' });
  },

  // ==========================================
  // VEHICLE PHOTOS & DOCUMENTS
  // ==========================================

  /**
   * Request pre-signed S3 / MinIO upload URL
   */
  async getPresignedUrl({ category = 'VEHICLE_PHOTO', contentType, fileName, vehicleId }: any) {
    return request('/uploads/presigned-url', {
      method: 'POST',
      body: JSON.stringify({ category, contentType, fileName, vehicleId }),
    });
  },

  /**
   * Upload binary file directly to S3 / MinIO using pre-signed PUT URL.
   * In browser environments, routes via /api/upload-storage proxy to safely resolve
   * Docker internal networks and ensure AWS SigV4 Host header alignment.
   */
  async uploadBinary(uploadUrl: string, file: File, contentType?: string) {
    const finalContentType = contentType || file.type || 'image/jpeg';
    const isBrowser = typeof window !== 'undefined';
    const proxyTarget = isBrowser ? `/api/upload-storage?url=${encodeURIComponent(uploadUrl)}` : null;

    try {
      if (proxyTarget) {
        const proxyRes = await fetch(proxyTarget, {
          method: 'PUT',
          headers: {
            'Content-Type': finalContentType,
            'x-upload-url': uploadUrl,
          },
          body: file,
        });

        if (proxyRes.ok) {
          return true;
        }
        console.warn(`[uploadBinary] Proxy responded with HTTP ${proxyRes.status}. Attempting direct fallback.`);
      }

      // Fallback: direct PUT to uploadUrl if proxy is unavailable
      const directUrl = uploadUrl.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000');
      const directRes = await fetch(directUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': finalContentType,
        },
        body: file,
      });

      if (!directRes.ok) {
        throw new Error(`Direct storage upload failed with HTTP status ${directRes.status}`);
      }
      return true;
    } catch (err: any) {
      console.error('[uploadBinary] Upload failed:', err);
      throw new Error(`Storage upload failed: ${err?.message || 'Network error'}`);
    }
  },

  /**
   * High-level file upload to MinIO/S3
   */
  async uploadFile(file: File, { category = 'VEHICLE_PHOTO', vehicleId }: any = {}) {
    let contentType = file.type || 'image/jpeg';
    if (!contentType || contentType === 'application/octet-stream') {
      if (file.name.endsWith('.png')) contentType = 'image/png';
      else if (file.name.endsWith('.webp')) contentType = 'image/webp';
      else if (file.name.endsWith('.pdf')) contentType = 'application/pdf';
      else contentType = 'image/jpeg';
    }
    const presigned = await this.getPresignedUrl({
      category,
      contentType,
      fileName: file.name,
      vehicleId,
    });
    const { uploadUrl, fileUrl, storageKey } = presigned?.data || presigned;
    await this.uploadBinary(uploadUrl, file, contentType);

    // Normalize fileUrl so it is accessible to all web clients (Admin, Vendor, User) on localhost:9000
    const normalizedFileUrl = fileUrl
      ? fileUrl.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000')
      : fileUrl;

    return { fileUrl: normalizedFileUrl, storageKey };
  },

  /**
   * Attach photos to vehicle listing: POST /api/v1/vehicles/:id/photos
   */
  async attachVehiclePhotos(vehicleId: string, photos: any[]) {
    const cleanedPhotos = (photos || []).map((p) => ({
      ...p,
      fileUrl: p.fileUrl ? p.fileUrl.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000') : p.fileUrl,
      thumbnailUrl: p.thumbnailUrl ? p.thumbnailUrl.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000') : undefined,
    }));
    return request(`/vehicles/${vehicleId}/photos`, {
      method: 'POST',
      body: JSON.stringify({ photos: cleanedPhotos }),
    });
  },

  /**
   * Delete a vehicle photo: DELETE /api/v1/vehicles/:id/photos/:photoId
   */
  async deleteVehiclePhoto(vehicleId: string, photoId: string) {
    return request(`/vehicles/${vehicleId}/photos/${photoId}`, {
      method: 'DELETE',
    });
  },

  /**
   * Get vehicle documents & checklist: GET /api/v1/vehicles/:id/documents
   */
  async getVehicleDocuments(vehicleId: string) {
    const res = await request(`/vehicles/${vehicleId}/documents`);
    const normalizeDoc = (d: any) => ({
      ...d,
      fileUrl: d.fileUrl ? d.fileUrl.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000') : d.fileUrl,
    });

    if (res?.documents && Array.isArray(res.documents)) {
      res.documents = res.documents.map(normalizeDoc);
    }
    if (res?.data?.documents && Array.isArray(res.data.documents)) {
      res.data.documents = res.data.documents.map(normalizeDoc);
    }
    return res;
  },

  /**
   * Upload vehicle document (RC, Insurance, PUC, Fitness, etc.): POST /api/v1/vehicles/:id/documents
   */
  async uploadVehicleDocument(vehicleId: string, payload: any) {
    const cleanedPayload = {
      ...payload,
      fileUrl: payload.fileUrl ? payload.fileUrl.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000') : payload.fileUrl,
    };
    return request(`/vehicles/${vehicleId}/documents`, {
      method: 'POST',
      body: JSON.stringify(cleanedPayload),
    });
  },

  /**
   * Delete vehicle document: DELETE /api/v1/vehicles/:id/documents/:docId
   */
  async deleteVehicleDocument(vehicleId: string, docId: string) {
    return request(`/vehicles/${vehicleId}/documents/${docId}`, {
      method: 'DELETE',
    });
  },

  /**
   * Sync regulatory dates, chassis/engine numbers, and FASTag via document sync endpoint.
   * Ensures that if vendor uploaded RC, Insurance, PUC, or Fitness files, they get saved
   * even if regulatory dates were left blank during initial onboarding!
   */
  async syncVehicleComplianceDetails(vehicleId: string, compliance: {
    chassisNumber?: string;
    engineNumber?: string;
    fastagId?: string;
    rcExpiryAt?: string;
    insuranceExpiryAt?: string;
    pucExpiryAt?: string;
    fitnessExpiryAt?: string;
    rcFileUrl?: string;
    rcStorageKey?: string;
    insuranceFileUrl?: string;
    insuranceStorageKey?: string;
    pucFileUrl?: string;
    pucStorageKey?: string;
    fitnessFileUrl?: string;
    fitnessStorageKey?: string;
  }) {
    const results: any[] = [];

    // Query existing documents so we reuse real uploaded files and keys
    let existingDocMap: Record<string, any> = {};
    try {
      const docRes = await this.getVehicleDocuments(vehicleId);
      const docs = docRes?.data?.documents || docRes?.documents || [];
      if (Array.isArray(docs)) {
        for (const d of docs) {
          existingDocMap[d.documentType] = d;
        }
      }
    } catch (e) {
      console.warn('Existing documents lookup warning:', e);
    }

    // 1. RC Sync (chassis, engine, rcExpiryAt, OR uploaded RC file)
    if (compliance.rcFileUrl || compliance.rcExpiryAt || compliance.chassisNumber || compliance.engineNumber) {
      const existing = existingDocMap['RC_FRONT'] || existingDocMap['RC_BACK'];
      const fileUrl = compliance.rcFileUrl || existing?.fileUrl;
      const storageKey = compliance.rcStorageKey || existing?.storageKey;

      if (fileUrl && storageKey) {
        try {
          const rcRes = await this.uploadVehicleDocument(vehicleId, {
            documentType: 'RC_FRONT',
            documentNumber: compliance.chassisNumber ? `RC-${compliance.chassisNumber.slice(-8)}` : (existing?.documentNumber || `RC-${Date.now().toString().slice(-6)}`),
            storageKey,
            fileUrl,
            expiresAt: compliance.rcExpiryAt ? compliance.rcExpiryAt.split('T')[0] : (existing?.expiresAt ? existing.expiresAt.split('T')[0] : undefined),
            metadata: {
              ...(existing?.metadata || {}),
              chassisNumber: compliance.chassisNumber || existing?.metadata?.chassisNumber || undefined,
              engineNumber: compliance.engineNumber || existing?.metadata?.engineNumber || undefined,
            },
          });
          results.push({ type: 'RC_FRONT', success: true, data: rcRes });
        } catch (err: any) {
          console.error('[syncVehicleComplianceDetails] RC upload failed:', err);
          results.push({ type: 'RC_FRONT', success: false, error: err?.message });
        }
      }
    }

    // 2. Insurance Sync (expiry date OR uploaded insurance file)
    if (compliance.insuranceFileUrl || compliance.insuranceExpiryAt) {
      const existing = existingDocMap['INSURANCE_POLICY'];
      const fileUrl = compliance.insuranceFileUrl || existing?.fileUrl;
      const storageKey = compliance.insuranceStorageKey || existing?.storageKey;

      if (fileUrl && storageKey) {
        try {
          const insRes = await this.uploadVehicleDocument(vehicleId, {
            documentType: 'INSURANCE_POLICY',
            documentNumber: existing?.documentNumber || `POL-${Date.now().toString().slice(-6)}`,
            storageKey,
            fileUrl,
            expiresAt: compliance.insuranceExpiryAt ? compliance.insuranceExpiryAt.split('T')[0] : (existing?.expiresAt ? existing.expiresAt.split('T')[0] : undefined),
            metadata: {
              ...(existing?.metadata || {}),
              policyType: 'COMMERCIAL_COMPREHENSIVE',
            },
          });
          results.push({ type: 'INSURANCE_POLICY', success: true, data: insRes });
        } catch (err: any) {
          console.error('[syncVehicleComplianceDetails] Insurance upload failed:', err);
          results.push({ type: 'INSURANCE_POLICY', success: false, error: err?.message });
        }
      }
    }

    // 3. PUC Certificate Sync (expiry date OR uploaded PUC file)
    if (compliance.pucFileUrl || compliance.pucExpiryAt) {
      const existing = existingDocMap['POLLUTION_CERTIFICATE'];
      const fileUrl = compliance.pucFileUrl || existing?.fileUrl;
      const storageKey = compliance.pucStorageKey || existing?.storageKey;

      if (fileUrl && storageKey) {
        try {
          const pucRes = await this.uploadVehicleDocument(vehicleId, {
            documentType: 'POLLUTION_CERTIFICATE',
            documentNumber: existing?.documentNumber || `PUC-${Date.now().toString().slice(-6)}`,
            storageKey,
            fileUrl,
            expiresAt: compliance.pucExpiryAt ? compliance.pucExpiryAt.split('T')[0] : (existing?.expiresAt ? existing.expiresAt.split('T')[0] : undefined),
          });
          results.push({ type: 'POLLUTION_CERTIFICATE', success: true, data: pucRes });
        } catch (err: any) {
          console.error('[syncVehicleComplianceDetails] PUC upload failed:', err);
          results.push({ type: 'POLLUTION_CERTIFICATE', success: false, error: err?.message });
        }
      }
    }

    // 4. Fitness Certificate Sync (expiry date OR uploaded fitness file)
    if (compliance.fitnessFileUrl || compliance.fitnessExpiryAt) {
      const existing = existingDocMap['FITNESS_CERTIFICATE'];
      const fileUrl = compliance.fitnessFileUrl || existing?.fileUrl;
      const storageKey = compliance.fitnessStorageKey || existing?.storageKey;

      if (fileUrl && storageKey) {
        try {
          const fitRes = await this.uploadVehicleDocument(vehicleId, {
            documentType: 'FITNESS_CERTIFICATE',
            documentNumber: existing?.documentNumber || `FIT-${Date.now().toString().slice(-6)}`,
            storageKey,
            fileUrl,
            expiresAt: compliance.fitnessExpiryAt ? compliance.fitnessExpiryAt.split('T')[0] : (existing?.expiresAt ? existing.expiresAt.split('T')[0] : undefined),
          });
          results.push({ type: 'FITNESS_CERTIFICATE', success: true, data: fitRes });
        } catch (err: any) {
          console.error('[syncVehicleComplianceDetails] Fitness upload failed:', err);
          results.push({ type: 'FITNESS_CERTIFICATE', success: false, error: err?.message });
        }
      }
    }

    // 5. FASTag Sync
    if (compliance.fastagId) {
      const existing = existingDocMap['FASTAG'];
      const fileUrl = existing?.fileUrl || compliance.rcFileUrl || 'http://localhost:9000/rental-vehicle-assets/fastag/default.jpg';
      const storageKey = existing?.storageKey || compliance.rcStorageKey || `fastag/${vehicleId}/tag.jpg`;

      if (fileUrl && storageKey) {
        try {
          const ftRes = await this.uploadVehicleDocument(vehicleId, {
            documentType: 'FASTAG',
            documentNumber: compliance.fastagId,
            storageKey,
            fileUrl,
            metadata: {
              ...(existing?.metadata || {}),
              fastagTagId: compliance.fastagId,
            },
          });
          results.push({ type: 'FASTAG', success: true, data: ftRes });
        } catch (err: any) {
          console.error('[syncVehicleComplianceDetails] FASTag upload failed:', err);
          results.push({ type: 'FASTAG', success: false, error: err?.message });
        }
      }
    }

    return results;
  },

  // ==========================================
  // BOOKINGS & RENTALS
  // ==========================================

  /**
   * Fetch all authenticated-user bookings from the paginated /bookings endpoint.
   */
  async getBookings() {
    const pageSize = 100;
    const bookings: any[] = [];
    for (let offset = 0; ; offset += pageSize) {
      const response = await request(`/bookings?limit=${pageSize}&offset=${offset}`);
      const page = Array.isArray(response) ? response : response?.bookings;
      if (!Array.isArray(page)) {
        throw new Error('The server returned an unexpected bookings response.');
      }
      bookings.push(...page);
      if (page.length < pageSize) return bookings;
    }
  },

  /**
   * Get booking details by ID
   */
  async getBooking(bookingId: string) {
    return request(`/bookings/${bookingId}`);
  },

  /**
   * Get cancellation fee & refundable quote
   */
  async getCancellationQuote(bookingId: string) {
    return request(`/bookings/${bookingId}/cancellation-quote`);
  },

  /**
   * Cancel booking
   */
  async cancelBooking(bookingId: string, reason = 'Cancelled by Host') {
    return request(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  /**
   * Get full rental session details, odometer, fuel, and financial settlement
   */
  async getRentalDetails(bookingId: string) {
    return request(`/rentals/${bookingId}`);
  },

  /**
   * Start pickup inspection using /rentals/:bookingId/pickup endpoint
   */
  async startPickupInspection(bookingId: string, payload: any) {
    if (!Number.isFinite(Number(payload.odometerReading)) || !Number.isFinite(Number(payload.fuelLevel))) {
      throw new Error('Actual odometer and fuel readings are required for pickup.');
    }
    if (!Array.isArray(payload.photos) || payload.photos.length < 6) {
      throw new Error('Six pickup inspection photos are required.');
    }
    return request(`/rentals/${bookingId}/pickup`, {
      method: 'POST',
      body: JSON.stringify({
        odometerReading: Number(payload.odometerReading),
        fuelLevel: Number(payload.fuelLevel),
        photos: payload.photos,
        notes: payload.notes || undefined,
      }),
    });
  },

  /**
   * Complete return inspection using /rentals/:bookingId/return endpoint
   */
  async completeInspection(bookingId: string, payload: any) {
    if (!Number.isFinite(Number(payload.odometerReading)) || !Number.isFinite(Number(payload.fuelLevel))) {
      throw new Error('Actual odometer and fuel readings are required for return.');
    }
    return request(`/rentals/${bookingId}/return`, {
      method: 'POST',
      body: JSON.stringify({
        odometerReading: Number(payload.odometerReading),
        fuelLevel: Number(payload.fuelLevel),
        photos: Array.isArray(payload.photos) ? payload.photos : [],
        damages: Array.isArray(payload.damages) ? payload.damages : [],
        notes: payload.notes || undefined,
      }),
    });
  },

  /**
   * Get latest live GPS location for rental vehicle: GET /api/v1/rentals/:bookingId/gps/latest
   */
  async getGpsLatest(bookingId: string) {
    return request(`/rentals/${bookingId}/gps/latest`);
  },

  /**
   * Approve or reject booking extension: POST /api/v1/bookings/extensions/:extensionId/approve
   */
  async approveExtension(extensionId: string, approved: boolean, reason?: string) {
    return request(`/bookings/extensions/${extensionId}/approve`, {
      method: 'POST',
      body: JSON.stringify({ approved, reason }),
    });
  },

  // ==========================================
  // PAYMENTS & FINANCIALS
  // ==========================================

  /**
   * Get financial breakdown, owner payable (80%), platform fee (20%), and security deposit for a booking
   */
  async getBookingPayment(bookingId: string) {
    return request(`/payments/booking/${bookingId}`);
  },

  // ==========================================
  // PAYOUTS & BANK ACCOUNTS
  // ==========================================

  /**
   * Get vendor payout accounts: GET /api/v1/owner/payout-accounts
   */
  async getPayoutAccounts() {
    return request('/owner/payout-accounts');
  },

  /**
   * Save or update payout account: POST /api/v1/owner/payout-accounts
   */
  async savePayoutAccount(payload: {
    accountType?: 'BANK_TRANSFER' | 'UPI';
    accountHolderName: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    upiId?: string;
    isDefault?: boolean;
  }) {
    return request('/owner/payout-accounts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Delete payout account: DELETE /api/v1/owner/payout-accounts/:id
   */
  async deletePayoutAccount(id: string) {
    return request(`/owner/payout-accounts/${id}`, {
      method: 'DELETE',
    });
  },

  /**
   * Get vendor earnings summary: GET /api/v1/owner/earnings
   */
  async getEarningsSummary() {
    return request('/owner/earnings');
  },

  /**
   * Get the host's payable statement, including paid and pending settlements.
   */
  async getPayables(params?: { page?: number; limit?: number }) {
    const query = params ? `?page=${params.page || 1}&limit=${params.limit || 100}` : '';
    return request(`/owner/payables${query}`);
  },

  /** List payout batches linked to the authenticated host's payables. */
  async getPayoutHistory(params?: { page?: number; limit?: number }) {
    const query = params ? `?page=${params.page || 1}&limit=${params.limit || 100}` : '';
    return request(`/owner/withdrawal-history${query}`);
  },

  /**
   * Get vendor payables: GET /api/v1/owner/payables
   */
  async getPayables(params?: { page?: number; limit?: number }) {
    const query = params ? `?page=${params.page || 1}&limit=${params.limit || 20}` : '';
    return request(`/owner/payables${query}`);
  },

  /**
   * Request payout withdrawal: POST /api/v1/owner/withdrawal-request
   */
  async createWithdrawalRequest(payload: { amount: number; accountId?: string }) {
    return request('/owner/withdrawal-request', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // ==========================================
  // REVIEWS & RATINGS
  // ==========================================

  /**
   * Get vehicle reviews & ratings: GET /api/v1/vehicles/:vehicleId/reviews
   */
  async getVehicleReviews(vehicleId: string) {
    return request(`/vehicles/${vehicleId}/reviews`);
  },

  /**
   * Get review for a specific rental booking: GET /api/v1/rentals/:bookingId/reviews
   */
  async getBookingReview(bookingId: string) {
    return request(`/rentals/${bookingId}/reviews`);
  },

  /**
   * Host response to a customer review: POST /api/v1/reviews/:reviewId/response
   */
  async respondToReview(reviewId: string, response: string) {
    return request(`/reviews/${reviewId}/response`, {
      method: 'POST',
      body: JSON.stringify({ response }),
    });
  },

  // ==========================================
  // NOTIFICATIONS
  // ==========================================

  getVendorReadBroadcastIds(): string[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem('vendor_read_broadcasts');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  markVendorBroadcastRead(id: string) {
    if (typeof window === 'undefined') return;
    try {
      const current = this.getVendorReadBroadcastIds();
      if (!current.includes(id)) {
        current.push(id);
        localStorage.setItem('vendor_read_broadcasts', JSON.stringify(current));
      }
    } catch (err) {
      console.warn('Failed to save vendor read broadcast:', err);
    }
  },

  /**
   * List notifications for authenticated vendor: GET /api/v1/notifications + Admin Broadcasts
   */
  async getNotifications() {
    const res: any = await request('/notifications');
    const backendNotifs = (Array.isArray(res) ? res : (res?.notifications || [])).map((notification: any) => ({
      ...notification,
      isRead: notification.readAt != null,
      unread: notification.readAt == null,
    }));

    let broadcasts: any[] = [];
    try {
      const bannersRes: any = await request('/banners?limit=20');
      const bannerList = Array.isArray(bannersRes?.data) ? bannersRes.data : (Array.isArray(bannersRes) ? bannersRes : []);
      const readSet = new Set(this.getVendorReadBroadcastIds());

      broadcasts = bannerList.map((b: any) => ({
        id: `broadcast-${b.id}`,
        title: `📢 Announcement: ${b.title}`,
        message: b.subtitle || 'Admin broadcast announcement for Country Drive hosts and partners.',
        type: 'ADMIN_BROADCAST',
        channel: 'IN_APP',
        createdAt: b.createdAt || new Date().toISOString(),
        isRead: readSet.has(`broadcast-${b.id}`),
        unread: !readSet.has(`broadcast-${b.id}`),
        isBroadcast: true,
      }));
    } catch {
      // silent
    }

    const merged = [...broadcasts, ...backendNotifs];
    merged.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return merged;
  },

  /**
   * Get unread notification count: GET /api/v1/notifications/unread-count + unread broadcasts
   */
  async getUnreadNotificationCount() {
    let count = 0;
    try {
      const res: any = await request('/notifications/unread-count');
      count = res?.unreadCount || 0;
    } catch {
      count = 0;
    }

    try {
      const bannersRes: any = await request('/banners?limit=20');
      const bannerList = Array.isArray(bannersRes?.data) ? bannersRes.data : (Array.isArray(bannersRes) ? bannersRes : []);
      const readSet = new Set(this.getVendorReadBroadcastIds());
      const unreadBroadcasts = bannerList.filter((b: any) => !readSet.has(`broadcast-${b.id}`)).length;
      count += unreadBroadcasts;
    } catch {
      // silent
    }

    return { unreadCount: count };
  },

  /**
   * Mark a single notification as read: PATCH /api/v1/notifications/:id/read
   */
  async markNotificationAsRead(id: string) {
    if (String(id).startsWith('broadcast-')) {
      this.markVendorBroadcastRead(id);
      return { success: true };
    }
    return request(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  },

  /**
   * Mark all notifications as read: PATCH /api/v1/notifications/read-all
   */
  async markAllNotificationsAsRead() {
    await request('/notifications/read-all', {
      method: 'PATCH',
    });

    try {
      const bannersRes: any = await request('/banners?limit=20');
      const bannerList = Array.isArray(bannersRes?.data) ? bannersRes.data : (Array.isArray(bannersRes) ? bannersRes : []);
      bannerList.forEach((b: any) => this.markVendorBroadcastRead(`broadcast-${b.id}`));
    } catch {
      // ignore
    }

    return { success: true };
  },

  // ==========================================
  // SUPPORT TICKETS & DISPUTES
  // ==========================================

  /**
   * List vendor's support tickets: GET /api/v1/support/tickets
   */
  async getSupportTickets() {
    return request('/support/tickets');
  },

  /**
   * Create a new support ticket: POST /api/v1/support/tickets
   */
  async createSupportTicket(payload: { subject: string; description: string; category?: string; priority?: string; bookingId?: string }) {
    return request('/support/tickets', {
      method: 'POST',
      body: JSON.stringify({
        subject: payload.subject,
        description: payload.description,
        category: payload.category || 'GENERAL_INQUIRY',
        priority: payload.priority || 'MEDIUM',
        bookingId: payload.bookingId,
      }),
    });
  },

  /**
   * Get ticket details with full message thread: GET /api/v1/support/tickets/:id
   */
  async getSupportTicketDetails(ticketId: string) {
    return request(`/support/tickets/${ticketId}`);
  },

  /**
   * Reply to a support ticket: POST /api/v1/support/tickets/:id/messages
   */
  async addSupportTicketMessage(ticketId: string, message: string) {
    return request(`/support/tickets/${ticketId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },

  /**
   * List disputes involving vendor: GET /api/v1/disputes
   */
  async getDisputes() {
    return request('/disputes');
  },

  /**
   * Get dispute details: GET /api/v1/disputes/:id
   */
  async getDisputeDetails(disputeId: string) {
    return request(`/disputes/${disputeId}`);
  },

  /**
   * Raise a dispute for a booking: POST /api/v1/rentals/:bookingId/disputes
   */
  async raiseDispute(bookingId: string, payload: {
    disputeType: string;
    title: string;
    description: string;
    disputedAmount?: number;
  }) {
    return request(`/rentals/${bookingId}/disputes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Add message to dispute: POST /api/v1/disputes/:id/messages
   */
  async addDisputeMessage(disputeId: string, message: string) {
    return request(`/disputes/${disputeId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },

  // ==========================================
  // KYC & COMPLIANCE
  // ==========================================

  /**
   * Get KYC verification status & document checklist: GET /api/v1/kyc/status
   */
  async getKycStatus() {
    return request('/kyc/status');
  },

  /**
   * View all uploaded KYC documents: GET /api/v1/kyc/documents
   */
  async getKycDocuments() {
    return request('/kyc/documents');
  },

  /**
   * Upload an individual KYC document: POST /api/v1/kyc/documents
   */
  async uploadKycDocument(payload: any) {
    return request('/kyc/documents', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Delete an uploaded KYC document: DELETE /api/v1/kyc/documents/:docId
   */
  async deleteKycDocument(docId: string) {
    return request(`/kyc/documents/${docId}`, {
      method: 'DELETE',
    });
  },

  /**
   * Get saved DL and personal details: GET /api/v1/kyc/details
   */
  async getKycDetails() {
    return request('/kyc/details');
  },

  /**
   * Save DL and personal details: POST /api/v1/kyc/details
   */
  async saveKycDetails(payload: any) {
    return request('/kyc/details', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Upload live selfie for facial verification: POST /api/v1/kyc/selfie
   */
  async uploadKycSelfie(payload: any) {
    return request('/kyc/selfie', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Check live selfie status: GET /api/v1/kyc/selfie
   */
  async getKycSelfie() {
    return request('/kyc/selfie');
  },
};
