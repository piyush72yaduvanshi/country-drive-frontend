import { apiClient } from './apiClient';
import { adaptBackendVehicle } from './vehicleService';

export const bookingService = {
  /**
   * POST /api/v1/bookings/quote
   * Calculate booking pricing, discounts, tax, and deposit on the backend.
   */
  async quoteBooking(bookingData) {
    const res = await apiClient.post('/bookings/quote', {
      vehicleId: bookingData.vehicleId,
      startAt: new Date(bookingData.startAt).toISOString(),
      endAt: new Date(bookingData.endAt).toISOString(),
      planType: bookingData.planType || 'PAY_AS_YOU_GO',
      couponCode: bookingData.couponCode || undefined,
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
      couponCode: bookingData.couponCode || undefined,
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
   */
  async getBookings() {
    const res = await apiClient.get('/bookings');
    const list = Array.isArray(res.data) ? res.data : (res.data?.bookings || []);
    return list.map((b) => ({
      ...b,
      vehicle: b.vehicle ? adaptBackendVehicle(b.vehicle) : b.vehicle,
    }));
  },

  /**
   * GET /api/v1/bookings/:id
   * Get single booking details by ID
   */
  async getBookingById(id) {
    const res = await apiClient.get(`/bookings/${id}`);
    const booking = res.data;
    if (booking?.vehicle) {
      booking.vehicle = adaptBackendVehicle(booking.vehicle);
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
};
