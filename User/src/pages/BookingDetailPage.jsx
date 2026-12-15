import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import { reviewService } from '../services/reviewService';
import { supportService } from '../services/supportService';
import { isConfirmedWalletPayment, paymentService } from '../services/paymentService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import VehicleImage from '../components/vehicle/VehicleImage';
import { getVehicleImage } from '../services/vehicleService';
import {
  ChevronLeft,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  FileText,
  KeyRound,
  AlertTriangle,
  Receipt,
  Star,
  Plus,
  XCircle,
  HelpCircle,
  Car,
  CreditCard
} from 'lucide-react';

let razorpayScriptPromise;

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);

  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => {
        if (window.Razorpay) {
          resolve(window.Razorpay);
        } else {
          reject(new Error('Razorpay checkout could not be initialized. Please try again.'));
        }
      };
      script.onerror = () => reject(new Error('Unable to load Razorpay checkout. Check your internet connection and try again.'));
      document.body.appendChild(script);
    }).catch((err) => {
      razorpayScriptPromise = null;
      throw err;
    });
  }

  return razorpayScriptPromise;
}

function toLocalDateTimeInput(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

export default function BookingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paying, setPaying] = useState(false);
  const vehicle = booking?.vehicle || {};
  const vehicleName = vehicle.variant
    ? `${vehicle.make} ${vehicle.model} ${vehicle.variant}`
    : vehicle.make ? `${vehicle.make} ${vehicle.model}` : 'Booked Vehicle';
  const immediateImage = getVehicleImage(vehicle);

  // Cancellation state
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelQuote, setCancelQuote] = useState(null);
  const [walletRefundAmount, setWalletRefundAmount] = useState(null);
  const [cancelReason, setCancelReason] = useState('Plans changed');
  const [cancelling, setCancelling] = useState(false);

  // Extension state
  const [extensionModalOpen, setExtensionModalOpen] = useState(false);
  const [newEndAt, setNewEndAt] = useState('');
  const [extending, setExtending] = useState(false);
  const [quotingExtension, setQuotingExtension] = useState(false);
  const [extensionQuote, setExtensionQuote] = useState(null);
  const [extensionQuoteFor, setExtensionQuoteFor] = useState('');
  const [extensionPaymentError, setExtensionPaymentError] = useState('');

  // Review state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [existingReview, setExistingReview] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    loadBookingAndReview();
  }, [id]);

  const loadBookingAndReview = async () => {
    try {
      setLoading(true);
      setWalletRefundAmount(null);
      const data = await bookingService.getBookingById(id);
      setBooking(data);

      if (data.status === 'CANCELLED' && data.payments?.some((payment) => payment.gateway === 'WALLET')) {
        try {
          const response = await paymentService.getByBookingId(id);
          const paymentDetails = response?.data ?? response;
          const refund = paymentDetails?.payments
            ?.filter((payment) => payment.gateway === 'WALLET')
            .flatMap((payment) => payment.transactions ?? [])
            .find((transaction) => transaction.type === 'REFUND' || transaction.type === 'PARTIAL_REFUND');
          if (refund?.amount != null) setWalletRefundAmount(Number(refund.amount));
        } catch {
          // Booking details remain usable when payment details are unavailable.
        }
      }

      if (data.status === 'COMPLETED') {
        try {
          const rev = await reviewService.getBookingReview(id);
          if (rev) setExistingReview(rev);
        } catch {
          // No review submitted yet
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Open cancellation modal and fetch quote
  const handleOpenCancelModal = async () => {
    try {
      setCancelling(true);
      const quote = await bookingService.getCancellationQuote(id);
      setCancelQuote(quote?.data ?? quote);
      setCancelModalOpen(true);
    } catch (err) {
      showToast(err.message || 'Failed to calculate cancellation quote', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleConfirmCancel = async () => {
    try {
      setCancelling(true);
      await bookingService.cancelBooking(id, {
        reason: cancelReason,
        reasonCode: 'CUSTOMER_REQUEST',
      });
      showToast('Booking cancelled successfully', 'info');
      setCancelModalOpen(false);
      loadBookingAndReview();
    } catch (err) {
      showToast(err.message || 'Failed to cancel booking', 'error');
    } finally {
      setCancelling(false);
    }
  };

  // Pay Now for PAYMENT_PENDING bookings
  const handlePayNow = async () => {
    try {
      setPaying(true);
      const orderData = await paymentService.createOrder(id);
      const order = orderData?.data || orderData;
      if (isConfirmedWalletPayment(order, id)) {
        setBooking((current) => ({ ...current, ...order.booking }));
        showToast('Paid with CountryDrive Wallet. Booking confirmed!', 'success');
        await loadBookingAndReview();
        return;
      }
      const razorpayOrderId = order?.orderId || order?.razorpayOrderId;
      const amountInPaise = Number(
        order?.amountInPaise ?? (Number(order?.amount) * 100)
      );

      if (!razorpayOrderId || !order?.keyId || !Number.isFinite(amountInPaise) || amountInPaise <= 0) {
        throw new Error('The payment order response is incomplete. Please refresh and try again.');
      }

      const Razorpay = await loadRazorpay();
      const rzp = new Razorpay({
        key: order.keyId,
        amount: amountInPaise,
        currency: order.currency || 'INR',
        name: 'CountryDrive Car Rental',
        description: `Booking Payment: #${booking?.bookingNumber || id}`,
        order_id: razorpayOrderId,
        prefill: {
          name: user?.name || '',
          contact: user?.phone || '',
          email: user?.email || '',
        },
        handler: async (resp) => {
          try {
            await paymentService.verifyPayment({
              bookingId: id,
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            });
            showToast('Payment verified & booking confirmed!', 'success');
            await loadBookingAndReview();
          } catch (vErr) {
            showToast(vErr.message || 'Payment verification failed', 'error');
          }
        },
        modal: {
          ondismiss: () => showToast('Payment was not completed. You can try again from this booking.', 'info'),
        },
        theme: { color: '#FF7A00' },
      });

      rzp.on('payment.failed', (event) => {
        showToast(event?.error?.description || 'Payment failed. Please try another payment method.', 'error');
      });
      rzp.open();
    } catch (err) {
      showToast(err.message || 'Failed to initiate payment', 'error');
    } finally {
      setPaying(false);
    }
  };

  const handlePreviewExtension = async () => {
    if (!newEndAt) return;
    if (new Date(newEndAt).getTime() <= new Date(booking.endAt).getTime()) {
      showToast('Choose a return time later than the current return time.', 'error');
      setExtensionQuote(null);
      return;
    }

    try {
      setQuotingExtension(true);
      setExtensionPaymentError('');
      const quote = await bookingService.quoteExtension(id, { newEndAt });
      setExtensionQuote(quote?.data || quote);
      setExtensionQuoteFor(newEndAt);
    } catch (err) {
      setExtensionQuote(null);
      setExtensionQuoteFor('');
      setExtensionPaymentError(err.message || 'Could not calculate extension price.');
      showToast(err.message || 'Could not calculate extension price', 'error');
    } finally {
      setQuotingExtension(false);
    }
  };

  // Create the extension order and complete payment before applying the new end time.
  const handleRequestExtension = async (e) => {
    e.preventDefault();
    if (!newEndAt || !extensionQuote || extensionQuoteFor !== newEndAt) {
      showToast('Calculate the extension price before continuing.', 'warning');
      return;
    }

    try {
      setExtending(true);
      setExtensionPaymentError('');
      const res = await bookingService.requestExtension(id, { newEndAt });
      const extension = res?.data || res;
      const orderId = extension?.orderId || extension?.razorpayOrderId;
      const amountInPaise = Number(extension?.amountInPaise);
      if (!orderId || !extension?.extensionId || !extension?.keyId ||
          !Number.isSafeInteger(amountInPaise) || amountInPaise <= 0 ||
          amountInPaise !== Math.round(Number(extension.totalAmount) * 100)) {
        throw new Error('The extension payment order was incomplete. No extension was applied.');
      }

      const Razorpay = await loadRazorpay();
      const rzp = new Razorpay({
        key: extension.keyId,
        amount: amountInPaise,
        currency: extension.currency || 'INR',
        name: 'CountryDrive Extension',
        description: `Rental extension for booking #${booking?.bookingNumber || id}`,
        order_id: orderId,
        prefill: {
          name: user?.name || '',
          contact: user?.phone || '',
          email: user?.email || '',
        },
        handler: async (resp) => {
          try {
            await bookingService.verifyExtensionPayment({
              extensionId: extension.extensionId,
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            });
            showToast('Extension payment verified and rental updated.', 'success');
            setExtensionModalOpen(false);
            setExtensionQuote(null);
            await loadBookingAndReview();
          } catch (vErr) {
            setExtensionPaymentError(vErr.message || 'Extension payment verification failed.');
            showToast(vErr.message || 'Extension payment verification failed', 'error');
          } finally {
            setExtending(false);
          }
        },
        modal: {
          ondismiss: () => {
            setExtending(false);
            showToast('Extension payment was not completed. The booking end time was not changed.', 'info');
          },
        },
        theme: { color: '#FF7A00' },
      });
      rzp.on('payment.failed', (event) => {
        const message = event?.error?.description || 'Payment failed. The booking end time was not changed.';
        setExtensionPaymentError(message);
        showToast(message, 'error');
        setExtending(false);
      });
      rzp.open();
    } catch (err) {
      setExtending(false);
      setExtensionPaymentError(err.message || 'Failed to initiate extension payment.');
      showToast(err.message || 'Failed to request extension', 'error');
    }
  };

  // Review submission
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!rating || rating < 1) {
      showToast('Please select a star rating before submitting.', 'error');
      return;
    }
    try {
      setSubmittingReview(true);
      const res = await reviewService.submitReview(id, {
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      showToast('Thank you for rating your rental experience!', 'success');
      setExistingReview(res);
      setReviewModalOpen(false);
    } catch (err) {
      showToast(err.message || 'Failed to submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="detail-loading-container">
        <div className="spinner"></div>
        <p>Loading booking details...</p>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="detail-error-container">
        <h2>Booking Not Found</h2>
        <p>Unable to retrieve booking information for reference #{id}.</p>
        <Link to="/my-bookings" className="btn-app" style={{ display: 'inline-flex', marginTop: '16px' }}>
          Back to My Bookings
        </Link>
      </div>
    );
  }

  const statuses = ['PAYMENT_PENDING', 'CONFIRMED', 'ACTIVE', 'COMPLETED'];
  const currentStatusIdx = statuses.indexOf(booking.status);

  const canCancel = ['PAYMENT_PENDING', 'CONFIRMED', 'UPCOMING'].includes(booking.status);
  const canExtend = ['CONFIRMED', 'ACTIVE'].includes(booking.status);
  const canInspect = ['CONFIRMED', 'ACTIVE'].includes(booking.status);
  const canReview = booking.status === 'COMPLETED' && !existingReview;

  return (
    <div className="booking-detail-page">
      <div className="section-inner">
        <Link to="/my-bookings" className="detail-back-link">
          <ChevronLeft size={18} /> Back to My Bookings
        </Link>

        <div className="booking-detail-header">
          <div>
            <span className="booking-ref-number">#{booking.bookingNumber || booking.id}</span>
            <h1 className="booking-detail-title">{vehicleName}</h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className={`booking-status-pill status-${(booking.status || 'pending').toLowerCase()}`}>
              {booking.status}
            </span>
          </div>
        </div>

        {/* Status Lifecycle Progress Tracker */}
        <div className="status-progress-track">
          {[
            { label: 'Reserved', step: 'PAYMENT_PENDING' },
            { label: 'Confirmed', step: 'CONFIRMED' },
            { label: 'Active Rental', step: 'ACTIVE' },
            { label: 'Completed', step: 'COMPLETED' },
          ].map((s, idx) => (
            <div
              key={s.step}
              className={`track-step ${idx <= currentStatusIdx ? 'active' : ''}`}
            >
              <div className="step-circle">{idx + 1}</div>
              <span className="step-label">{s.label}</span>
            </div>
          ))}
        </div>

        <div className="booking-detail-grid">
          {/* Left Column: Vehicle & Rental Specs */}
          <div className="booking-detail-left">
            <div className="detail-info-card">
              <div className="booking-vehicle-hero">
                <VehicleImage
                  vehicle={vehicle}
                  src={immediateImage}
                  alt={vehicleName}
                  className="booking-vehicle-img"
                />
                <div className="booking-vehicle-details">
                  <h3>{vehicleName}</h3>
                  <p>{vehicle.registrationNumber || 'MH-12-AB-1234'} • {vehicle.fuelType || 'Petrol'} • {vehicle.transmission || 'Automatic'}</p>
                  <span className="pickup-station-badge">
                    <MapPin size={14} /> {vehicle.city || 'Mumbai'} Station Hub
                  </span>
                </div>
              </div>

              <div className="booking-time-schedule-box">
                <div className="time-block">
                  <span className="time-lbl">Pickup Date &amp; Time</span>
                  <strong>{new Date(booking.startAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</strong>
                </div>
                <div className="time-arrow">→</div>
                <div className="time-block">
                  <span className="time-lbl">Return Date &amp; Time</span>
                  <strong>{new Date(booking.endAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</strong>
                </div>
              </div>

              {/* Host Information Card */}
              {booking.owner && (
                <div style={{
                  background: '#F9FAFB',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  border: '1px solid #E5E7EB',
                  marginTop: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}>
                  <h4 style={{ 
                    fontSize: '14px', 
                    fontWeight: '700', 
                    color: '#111827',
                    marginBottom: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}>
                    <ShieldCheck size={16} color="#FF7A00" />
                    Vehicle Host Information
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ fontSize: '13px', color: '#374151' }}>
                      <strong>Name:</strong> {booking.owner.name || 'Host'}
                    </div>
                    {booking.owner.phone && (
                      <div style={{ fontSize: '13px', color: '#374151' }}>
                        <strong>Contact:</strong> {booking.owner.phone}
                      </div>
                    )}
                    {booking.owner.email && (
                      <div style={{ fontSize: '13px', color: '#374151' }}>
                        <strong>Email:</strong> {booking.owner.email}
                      </div>
                    )}
                  </div>
                  <p style={{ fontSize: '11px', color: '#6B7280', marginTop: '4px', marginBottom: 0 }}>
                    Contact your host for pickup coordination or vehicle-related queries.
                  </p>
                </div>
              )}

              {/* Action Buttons Row */}
              {booking.status === 'CANCELLED' && booking.payments?.some((payment) => payment.gateway === 'WALLET') &&
                (walletRefundAmount > 0 || ['REFUNDED', 'PARTIALLY_REFUNDED'].includes(booking.paymentStatus)) && (
                  <section className="booking-info-card" aria-label="Wallet refund" style={{ padding: '16px', marginTop: '16px', background: '#FFF7ED', borderRadius: '12px' }}>
                    <h3>Wallet refund</h3>
                    {walletRefundAmount > 0 && (
                      <p>Refund amount recorded: ₹{walletRefundAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
                    )}
                    <p>Check your wallet transaction history for the credit. If it is missing, contact support with booking #{booking.bookingNumber || id}. An arrival date is currently unavailable.</p>
                    <Link to="/profile?tab=wallet">View wallet transactions</Link>
                  </section>
                )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', margin: '20px 0' }}>
                {booking.status === 'PAYMENT_PENDING' && (
                  <button
                    onClick={handlePayNow}
                    disabled={paying}
                    className="btn-app"
                    style={{ background: 'var(--cd-action-orange)', border: 'none', flexGrow: 1, justifyContent: 'center' }}
                  >
                    <CreditCard size={16} />
                    <span>
                      {paying
                        ? 'Processing...'
                        : `Pay ₹${((Number(booking.totalAmount) || 0) + (Number(booking.securityDepositAmount) || 0)).toLocaleString('en-IN')} & Confirm Booking`}
                    </span>
                  </button>
                )}

                {canInspect && (
                  <Link
                    to={`/active-rental/${booking.id}`}
                    className="btn-app"
                    style={{ flexGrow: 1, justifyContent: 'center' }}
                  >
                    <Car size={16} />
                    <span>Inspection &amp; Live Tracking</span>
                  </Link>
                )}

                {canExtend && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Date(new Date(booking.endAt).getTime() + 4 * 60 * 60 * 1000);
                      setNewEndAt(toLocalDateTimeInput(next));
                      setExtensionQuote(null);
                      setExtensionQuoteFor('');
                      setExtensionPaymentError('');
                      setExtensionModalOpen(true);
                    }}
                    style={{
                      background: '#F3F4F6',
                      border: '1px solid #D1D5DB',
                      color: '#374151',
                      borderRadius: '10px',
                      padding: '10px 18px',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Clock size={15} /> Extend Rental
                  </button>
                )}

                {canCancel && (
                  <button
                    onClick={handleOpenCancelModal}
                    disabled={cancelling}
                    style={{
                      background: 'rgba(239, 68, 68, 0.08)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#DC2626',
                      borderRadius: '10px',
                      padding: '10px 18px',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <XCircle size={15} /> Cancel Booking
                  </button>
                )}

                {canReview && (
                  <button
                    onClick={() => setReviewModalOpen(true)}
                    className="btn-app"
                    style={{ background: '#10B981', border: 'none' }}
                  >
                    <Star size={15} /> Rate Experience
                  </button>
                )}
              </div>

              {/* Submitted Review Card */}
              {existingReview && (
                <div style={{
                  background: '#FFF8F0',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  border: '1px solid rgba(255,122,0,0.2)',
                  marginTop: '16px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={15}
                          fill={i < existingReview.rating ? '#FF7A00' : 'none'}
                          color="#FF7A00"
                        />
                      ))}
                    </div>
                    <span style={{ fontSize: '11px', color: '#9CA3AF' }}>Verified Renter Review</span>
                  </div>
                  {existingReview.title && <strong style={{ fontSize: '14px', color: '#111827' }}>{existingReview.title}</strong>}
                  {existingReview.comment && <p style={{ fontSize: '13px', color: '#4B5563', margin: '4px 0 0 0' }}>{existingReview.comment}</p>}
                </div>
              )}

              {/* Digital Key Section */}
              <div className="digital-key-card" style={{ marginTop: '20px' }}>
                <KeyRound size={24} color="var(--orange-primary)" />
                <div>
                  <h4>Smart Key Handover</h4>
                  <p>Vehicle unlocks keylessly via your smartphone once you arrive at the designated CountryDrive station hub.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Invoice & Pricing Breakdown */}
          <div className="booking-detail-right">
            <div className="invoice-summary-card">
              <div className="invoice-head">
                <Receipt size={18} color="var(--orange-primary)" />
                <h3>Official Tax Invoice</h3>
              </div>

              <div className="invoice-rows">
                <div className="invoice-row">
                  <span>Base Rental Subtotal</span>
                  <span>₹{Number(booking.subtotal || booking.pricingSnapshot?.baseRentalAmount || 0).toLocaleString('en-IN')}</span>
                </div>
                {(Number(booking.discountAmount) > 0 || Number(booking.pricingSnapshot?.couponDiscount) > 0) && (
                  <div className="invoice-row" style={{ color: '#059669', fontWeight: 600 }}>
                    <span>Offer / Promo Discount</span>
                    <span>-₹{Number(booking.discountAmount || booking.pricingSnapshot?.couponDiscount || 0).toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="invoice-row">
                  <span>Platform Facilitation Fee</span>
                  <span>₹{Number(booking.platformFee || booking.pricingSnapshot?.platformFee || 99).toLocaleString('en-IN')}</span>
                </div>
                <div className="invoice-row">
                  <span>GST (18%)</span>
                  <span>₹{Number(booking.taxAmount || booking.pricingSnapshot?.taxAmount || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="invoice-row invoice-deposit">
                  <span>Refundable Security Deposit</span>
                  <span>₹{Number(booking.securityDepositAmount || booking.pricingSnapshot?.securityDepositAmount || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="invoice-divider"></div>

              <div className="invoice-total">
                <span>Total Amount Paid</span>
                <strong>
                  ₹{((Number(booking.totalAmount) || 0) + (Number(booking.securityDepositAmount) || 0)).toLocaleString('en-IN')}
                </strong>
              </div>

              <div className="invoice-footer-note">
                <ShieldCheck size={16} color="#10B981" />
                {booking.securityDeposit ? (
                  <div>
                    <strong>Deposit status: {booking.securityDeposit.status?.replaceAll('_', ' ').toLowerCase() || 'unavailable'}</strong>
                    {booking.securityDeposit.status === 'HELD' && booking.securityDeposit.holdUntil && (
                      <div>Hold scheduled until {new Date(booking.securityDeposit.holdUntil).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST.</div>
                    )}
                    {Number(booking.securityDeposit.refundedAmount) > 0 && (
                      <div>Recorded refund: ₹{Number(booking.securityDeposit.refundedAmount).toLocaleString('en-IN')}.</div>
                    )}
                    {Number(booking.securityDeposit.deductedAmount) > 0 && (
                      <div>Recorded deductions: ₹{Number(booking.securityDeposit.deductedAmount).toLocaleString('en-IN')}.</div>
                    )}
                  </div>
                ) : <span>Security deposit status is unavailable.</span>}
              </div>

              {/* Need Help Link */}
              <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #F3F4F6', textAlign: 'center' }}>
                <Link
                  to={`/support?ticket=new&bookingId=${encodeURIComponent(booking.id)}`}
                  style={{
                    color: 'var(--orange-primary)',
                    fontWeight: 700,
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: '#fff4e8',
                    fontSize: '13px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    textDecoration: 'none',
                  }}
                >
                  <HelpCircle size={15} color="var(--orange-primary)" />
                  Raise Ticket
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Modal: Cancellation Quote & Confirmation */}
        {cancelModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="extension-modal-title"
            style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}>
            <div style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              padding: '28px',
              maxWidth: '480px',
              width: '100%',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            }}>
              <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#111827', margin: '0 0 12px 0' }}>
                Cancel Booking #{booking.bookingNumber || booking.id.slice(0, 8)}?
              </h2>

              {cancelQuote && (
                <div style={{ background: '#F9FAFB', borderRadius: '12px', padding: '16px', margin: '14px 0', fontSize: '13px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ color: '#6B7280' }}>Total Paid:</span>
                    <strong style={{ color: '#111827' }}>₹{cancelQuote.pricing?.totalPaid ?? cancelQuote.totalPaid ?? '—'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#DC2626' }}>
                    <span>Cancellation Fee:</span>
                    <strong>-₹{cancelQuote.pricing?.cancellationFee ?? cancelQuote.cancellationFee ?? '—'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#10B981', fontWeight: '700' }}>
                    <span>Refundable Amount:</span>
                    <strong>₹{cancelQuote.pricing?.totalRefundAmount ?? cancelQuote.refundableAmount ?? '—'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#9CA3AF' }}>
                    <span>Security Deposit Refund:</span>
                    <span>₹{cancelQuote.pricing?.refundableSecurityDeposit ?? cancelQuote.securityDepositRefund ?? '—'}</span>
                  </div>
                </div>
              )}

              <div style={{ margin: '14px 0' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>
                  Reason for Cancellation
                </label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB' }}
                >
                  <option value="Plans changed">Change of travel plans</option>
                  <option value="Booked another vehicle">Booked an alternative vehicle</option>
                  <option value="Trip delayed">Trip delayed / rescheduled</option>
                  <option value="Personal emergency">Personal emergency</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(false)}
                  style={{ background: '#F3F4F6', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                >
                  Keep Reservation
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  disabled={cancelling}
                  style={{ background: '#DC2626', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}
                >
                  {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Extension Request */}
        {extensionModalOpen && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}>
            <div style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              padding: '28px',
              maxWidth: '460px',
              width: '100%',
            }}>
              <h2 id="extension-modal-title" style={{ fontSize: '18px', fontWeight: '800', color: '#111827', margin: '0 0 12px 0' }}>
                Extend Your Rental
              </h2>
              <p style={{ fontSize: '13px', color: '#6B7280', margin: '0 0 16px 0' }}>
                Current return scheduled for {new Date(booking.endAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}.
              </p>

              <form onSubmit={handleRequestExtension}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>
                  New Return Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={newEndAt}
                  min={booking?.endAt ? toLocalDateTimeInput(new Date(booking.endAt)) : undefined}
                  onChange={(e) => {
                    setNewEndAt(e.target.value);
                    setExtensionQuote(null);
                    setExtensionQuoteFor('');
                    setExtensionPaymentError('');
                  }}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', marginBottom: '20px' }}
                />

                <button
                  type="button"
                  disabled={!newEndAt || quotingExtension || extending}
                  onClick={() => void handlePreviewExtension()}
                  style={{ width: '100%', minHeight: '44px', marginBottom: '16px', background: '#FFF7ED', color: '#C2410C', border: '1px solid #FED7AA', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                >
                  {quotingExtension ? 'Checking availability & price…' : 'Calculate Extension Price'}
                </button>

                {extensionQuote && extensionQuoteFor === newEndAt && (
                  <div aria-live="polite" style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '14px', marginBottom: '16px', fontSize: '13px', color: '#475569' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '8px' }}>
                      <span>Additional rental ({extensionQuote.additionalHours} hours)</span>
                      <strong>₹{Number(extensionQuote.additionalAmount).toLocaleString('en-IN')}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '10px' }}>
                      <span>GST (18%)</span>
                      <strong>₹{Number(extensionQuote.taxAmount).toLocaleString('en-IN')}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', borderTop: '1px solid #CBD5E1', paddingTop: '10px', color: '#111827', fontSize: '15px' }}>
                      <strong>Payable now</strong>
                      <strong>₹{Number(extensionQuote.totalAmount).toLocaleString('en-IN')}</strong>
                    </div>
                  </div>
                )}

                {extensionPaymentError && (
                  <p role="alert" style={{ background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA', padding: '10px 12px', borderRadius: '8px', fontSize: '12px', marginBottom: '16px' }}>
                    {extensionPaymentError}
                  </p>
                )}

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    disabled={extending}
                    onClick={() => {
                      setExtensionModalOpen(false);
                      setExtensionQuote(null);
                      setExtensionPaymentError('');
                    }}
                    style={{ background: '#F3F4F6', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={extending || !extensionQuote || extensionQuoteFor !== newEndAt}
                    className="btn-app"
                    style={{ padding: '10px 18px', borderRadius: '8px' }}
                  >
                    {extending ? 'Waiting for payment…' : extensionQuote ? `Pay ₹${Number(extensionQuote.totalAmount).toLocaleString('en-IN')} & Confirm` : 'Pay & Confirm Extension'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Rating & Review */}
        {reviewModalOpen && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}>
            <div style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              padding: '28px',
              maxWidth: '480px',
              width: '100%',
            }}>
              <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#111827', margin: '0 0 8px 0' }}>
                Rate Your Trip with {vehicleName}
              </h2>
              <p style={{ fontSize: '13px', color: '#6B7280', margin: '0 0 16px 0' }}>
                Your review helps other verified CountryDrive renters.
              </p>

              <form onSubmit={handleSubmitReview}>
                {/* Star Picker */}
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                    {[1, 2, 3, 4, 5].map((star) => {
                      const isFilled = star <= (hoverRating || rating);
                      return (
                        <button
                          key={star}
                          type="button"
                          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                          onClick={() => setRating(star)}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', transition: 'transform 0.15s ease' }}
                        >
                          <Star
                            size={30}
                            fill={isFilled ? '#FF7A00' : 'none'}
                            color={isFilled ? '#FF7A00' : '#94A3B8'}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <p style={{ fontSize: '12px', color: '#64748B', margin: '6px 0 0 0', fontWeight: 600 }}>
                    {rating > 0 ? `${rating} / 5 stars selected` : 'Select stars to rate your trip'}
                  </p>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>
                    Review Headline
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Smooth highway driving, pristine condition"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB' }}
                  />
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>
                    Feedback &amp; Comments
                  </label>
                  <textarea
                    rows={3}
                    placeholder="How was the vehicle handover, cleanliness, and driving experience?"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setReviewModalOpen(false)}
                    style={{ background: '#F3F4F6', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                  >
                    Skip
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="btn-app"
                    style={{ padding: '10px 20px', borderRadius: '8px' }}
                  >
                    {submittingReview ? 'Submitting...' : 'Post Review'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
