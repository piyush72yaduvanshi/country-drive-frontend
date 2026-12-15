import { apiClient } from './apiClient';
import { adaptBackendVehicle } from './vehicleService';

export const bookingService = {
  /**
   * POST /api/v1/bookings/quote
   * Calculate booking pricing, discounts, tax, driver charges, wallet deduction and deposit on the backend.
   */
  async quoteBooking(bookingData) {
    const res = await apiClient.post('/bookings/quote', {
      vehicleId: bookingData.vehicleId,
      startAt: new Date(bookingData.startAt).toISOString(),
      endAt: new Date(bookingData.endAt).toISOString(),
      planType: bookingData.planType || 'PAY_AS_YOU_GO',
      bookingType: bookingData.bookingType || 'SELF_DRIVE',
      couponCode: bookingData.couponCode || undefined,
      useWalletBalance: Boolean(bookingData.useWalletBalance),
    });
    return res.data;
  },

  /**
   * Calculate exact server-matched pricing breakdown
   * Matches Backend booking.service.ts pricing logic:
   * baseRentalAmount = rentalHours * hourlyRate
   * platformFee = 99
   * taxAmount = (baseRentalAmount + platformFee) * 0.18
   * totalAmount = baseRentalAmount + platformFee + taxAmount
   * securityDepositAmount = vehicle.securityDeposit
   */
  calculateFareQuote(hourlyRate, startAt, endAt, deposit = 3000) {
    const start = new Date(startAt);
    const end = new Date(endAt);
    const diffMs = end.getTime() - start.getTime();
    const rentalHours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));

    const rate = Number(hourlyRate) || 99;
    const baseRentalAmount = Math.round(rentalHours * rate * 100) / 100;
    const platformFee = 99; // Standard platform facilitation fee
    const taxAmount = Math.round((baseRentalAmount + platformFee) * 0.18 * 100) / 100; // 18% GST
    const totalPayable = Math.round((baseRentalAmount + platformFee + taxAmount) * 100) / 100;
    const securityDeposit = Number(deposit) || 3000;

    return {
      rentalHours,
      hourlyRate: rate,
      baseRentalAmount,
      platformFee,
      taxAmount,
      totalPayable,
      securityDeposit,
      grandTotal: totalPayable + securityDeposit,
    };
  },

  /**
   * POST /api/v1/bookings
   * Create a new booking (Protected: CUSTOMER)
   */
  async createBooking(bookingData) {
    const isValidUuid = (val) =>
      typeof val === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);

    const payload = {
      vehicleId: bookingData.vehicleId,
      startAt: new Date(bookingData.startAt).toISOString(),
      endAt: new Date(bookingData.endAt).toISOString(),
      planType: bookingData.planType || 'PAY_AS_YOU_GO',
      bookingType: bookingData.bookingType || 'SELF_DRIVE',
      couponCode: bookingData.couponCode || undefined,
      useWalletBalance: Boolean(bookingData.useWalletBalance),
    };

    if (isValidUuid(bookingData.pickupLocationId)) {
      payload.pickupLocationId = bookingData.pickupLocationId;
    }
    if (isValidUuid(bookingData.returnLocationId)) {
      payload.returnLocationId = bookingData.returnLocationId;
    }

    const res = await apiClient.post('/bookings', payload);
    return res.data;
  },

  /**
   * GET /api/v1/bookings
   * List customer's bookings
   * Enriches vehicle data with media/images from vehicle catalog because
   * backend /bookings returns vehicle table without media relation.
   */
  async getBookings() {
    const [bookingsRes, vehiclesRes] = await Promise.all([
      apiClient.get('/bookings'),
      apiClient.get('/vehicles').catch(() => null),
    ]);

    const list = Array.isArray(bookingsRes?.data)
      ? bookingsRes.data
      : (bookingsRes?.data?.bookings || []);

    // Build lookup map from /vehicles response
    const vehicleMap = new Map();
    const vList = Array.isArray(vehiclesRes?.data)
      ? vehiclesRes.data
      : (vehiclesRes?.data?.vehicles || []);

    vList.forEach((v) => {
      if (v?.id) {
        vehicleMap.set(v.id, adaptBackendVehicle(v));
      }
    });

    // For any booking whose vehicle isn't in /vehicles, fetch individually
    const missingVehicleIds = [
      ...new Set(
        list
          .map((b) => b.vehicle?.id || b.vehicleId)
          .filter((id) => id && !vehicleMap.has(id))
      ),
    ];

    if (missingVehicleIds.length > 0) {
      await Promise.all(
        missingVehicleIds.map(async (vId) => {
          try {
            const indRes = await apiClient.get(`/vehicles/${vId}`);
            const singleV = indRes?.data?.vehicle || indRes?.data;
            if (singleV) {
              vehicleMap.set(vId, adaptBackendVehicle(singleV));
            }
          } catch {
            // graceful ignore
          }
        })
      );
    }

    return list.map((b) => {
      const vId = b.vehicle?.id || b.vehicleId;
      const richV = vId ? vehicleMap.get(vId) : null;
      const rawV = b.vehicle ? adaptBackendVehicle(b.vehicle) : {};

      const mergedVehicle = richV
        ? {
            ...rawV,
            image: richV.image || rawV.image || null,
            media: richV.media?.length ? richV.media : rawV.media || [],
            allMedia: richV.allMedia?.length ? richV.allMedia : rawV.allMedia || [],
            coverImageUrl: richV.coverImageUrl || rawV.coverImageUrl,
          }
        : rawV;

      return {
        ...b,
        vehicle: mergedVehicle,
      };
    });
  },

  /**
   * GET /api/v1/bookings/:id
   * Get single booking details by ID
   */
  async getBookingById(id) {
    const res = await apiClient.get(`/bookings/${id}`);
    const booking = res.data;
    if (booking?.vehicle?.id || booking?.vehicleId) {
      const vId = booking.vehicle?.id || booking.vehicleId;
      try {
        const vRes = await apiClient.get(`/vehicles/${vId}`);
        const singleV = vRes?.data?.vehicle || vRes?.data;
        if (singleV) {
          const richV = adaptBackendVehicle(singleV);
          booking.vehicle = {
            ...(booking.vehicle ? adaptBackendVehicle(booking.vehicle) : {}),
            ...richV,
          };
        } else if (booking.vehicle) {
          booking.vehicle = adaptBackendVehicle(booking.vehicle);
        }
      } catch {
        if (booking.vehicle) {
          booking.vehicle = adaptBackendVehicle(booking.vehicle);
        }
      }
    }
    return booking;
  },

  /**
   * GET /api/v1/bookings/:id/cancellation-quote
   * Preview cancellation fee and refundable amount prior to cancelling
   */
  async getCancellationQuote(id) {
    const res = await apiClient.get(`/bookings/${id}/cancellation-quote`);
    return res.data;
  },

  /**
   * POST /api/v1/bookings/:id/cancel
   * Confirm booking cancellation
   */
  async cancelBooking(id, { reason = 'Plans changed', reasonCode = 'CUSTOMER_REQUEST' } = {}) {
    const res = await apiClient.post(`/bookings/${id}/cancel`, {
      reason,
      reasonCode,
    });
    return res.data;
  },

  /**
   * POST /api/v1/bookings/:id/request-extension
   * Request booking extension (Protected: CUSTOMER)
   */
  async requestExtension(id, { newEndAt }) {
    const res = await apiClient.post(`/bookings/${id}/request-extension`, {
      newEndAt: new Date(newEndAt).toISOString(),
    });
    return res.data;
  },

  /**
   * POST /api/v1/bookings/:id/extension-quote
   * Get a backend-calculated extension price and availability result.
   */
  async quoteExtension(id, { newEndAt }) {
    const res = await apiClient.post(`/bookings/${id}/extension-quote`, {
      newEndAt: new Date(newEndAt).toISOString(),
    });
    return res.data;
  },

  /**
   * POST /api/v1/bookings/extensions/verify-payment
   * Verify extension payment (Protected: CUSTOMER)
   */
  async verifyExtensionPayment({ extensionId, razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
    const res = await apiClient.post('/bookings/extensions/verify-payment', {
      extensionId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });
    return res.data;
  },

  /**
   * GET /api/v1/bookings/extensions/:extensionId
   * Get extension details
   */
  async getExtension(extensionId) {
    const res = await apiClient.get(`/bookings/extensions/${extensionId}`);
    return res.data;
  },

  // ==========================================
  // RECURRING BOOKINGS
  // ==========================================

  /**
   * POST /api/v1/recurring-bookings
   * Create a recurring booking schedule (daily, weekly, weekday, weekend)
   */
  async createRecurringBooking(data) {
    const res = await apiClient.post('/recurring-bookings', data);
    return res.data;
  },

  /**
   * GET /api/v1/recurring-bookings
   * List customer's recurring booking schedules
   */
  async getRecurringBookings(params = {}) {
    const res = await apiClient.get('/recurring-bookings', params);
    return res.data || [];
  },

  /**
   * GET /api/v1/recurring-bookings/:id
   * Get recurring booking schedule details with upcoming occurrences
   */
  async getRecurringBookingDetails(id) {
    const res = await apiClient.get(`/recurring-bookings/${id}`);
    return res.data;
  },

  /**
   * POST /api/v1/recurring-bookings/:id/pause
   * Pause a recurring booking schedule
   */
  async pauseRecurringBooking(id) {
    const res = await apiClient.post(`/recurring-bookings/${id}/pause`, {});
    return res.data;
  },

  /**
   * POST /api/v1/recurring-bookings/:id/resume
   * Resume an active recurring booking schedule
   */
  async resumeRecurringBooking(id) {
    const res = await apiClient.post(`/recurring-bookings/${id}/resume`, {});
    return res.data;
  },

  /**
   * DELETE /api/v1/recurring-bookings/:id
   * Cancel recurring booking schedule
   */
  async cancelRecurringBooking(id) {
    const res = await apiClient.delete(`/recurring-bookings/${id}`);
    return res.data;
  },

  async createRecurringPaymentOrder(id) {
    const res = await apiClient.post(`/recurring-bookings/${id}/create-order`, {});
    return res.data;
  },

  async verifyRecurringPayment(id, data) {
    const res = await apiClient.post(`/recurring-bookings/${id}/verify-payment`, data);
    return res.data;
  },
};
