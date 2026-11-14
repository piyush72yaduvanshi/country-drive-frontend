import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { vehicleService } from '../services/vehicleService';
import { bookingService } from '../services/bookingService';
import { kycService } from '../services/kycService';
import { paymentService } from '../services/paymentService';
import { offerService } from '../services/offerService';
import VehicleImage from '../components/vehicle/VehicleImage';
import {
  ShieldCheck,
  MapPin,
  Calendar,
  Clock,
  ArrowRight,
  AlertCircle,
  CreditCard,
  Lock,
  ChevronLeft,
  FileText,
  Tag,
  Check
} from 'lucide-react';

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const vehicleId = searchParams.get('vehicleId');
  const hours = Number(searchParams.get('hours') || 4);
  const city = searchParams.get('city') || 'Mumbai';
  const startAt = searchParams.get('start') || new Date().toISOString();

  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [eligibility, setEligibility] = useState({ eligible: true, issues: [] });
  const [kycStatus, setKycStatus] = useState(null);

  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const endAt = new Date(new Date(startAt).getTime() + hours * 60 * 60 * 1000).toISOString();

  useEffect(() => {
    if (!isAuthenticated) {
      openAuthModal();
    }
  }, [isAuthenticated, openAuthModal]);

  useEffect(() => {
    async function loadVehicleAndKyc() {
      if (!vehicleId) return;
      try {
        setLoading(true);
        const vData = await vehicleService.getVehicleById(vehicleId);
        setVehicle(vData.vehicle);

        // Check backend KYC eligibility if logged in
        if (isAuthenticated) {
          const [eligibilityResult, kycResult] = await Promise.allSettled([
            kycService.checkEligibility({ vehicleId, startAt, endAt }),
            kycService.getStatus(),
          ]);
          if (eligibilityResult.status === 'fulfilled') {
            setEligibility(eligibilityResult.value);
          } else {
            const error = eligibilityResult.reason;
            console.warn('Backend eligibility check returned:', error?.message);
            setEligibility({ eligible: false, issues: [error?.message || 'Unable to verify KYC eligibility.'] });
          }
          if (kycResult.status === 'fulfilled') setKycStatus(kycResult.value);
        }
      } catch (err) {
        showToast(err.message || 'Error loading vehicle details', 'error');
      } finally {
        setLoading(false);
      }
    }
    loadVehicleAndKyc();
  }, [vehicleId, isAuthenticated, startAt, endAt, showToast]);

  if (loading) {
    return (
      <div className="checkout-loading">
        <div className="spinner"></div>
        <p>Preparing reservation checkout...</p>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="checkout-error">
        <h2>No Vehicle Selected</h2>
        <p>Please choose a vehicle from the catalog to proceed to checkout.</p>
        <Link to="/vehicles" className="btn-app" style={{ display: 'inline-flex', marginTop: '16px' }}>
          Browse Vehicles
        </Link>
      </div>
    );
  }

  const rawQuote = bookingService.calculateFareQuote(
    vehicle.price,
    startAt,
    endAt,
    vehicle.securityDeposit || 3000
  );

  const discountAmount = appliedCoupon?.discountAmount || 0;
  const quote = {
    ...rawQuote,
    discountAmount,
    totalPayable: Math.max(0, rawQuote.totalPayable - discountAmount),
    grandTotal: Math.max(0, rawQuote.grandTotal - discountAmount),
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    if (!isAuthenticated) {
      openAuthModal();
      showToast('Please sign in to apply coupon codes and discounts', 'info');
      return;
    }

    try {
      setValidatingCoupon(true);
      const res = await offerService.validateCoupon({
        code: couponCode,
        vehicleId: vehicle.id,
        planType: 'PAY_AS_YOU_GO',
        subtotal: rawQuote.totalPayable,
      });

      // Backend returns: { valid, coupon: {...}, discountAmount, finalSubtotal }
      const couponData = res.data || res;
      
      if (!couponData || !couponData.valid) {
        throw new Error('Coupon validation failed');
      }

      // Store structured coupon info for discount calculation
      setAppliedCoupon({
        code: couponData.coupon?.code || couponCode.toUpperCase(),
        discountAmount: couponData.discountAmount || 0,
        couponDetails: couponData.coupon || {},
      });
      
      showToast(`Coupon ${couponData.coupon?.code || couponCode.toUpperCase()} applied! Saved ₹${couponData.discountAmount || 0}`, 'success');
    } catch (err) {
      console.error('Coupon validation error:', err);
      showToast(err.message || 'Invalid or expired coupon code', 'error');
      setAppliedCoupon(null);
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
  };

  const isKycVerified = Boolean(
    kycStatus?.isKycVerified ||
    kycStatus?.kycStatus === 'VERIFIED' ||
    user?.isKycVerified ||
    user?.customerProfile?.isKycVerified ||
    user?.kycStatus === 'VERIFIED'
  );
  const isKycPending = !isKycVerified && (
    ['SUBMITTED', 'UNDER_REVIEW'].includes(kycStatus?.kycStatus) ||
    (kycStatus?.kycStatus === 'PENDING' && kycStatus?.checklist?.isFullySubmitted)
  );

  const handleConfirmBooking = async () => {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }

    if (!eligibility.eligible) {
      if (!isKycVerified && !isKycPending) navigate('/kyc');
      showToast(isKycPending ? 'Your KYC is under review. Booking will be available after approval.' : 'Please complete KYC before booking.', 'warning');
      return;
    }

    try {
      setSubmitting(true);
      // 1. Create booking on backend
      const res = await bookingService.createBooking({
        vehicleId: vehicle.id,
        startAt,
        endAt,
        planType: 'PAY_AS_YOU_GO',
        couponCode: appliedCoupon?.code,
      });

      const booking = res.data || res;
      const bookingId = booking.id;

      // 2. Trigger Razorpay order creation
      if (!window.Razorpay) {
        throw new Error('Razorpay SDK not loaded. Please refresh the page and try again.');
      }

      const orderData = await paymentService.createOrder(bookingId);
      // Backend returns { orderId, keyId, amountInPaise, amount, currency, ... }
      // wrapped in successResponse so actual data may be nested under .data
      const order = orderData.data || orderData;
      const razorpayOrderId = order.orderId || order.razorpayOrderId;

      if (!razorpayOrderId) {
        throw new Error('Could not initialize payment gateway. Missing order reference from server. Please try again.');
      }

      const options = {
        key: order.keyId,
        amount: order.amountInPaise || order.amount,
        currency: order.currency || 'INR',
        name: 'CountryDrive Car Rental',
        description: `Trip Booking: ${vehicle.name}`,
        order_id: razorpayOrderId,
        prefill: {
          name: user?.name || '',
          contact: user?.phone || '',
          email: user?.email || '',
        },
        handler: async (paymentResponse) => {
          try {
            await paymentService.verifyPayment({
              bookingId,
              razorpayOrderId: paymentResponse.razorpay_order_id,
              razorpayPaymentId: paymentResponse.razorpay_payment_id,
              razorpaySignature: paymentResponse.razorpay_signature,
            });
            showToast('Payment verified & booking confirmed!', 'success');
            navigate(`/booking-success/${bookingId}`, {
              state: { booking, vehicle, quote, city, paymentVerified: true },
            });
          } catch (vErr) {
            showToast(vErr.message || 'Payment verification failed', 'error');
            navigate(`/my-bookings/${bookingId}`);
          }
        },
        modal: {
          ondismiss: () => {
            showToast('Payment window closed. You can complete payment from My Bookings.', 'info');
            setSubmitting(false);
          },
        },
        theme: { color: '#FF7A00' },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
      return;
    } catch (err) {
      showToast(err.message || 'Failed to complete booking. Please verify details.', 'error');
      if (err.message?.includes('KYC') || err.message?.includes('Licence') || err.code === 'KYC_OR_POLICY_REQUIREMENT_FAILED') {
        navigate('/kyc');
      }
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <div className="checkout-page">
      <div className="section-inner">
        <Link to={`/vehicles/${vehicle.id}`} className="detail-back-link">
          <ChevronLeft size={18} /> Back to Vehicle
        </Link>

        <h1 className="checkout-page-title">Review &amp; Confirm Booking</h1>

        <div className="checkout-grid">
          {/* Left Column: Booking & Verification Checklist */}
          <div className="checkout-main-col">
            {/* Vehicle Summary Card */}
            <div className="checkout-card">
              <h3 className="checkout-card-heading">Vehicle Details</h3>
              <div className="checkout-vehicle-preview">
                <VehicleImage
                  vehicle={vehicle}
                  alt={vehicle.name}
                  className="checkout-vehicle-img"
                />
                <div className="checkout-vehicle-info">
                  <h4>{vehicle.name}</h4>
                  <div className="checkout-vehicle-chips">
                    <span>{vehicle.category?.toUpperCase() || 'CAR'}</span>
                    <span>{vehicle.fuel}</span>
                    <span>{vehicle.transmission}</span>
                    <span>{vehicle.seats} Seats</span>
                  </div>
                  <span className="checkout-rate-text">₹{vehicle.price} / hour</span>
                </div>
              </div>
            </div>

            {/* Rental Schedule & Location */}
            <div className="checkout-card">
              <h3 className="checkout-card-heading">Rental Schedule</h3>
              <div className="checkout-schedule-grid">
                <div className="schedule-item">
                  <div className="schedule-icon-wrap">
                    <Calendar size={18} color="var(--orange-primary)" />
                  </div>
                  <div>
                    <span className="schedule-label">Pickup Time</span>
                    <strong>{new Date(startAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</strong>
                  </div>
                </div>

                <div className="schedule-item">
                  <div className="schedule-icon-wrap">
                    <Clock size={18} color="var(--orange-primary)" />
                  </div>
                  <div>
                    <span className="schedule-label">Return Time ({hours} Hours)</span>
                    <strong>{new Date(endAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</strong>
                  </div>
                </div>

                <div className="schedule-item">
                  <div className="schedule-icon-wrap">
                    <MapPin size={18} color="var(--orange-primary)" />
                  </div>
                  <div>
                    <span className="schedule-label">Pickup &amp; Drop Hub</span>
                    <strong>{city} CountryDrive Verified Station</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* KYC & Identity Check Notice */}
            <div className="checkout-card">
              <div className="kyc-notice-header">
                <div className="kyc-notice-title">
                  <ShieldCheck size={20} color={isKycVerified ? '#10B981' : isKycPending ? '#2563EB' : '#F59E0B'} />
                  <h3>Renter Identity &amp; Driving License Verification</h3>
                </div>
                <span className={`kyc-status-chip ${isKycVerified ? 'status-ok' : isKycPending ? '' : 'status-warn'}`}>
                  {isKycVerified ? (eligibility.eligible ? 'Verified' : 'Verified · Check requirements') : isKycPending ? 'Under review' : 'KYC required'}
                </span>
              </div>

              {isKycVerified ? (
                <div className="kyc-issues-alert" style={{ borderColor: '#A7F3D0', background: '#ECFDF5', color: '#065F46' }}>
                  <ShieldCheck size={18} />
                  <div>
                    <strong>KYC is complete. You do not need to submit it again.</strong>
                    {!eligibility.eligible && <ul>{eligibility.issues.map((issue, index) => <li key={index}>{issue}</li>)}</ul>}
                  </div>
                </div>
              ) : isKycPending ? (
                <div className="kyc-issues-alert" style={{ borderColor: '#BFDBFE', background: '#EFF6FF', color: '#1E40AF' }}>
                  <Clock size={18} />
                  <div>
                    <strong>Your KYC application has been submitted and is under review.</strong>
                    <p style={{ margin: '4px 0 0' }}>Approval is expected soon. You can book as soon as verification is complete.</p>
                  </div>
                </div>
              ) : (
                <div className="kyc-issues-alert">
                  <AlertCircle size={18} />
                  <div>
                    <strong>Please complete KYC before booking.</strong>
                    {eligibility.issues?.length > 0 && <ul>{eligibility.issues.map((issue, index) => <li key={index}>{issue}</li>)}</ul>}
                    {kycStatus?.rejectionReason && <p>{kycStatus.rejectionReason}</p>}
                    <Link to="/kyc" className="btn-app" style={{ display: 'inline-flex', marginTop: 10, textDecoration: 'none' }}>
                      <ShieldCheck size={16} /> Complete KYC
                    </Link>
                  </div>
                </div>
              )}

              <p className="kyc-disclaimer-text">
                Under Zoomcar / MoRTH compliance, a valid Driving License matching the vehicle category is required before vehicle keys are handed over.
              </p>
            </div>
          </div>

          {/* Right Column: Fare Breakdown & Confirmation */}
          <div className="checkout-side-col">
            <div className="checkout-summary-card">
              <h3 className="summary-title">Fare Summary</h3>

              {/* Coupon / Promo Code Input */}
              <div style={{ marginBottom: '18px', paddingBottom: '16px', borderBottom: '1px solid #F3F4F6' }}>
                <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder="Enter Coupon (e.g. DRIVE20)"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    disabled={!!appliedCoupon || validatingCoupon}
                    style={{
                      flexGrow: 1,
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #D1D5DB',
                      fontSize: '13px',
                      fontWeight: '600',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                    }}
                  />
                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      style={{
                        background: '#FEE2E2',
                        border: 'none',
                        color: '#DC2626',
                        padding: '0 14px',
                        borderRadius: '8px',
                        fontSize: '12px',
                        fontWeight: '700',
                        cursor: 'pointer',
                      }}
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={validatingCoupon || !couponCode.trim()}
                      className="btn-app"
                      style={{ padding: '0 16px', borderRadius: '8px', fontSize: '13px' }}
                    >
                      {validatingCoupon ? 'Checking...' : 'Apply'}
                    </button>
                  )}
                </form>
                {appliedCoupon && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px', color: '#10B981', fontSize: '12px', fontWeight: '600' }}>
                    <Check size={14} />
                    <span>Coupon {appliedCoupon.code} applied (-₹{quote.discountAmount})</span>
                  </div>
                )}
              </div>

              <div className="fare-rows">
                <div className="fare-row">
                  <span>Base Rental ({hours} hrs @ ₹{quote.hourlyRate})</span>
                  <span>₹{quote.baseRentalAmount}</span>
                </div>
                {quote.discountAmount > 0 && (
                  <div className="fare-row" style={{ color: '#10B981', fontWeight: '600' }}>
                    <span>Promo Discount ({appliedCoupon?.code})</span>
                    <span>-₹{quote.discountAmount}</span>
                  </div>
                )}
                <div className="fare-row">
                  <span>Platform Facilitation Fee</span>
                  <span>₹{quote.platformFee}</span>
                </div>
                <div className="fare-row">
                  <span>Goods &amp; Services Tax (GST 18%)</span>
                  <span>₹{quote.taxAmount}</span>
                </div>
                <div className="fare-row fare-deposit">
                  <span>Refundable Security Deposit</span>
                  <span>₹{quote.securityDeposit}</span>
                </div>
              </div>

              <div className="fare-divider"></div>

              <div className="fare-total-box">
                <div>
                  <span className="total-label">Grand Total Amount</span>
                  <span className="total-sub">(Inclusive of all taxes &amp; deposit)</span>
                </div>
                <span className="total-price">₹{quote.grandTotal}</span>
              </div>

              <button
                type="button"
                className="btn-confirm-checkout"
                disabled={submitting || !eligibility.eligible}
                onClick={handleConfirmBooking}
                title={!eligibility.eligible ? (isKycPending ? 'Your KYC is under review' : 'Complete KYC and booking requirements to continue') : undefined}
              >
                {submitting ? (
                  <span>Processing Reservation...</span>
                ) : (
                  <>
                    {isKycPending ? <Clock size={18} /> : <CreditCard size={18} />}
                    <span>{isKycPending ? 'Waiting for KYC Approval' : eligibility.eligible ? 'Confirm & Reserve Ride' : 'Complete KYC to Book'}</span>
                  </>
                )}
              </button>

              <div className="checkout-trust-badges">
                <div className="trust-item">
                  <Lock size={14} color="#10B981" />
                  <span>256-bit Encrypted Checkout</span>
                </div>
                <div className="trust-item">
                  <FileText size={14} color="#10B981" />
                  <span>Official GST Tax Invoice Provided</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
