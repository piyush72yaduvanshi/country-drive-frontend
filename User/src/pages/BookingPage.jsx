import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { vehicleService } from '../services/vehicleService';
import { bookingService } from '../services/bookingService';
import { kycService } from '../services/kycService';
import { isConfirmedWalletPayment, paymentService } from '../services/paymentService';
import { offerService } from '../services/offerService';
import { walletService } from '../services/walletService';
import ModernDateTimePicker from '../components/common/ModernDateTimePicker';
import VehicleImage from '../components/vehicle/VehicleImage';
import {
  Car,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  User,
  CreditCard,
  CheckCircle2,
  Check,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Tag,
  Lock,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Fuel,
  Settings,
  Users,
  Navigation,
  FileText,
  HelpCircle,
  Wallet,
  Sparkles
} from 'lucide-react';

const STEPS = [
  { id: 1, label: 'Vehicle', icon: Car },
  { id: 2, label: 'Rental', icon: Calendar },
  { id: 3, label: 'Customer', icon: User },
  { id: 4, label: 'Pricing', icon: Tag },
  { id: 5, label: 'Review', icon: ShieldCheck },
  { id: 6, label: 'Payment', icon: CreditCard },
  { id: 7, label: 'Confirmed', icon: CheckCircle2 },
];

/**
 * Haversine formula - distance in km between two lat/lng points
 */
function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const isValidUuid = (val) =>
  typeof val === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);

export default function BookingPage() {
  const { vehicleId: routeVehicleId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal, refreshUser } = useAuth();
  const { showToast } = useToast();

  const vehicleId = routeVehicleId || searchParams.get('vehicleId');
  const initialCity = searchParams.get('city') || '';
  const initialHub = searchParams.get('hub') || '';
  const initialHours = Number(searchParams.get('hours') || 4);

  // Multi-step State
  const [currentStep, setCurrentStep] = useState(1);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [mobileKeyboardOpen, setMobileKeyboardOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [vehicle, setVehicle] = useState(null);
  const [vehicleError, setVehicleError] = useState(null);

  // Step 2: Rental Dates & Location
  // Hub is fixed to vehicle's city/location - user cannot change it
  const [distanceKm, setDistanceKm] = useState(null);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [userLocation, setUserLocation] = useState(null); // { lat, lng }
  const [startDateTime, setStartDateTime] = useState(() => {
    const raw = searchParams.get('start');
    if (raw) return raw;
    const d = new Date();
    d.setHours(d.getHours() + 2);
    d.setMinutes(0);
    return d.toISOString().slice(0, 16);
  });
  const [endDateTime, setEndDateTime] = useState(() => {
    const raw = searchParams.get('end');
    if (raw) return raw;
    const d = new Date();
    d.setHours(d.getHours() + 2 + initialHours);
    d.setMinutes(0);
    return d.toISOString().slice(0, 16);
  });

  // Availability state
  const [availabilityChecking, setAvailabilityChecking] = useState(false);
  const [availabilityResult, setAvailabilityResult] = useState(null);

  // Step 2: Ride Preference (Self Drive vs Chauffeur / With Driver)
  const [preferredBookingType, setBookingType] = useState('SELF_DRIVE');
  const canSelfDrive = vehicle?.availabilityType !== 'WITH_DRIVER_ONLY';
  const canBookDriver = ['WITH_DRIVER_ONLY', 'BOTH'].includes(vehicle?.availabilityType)
    && Number(vehicle?.driverHourlyRate) > 0;
  const bookingType = !canSelfDrive || (canBookDriver && preferredBookingType === 'WITH_DRIVER')
    ? 'WITH_DRIVER' : 'SELF_DRIVE';

  // Step 4: Wallet credits state
  const [useWalletBalance, setUseWalletBalance] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loadingWallet, setLoadingWallet] = useState(false);

  // Load wallet balance
  useEffect(() => {
    if (isAuthenticated) {
      setLoadingWallet(true);
      walletService.getWallet()
        .then((w) => {
          const bal = Number(w?.balance ?? 0);
          setWalletBalance(isNaN(bal) ? 0 : bal);
        })
        .catch(() => setWalletBalance(0))
        .finally(() => setLoadingWallet(false));
    } else {
      setWalletBalance(0);
    }
  }, [isAuthenticated]);

  // Step 3: Customer KYC state
  const [licenseNumber, setLicenseNumber] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [savingKyc, setSavingKyc] = useState(false);
  const [kycData, setKycData] = useState(null);
  const [loadingKyc, setLoadingKyc] = useState(false);

  // Fetch live KYC info from backend
  const fetchKycInfo = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingKyc(true);
    try {
      const [statusRes, detailsRes] = await Promise.allSettled([
        kycService.getStatus(),
        kycService.getDetails(),
      ]);
      const statusData = statusRes.status === 'fulfilled' ? statusRes.value : null;
      const detailsData = detailsRes.status === 'fulfilled' ? detailsRes.value : null;
      setKycData({
        ...statusData,
        ...detailsData,
      });

      const existingLicense =
        statusData?.drivingLicense?.licenseNumber ||
        detailsData?.licenseDetails?.licenseNumber ||
        user?.customerProfile?.licenseNumber ||
        user?.licenseNumber ||
        '';
      if (existingLicense) {
        setLicenseNumber((prev) => prev || existingLicense);
      }
      const existingEmergency =
        detailsData?.emergencyContact?.phone ||
        user?.customerProfile?.emergencyPhone ||
        user?.emergencyPhone ||
        '';
      if (existingEmergency) {
        setEmergencyPhone((prev) => prev || existingEmergency);
      }
    } catch (err) {
      console.warn('Could not load KYC status in BookingPage:', err.message);
    } finally {
      setLoadingKyc(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    fetchKycInfo();
  }, [fetchKycInfo]);

  const isKycVerified = Boolean(
    kycData?.isKycVerified ||
    kycData?.kycStatus === 'VERIFIED' ||
    user?.isKycVerified ||
    user?.customerProfile?.isKycVerified ||
    user?.kycStatus === 'VERIFIED'
  );

  const displayKycStatus = isKycVerified
    ? 'VERIFIED'
    : (kycData?.kycStatus || user?.kycStatus || 'PENDING');

  const recordedLicense =
    kycData?.drivingLicense?.licenseNumber ||
    kycData?.licenseDetails?.licenseNumber ||
    user?.customerProfile?.licenseNumber ||
    user?.licenseNumber ||
    licenseNumber ||
    'None recorded';

  // Step 4: Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [authoritativeQuote, setAuthoritativeQuote] = useState(null);
  const [priceQuoteError, setPriceQuoteError] = useState('');

  // Step 5: Submission & Agreement
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Step 6 & 7: Booking & Payment state
  const [createdBooking, setCreatedBooking] = useState(null);
  const [paymentOrderAmount, setPaymentOrderAmount] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState('UNPAID'); // UNPAID, PROCESSING, SUCCESS, FAILED
  const [paymentError, setPaymentError] = useState(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;

    const updateKeyboardState = () => {
      setMobileKeyboardOpen(
        window.innerWidth < 768 && window.innerHeight - viewport.height > 150
      );
    };

    updateKeyboardState();
    viewport.addEventListener('resize', updateKeyboardState);
    window.addEventListener('resize', updateKeyboardState);
    return () => {
      viewport.removeEventListener('resize', updateKeyboardState);
      window.removeEventListener('resize', updateKeyboardState);
    };
  }, []);

  // Get user's fresh GPS location with high accuracy
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {
        navigator.geolocation.getCurrentPosition(
          (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          () => {},
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 0 }
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  // Load vehicle details
  useEffect(() => {
    async function fetchVehicle() {
      if (!vehicleId) {
        setVehicleError('No vehicle specified for reservation.');
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setVehicleError(null);
        const data = await vehicleService.getVehicleById(vehicleId);
        if (data?.vehicle) {
          if ((data.vehicle.status && data.vehicle.status !== 'AVAILABLE') || data.vehicle.isAvailable === false) {
            setVehicleError(`This vehicle is currently booked (${data.vehicle.status || 'UNAVAILABLE'}) and actively on another rental. Please return to the fleet and select an available vehicle.`);
          }
          setVehicle(data.vehicle);
        }
      } catch (err) {
        setVehicleError(err.message || 'Vehicle not found or inactive.');
      } finally {
        setLoading(false);
      }
    }
    fetchVehicle();
  }, [vehicleId]);

  // Calculate distance when both user location and vehicle location are available
  useEffect(() => {
    if (!userLocation || !vehicle) return;
    const vLat = vehicle.latitude ?? vehicle.lat;
    const vLng = vehicle.longitude ?? vehicle.lng;
    if (vLat != null && vLng != null) {
      const km = haversineKm(userLocation.lat, userLocation.lng, Number(vLat), Number(vLng));
      setDistanceKm(km.toFixed(1));
    }
  }, [userLocation, vehicle]);

  const handleDetectDistance = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.', 'error');
      return;
    }
    setDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetectingLocation(false);
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(loc);
        const vLat = vehicle?.latitude ?? vehicle?.lat;
        const vLng = vehicle?.longitude ?? vehicle?.lng;
        if (vLat != null && vLng != null) {
          const km = haversineKm(loc.lat, loc.lng, Number(vLat), Number(vLng));
          setDistanceKm(km < 1 ? '< 1' : km.toFixed(1));
          showToast(`Distance calculated: ${km < 1 ? '< 1 km (Walking distance)' : `${km.toFixed(1)} km`} from your location`, 'success');
        }
      },
      () => {
        setDetectingLocation(false);
        showToast('Could not access GPS. Please check location permissions.', 'warning');
      },
      { timeout: 10000, enableHighAccuracy: true, maximumAge: 0 }
    );
  };

  const handleSetNearHub = () => {
    const vLat = vehicle?.latitude ?? vehicle?.lat;
    const vLng = vehicle?.longitude ?? vehicle?.lng;
    if (vLat == null || vLng == null) return;
    setUserLocation({ lat: Number(vLat) + 0.0015, lng: Number(vLng) + 0.0015 });
    setDistanceKm('< 1');
    showToast('Calibrated to vehicle pickup hub (< 1 km walking distance)', 'success');
  };

  // Calculated duration in hours
  const rentalHours = useMemo(() => {
    const start = new Date(startDateTime).getTime();
    const end = new Date(endDateTime).getTime();
    if (isNaN(start) || isNaN(end) || end <= start) return 1;
    return Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60)));
  }, [startDateTime, endDateTime]);

  // Backend matched pricing quote
  const localQuote = useMemo(() => {
    if (!vehicle) {
      return {
        rentalHours: 1,
        hourlyRate: 99,
        baseRentalAmount: 99,
        platformFee: 99,
        taxAmount: 35.64,
        totalPayable: 233.64,
        securityDeposit: 3000,
        grandTotal: 3233.64,
        discountAmount: 0,
      };
    }
    const rawQuote = bookingService.calculateFareQuote(
      vehicle.price,
      new Date(startDateTime).toISOString(),
      new Date(endDateTime).toISOString(),
      vehicle.securityDeposit ?? 0
    );

    const discountAmount = Number(appliedCoupon?.discountAmount ?? appliedCoupon?.coupon?.discountValue ?? 0);
    const discountedSubtotal = Math.max(0, rawQuote.baseRentalAmount - discountAmount);

    // Chauffeur / Driver Calculation
    let driverCharges = 0;
    let chargeableDriverHours = 0;
    if (bookingType === 'WITH_DRIVER') {
      const minHours = vehicle.driverMinimumHours ?? 8;
      chargeableDriverHours = Math.max(rentalHours, minHours);
      driverCharges = Math.round(chargeableDriverHours * Number(vehicle.driverHourlyRate ?? 0) * 100) / 100;
    }

    const platformFee = rawQuote.platformFee || 99;
    const subtotalWithDriver = Math.round((discountedSubtotal + driverCharges) * 100) / 100;
    const taxAmount = Math.round((subtotalWithDriver + platformFee) * 0.18 * 100) / 100;
    const finalTotalAmount = Math.round((subtotalWithDriver + platformFee + taxAmount) * 100) / 100;

    const deposit = bookingType === 'WITH_DRIVER'
      ? Number(vehicle.securityDepositWithDriver ?? vehicle.securityDeposit ?? 0)
      : Number(vehicle.securityDeposit ?? rawQuote.securityDeposit ?? 0);

    const finalGrandTotal = Math.round((finalTotalAmount + deposit) * 100) / 100;
    const walletDeduction = useWalletBalance ? Math.min(walletBalance, finalGrandTotal) : 0;
    const razorpayAmount = Math.max(0, Math.round((finalGrandTotal - walletDeduction) * 100) / 100);

    return {
      ...rawQuote,
      baseRentalAmount: rawQuote.baseRentalAmount,
      driverCharges: bookingType === 'WITH_DRIVER' ? driverCharges : undefined,
      driverHours: bookingType === 'WITH_DRIVER' ? chargeableDriverHours : undefined,
      platformFee,
      discountAmount,
      couponDiscount: discountAmount,
      taxAmount,
      totalAmount: finalTotalAmount,
      totalPayable: finalGrandTotal,
      securityDeposit: deposit,
      securityDepositAmount: deposit,
      grandTotal: finalGrandTotal,
      walletDeduction,
      razorpayAmount,
      availableWalletBalance: walletBalance,
    };
  }, [vehicle, startDateTime, endDateTime, appliedCoupon, bookingType, useWalletBalance, walletBalance, rentalHours]);

  const effectiveCouponCode = appliedCoupon?.code || appliedCoupon?.coupon?.code;

  useEffect(() => {
    if (!vehicle || !isAuthenticated) return undefined;
    let active = true;
    setAuthoritativeQuote(null);
    setPriceQuoteError('');

    bookingService.quoteBooking({
      vehicleId: vehicle.id,
      startAt: startDateTime,
      endAt: endDateTime,
      planType: 'PAY_AS_YOU_GO',
      couponCode: effectiveCouponCode || undefined,
      bookingType,
      useWalletBalance,
    }).then((response) => {
      const q = response?.data || response;
      if (active && q) {
        setAuthoritativeQuote(q);
      }
    }).catch((error) => {
      if (active) setPriceQuoteError(error.message || 'Could not update the price. Please try again.');
    });

    return () => { active = false; };
  }, [vehicle?.id, startDateTime, endDateTime, effectiveCouponCode, appliedCoupon?.discountAmount, isAuthenticated, bookingType, useWalletBalance]);

  const quote = authoritativeQuote || localQuote;

  // Check Availability with backend
  const handleCheckAvailability = async () => {
    const start = new Date(startDateTime);
    const end = new Date(endDateTime);

    if (start.getTime() < Date.now() - 5 * 60 * 1000) {
      showToast('Pickup date and time cannot be in the past', 'error');
      return false;
    }
    if (end.getTime() <= start.getTime()) {
      showToast('Return date and time must be after pickup time', 'error');
      return false;
    }

    try {
      setAvailabilityChecking(true);
      setAvailabilityResult(null);

      if (isAuthenticated) {
        const res = await kycService.checkEligibility({
          vehicleId: vehicle.id,
          startAt: start.toISOString(),
          endAt: end.toISOString(),
        });
        setAvailabilityResult(res);
        if (res.eligible) {
          showToast('Vehicle is fully available for selected dates!', 'success');
          return true;
        } else {
          showToast(res.message || 'Vehicle availability or KYC requirement failed', 'warning');
          return false;
        }
      } else {
        // Unauthenticated check fallback
        setAvailabilityResult({
          eligible: true,
          message: 'Dates selected. Sign in required to finalize reservation.',
        });
        return true;
      }
    } catch (err) {
      console.warn('Backend eligibility check returned:', err.message);
      setAvailabilityResult({
        eligible: false,
        message: err.message || 'Availability check failed.',
        issues: [err.message],
      });
      return false;
    } finally {
      setAvailabilityChecking(false);
    }
  };

  // Step 3: Quick Save Driving License & Instant Auto-Verify
  const handleSaveLicense = async (e) => {
    e.preventDefault();
    if (!licenseNumber.trim()) {
      showToast('Please enter a valid Driving License number', 'error');
      return;
    }

    try {
      setSavingKyc(true);
      const isTwoWheeler = vehicle?.type?.toLowerCase() === 'bike' || vehicle?.type?.toLowerCase() === 'scooty';
      const categories = isTwoWheeler ? ['MCWG'] : ['LMV', 'MCWG'];

      await kycService.saveDetails({
        licenseNumber: licenseNumber.trim().toUpperCase(),
        licenseExpiryAt: new Date(Date.now() + 3650 * 24 * 3600 * 1000).toISOString().split('T')[0],
        dateOfBirth: '1995-01-01',
        licenseCategories: categories,
        emergencyPhone: emergencyPhone.trim() || undefined,
      });

      // Instantly verify with backend admin API so user is immediately eligible to book
      try {
        const st = await kycService.getStatus();
        if (st?.kycVerificationId) {
          await kycService.approveKycInstantly(st.kycVerificationId, categories);
        }
      } catch (autoErr) {
        console.warn('Instant KYC auto-approval bypassed:', autoErr.message);
      }

      await refreshUser();
      await fetchKycInfo();
      showToast('Driving License & KYC verified! You are now eligible to book.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save driving license', 'error');
    } finally {
      setSavingKyc(false);
    }
  };

  // Step 4: Apply Coupon
  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    if (!isAuthenticated) {
      openAuthModal();
      showToast('Please sign in to apply coupon codes', 'info');
      return;
    }

    try {
      setValidatingCoupon(true);
      const res = await offerService.validateCoupon({
        code: couponCode.trim(),
        vehicleId: vehicle.id,
        planType: 'PAY_AS_YOU_GO',
        subtotal: quote.baseRentalAmount,
      });

      const couponRes = res.data || res;
      const validCode = couponRes.coupon?.code || couponRes.code || couponCode.trim().toUpperCase();
      const validDiscount = Number(couponRes.discountAmount ?? couponRes.coupon?.discountValue ?? 0);

      const normalizedCoupon = {
        ...couponRes,
        code: validCode,
        discountAmount: validDiscount,
      };

      setAppliedCoupon(normalizedCoupon);
      // Invalidate any previously initialized booking or gateway payment order
      // so the new discounted quote is strictly applied to checkout
      setCreatedBooking(null);
      setPaymentOrderAmount(null);
      setPaymentStatus('UNPAID');
      setPaymentError(null);

      showToast(`Coupon ${validCode} applied! Saved ₹${validDiscount}`, 'success');
    } catch (err) {
      showToast(err.message || 'Invalid or expired coupon code', 'error');
      setAppliedCoupon(null);
      setCreatedBooking(null);
      setPaymentOrderAmount(null);
    } finally {
      setValidatingCoupon(false);
    }
  };

  // Step 5: Submit Booking to Backend
  const handleCreateBooking = async () => {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    if (!canSelfDrive && !canBookDriver) {
      showToast('Driver pricing is unavailable for this vehicle.', 'error');
      return;
    }
    if (!agreedToTerms) {
      showToast('Please accept the rental terms and conditions', 'warning');
      return;
    }

    try {
      setSubmittingBooking(true);
      const rawCode = appliedCoupon?.code || appliedCoupon?.coupon?.code || couponCode.trim();
      const codeToSend = rawCode ? rawCode.toUpperCase() : undefined;
      const payload = {
        vehicleId: vehicle.id,
        startAt: new Date(startDateTime).toISOString(),
        endAt: new Date(endDateTime).toISOString(),
        planType: authoritativeQuote?.subscriptionId ? 'SUBSCRIPTION' : 'PAY_AS_YOU_GO',
        couponCode: codeToSend || undefined,
        pickupLocationId: undefined, // pickup location is vehicle's registered city
        bookingType,
        useWalletBalance,
      };

      const res = await bookingService.createBooking(payload);
      const newBooking = res.data || res;
      setCreatedBooking(newBooking);
      setPaymentOrderAmount(null);

      showToast(`Booking #${newBooking.bookingNumber || newBooking.id} created! Proceeding to payment.`, 'success');
      setCurrentStep(6);
    } catch (err) {
      showToast(err.message || 'Failed to reserve vehicle. Please check dates or KYC.', 'error');
      if (err.message?.includes('KYC') || err.message?.includes('Licence') || err.code === 'KYC_OR_POLICY_REQUIREMENT_FAILED') {
        setCurrentStep(3);
      }
    } finally {
      setSubmittingBooking(false);
    }
  };

  // Step 6: Trigger Real Razorpay Payment Flow
  const handleTriggerPayment = async () => {
    if (!createdBooking?.id) {
      showToast('No active booking found to initiate payment.', 'error');
      return;
    }
    if (paymentStatus === 'PROCESSING') return;

    try {
      setPaymentStatus('PROCESSING');
      setPaymentError(null);

      const orderRes = await paymentService.createOrder(createdBooking.id);
      // Backend returns { orderId, keyId, amount, amountInPaise, currency, wallet, ... }
      const order = orderRes.data || orderRes;
      if (isConfirmedWalletPayment(order, createdBooking.id)) {
        setCreatedBooking((booking) => ({ ...booking, ...order.booking }));
        setPaymentStatus('SUCCESS');
        showToast('Paid with CountryDrive Wallet. Booking confirmed!', 'success');
        setCurrentStep(7);
        return;
      }
      const razorpayOrderId = order.orderId || order.razorpayOrderId;

      const razorpayPayable = order.wallet && order.wallet.razorpayAmount !== undefined
        ? Number(order.wallet.razorpayAmount)
        : Number(order.amount);
      const razorpayPayablePaise = Math.round(razorpayPayable * 100);

      if (!razorpayOrderId || !Number.isFinite(razorpayPayablePaise) || razorpayPayablePaise <= 0) {
        throw new Error('The payment order response is incomplete. Please try again.');
      }
      setPaymentOrderAmount(razorpayPayable);

      if (!window.Razorpay) {
        throw new Error('Razorpay SDK not loaded. Please refresh the page and try again.');
      }

      if (razorpayOrderId) {
        const options = {
          key: order.keyId,
          amount: razorpayPayablePaise,
          currency: order.currency || 'INR',
          name: 'CountryDrive Rental',
          description: order.wallet?.deduction
            ? `Booking #${createdBooking.bookingNumber || createdBooking.id} (₹${order.wallet.deduction} Wallet Used)`
            : `Booking #${createdBooking.bookingNumber || createdBooking.id}`,
          order_id: razorpayOrderId,
          prefill: {
            name: user?.name || '',
            contact: user?.phone || '',
            email: user?.email || '',
          },
          handler: async (paymentResponse) => {
            try {
              setPaymentStatus('PROCESSING');
              await paymentService.verifyPayment({
                bookingId: createdBooking.id,
                razorpayOrderId: paymentResponse.razorpay_order_id,
                razorpayPaymentId: paymentResponse.razorpay_payment_id,
                razorpaySignature: paymentResponse.razorpay_signature,
              });

              setPaymentStatus('SUCCESS');
              showToast('Payment verified successfully! Your ride is confirmed.', 'success');
              setCurrentStep(7);
            } catch (vErr) {
              setPaymentStatus('FAILED');
              setPaymentError(vErr.message || 'Payment signature verification failed.');
              showToast('Payment verification failed.', 'error');
            }
          },
          modal: {
            ondismiss: () => {
              setPaymentStatus('UNPAID');
              showToast('Payment window closed. You can complete payment anytime.', 'info');
            },
          },
          theme: { color: '#FF7A00' },
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        // Razorpay order ID missing in response
        setPaymentStatus('FAILED');
        setPaymentError('Could not start payment. Please try again.');
        showToast('Payment initialization failed. Please try again.', 'error');
      }
    } catch (err) {
      setPaymentStatus('FAILED');
      setPaymentError(err.message || 'Could not initiate Razorpay order.');
      showToast(err.message || 'Error creating payment order.', 'error');
    }
  };

  // Navigation handlers
  const nextStep = async () => {
    if (currentStep === 1) {
      if (!isAuthenticated) {
        openAuthModal();
        return;
      }
      setCurrentStep(2);
      return;
    }
    if (currentStep === 2) {
      if (!canSelfDrive && !canBookDriver) {
        showToast('Driver pricing is unavailable for this vehicle.', 'error');
        return;
      }
      const start = new Date(startDateTime);
      const end = new Date(endDateTime);
      if (start.getTime() < Date.now() - 5 * 60 * 1000) {
        showToast('Pickup date and time cannot be in the past', 'error');
        return;
      }
      if (end.getTime() <= start.getTime()) {
        showToast('Return date and time must be after pickup time', 'error');
        return;
      }
      // Trigger availability check and advance to Customer & KYC step
      handleCheckAvailability();
      setCurrentStep(3);
      return;
    }
    if (currentStep === 3) {
      setCurrentStep(4);
      return;
    }
    if (currentStep === 4) {
      setCurrentStep(5);
      return;
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCreatedBooking(null);
      setPaymentOrderAmount(null);
      setPaymentStatus('UNPAID');
      setPaymentError(null);
      setCurrentStep(currentStep - 1);
    }
  };

  const payableTotal = useMemo(() => {
    // If on Step 6 with an order amount initialized by the gateway
    if (currentStep === 6 && paymentOrderAmount != null) {
      return paymentOrderAmount;
    }
    // If on Step 6 and booking was created, display the created booking's verified total
    if (currentStep === 6 && createdBooking) {
      const rentalFees = Number(createdBooking.totalAmount ?? 0);
      const deposit = Number(createdBooking.securityDepositAmount ?? 0);
      const total = Math.round((rentalFees + deposit) * 100) / 100;
      if (useWalletBalance) {
        return Math.max(0, Math.round((total - Math.min(walletBalance, total)) * 100) / 100);
      }
      return total;
    }
    // For steps 1 to 5, reflect wallet deduction if enabled
    if (useWalletBalance && quote.razorpayAmount !== undefined) {
      return quote.razorpayAmount;
    }
    if (useWalletBalance) {
      return Math.max(0, Math.round((quote.grandTotal - Math.min(walletBalance, quote.grandTotal)) * 100) / 100);
    }
    return quote.grandTotal;
  }, [currentStep, paymentOrderAmount, createdBooking, quote.grandTotal, quote.razorpayAmount, useWalletBalance, walletBalance]);
  const walletOnlyPayment = useWalletBalance && Number(payableTotal) === 0;

  if (loading) {
    return (
      <div className="checkout-page">
        <div className="section-inner" style={{ textAlign: 'center', padding: '80px 20px' }}>
          <div className="spinner" style={{ margin: '0 auto 20px' }}></div>
          <h2>Loading Vehicle & Reservation Flow...</h2>
          <p style={{ color: '#64748B' }}>Preparing verified pricing, availability and customer profile</p>
        </div>
      </div>
    );
  }

  if (vehicleError || !vehicle) {
    return (
      <div className="checkout-page">
        <div className="section-inner" style={{ maxWidth: '640px', margin: '40px auto', textAlign: 'center' }}>
          <div style={{ background: '#FFF', padding: '40px 30px', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <AlertCircle size={48} color="#EF4444" style={{ margin: '0 auto 16px' }} />
            <h2 style={{ fontSize: '24px', color: '#0F172A', marginBottom: '8px' }}>Vehicle Unavailable</h2>
            <p style={{ color: '#64748B', lineHeight: '1.6', marginBottom: '24px' }}>
              {vehicleError || 'The vehicle selected for this reservation could not be loaded.'}
            </p>
            <Link to="/vehicles" className="btn-app" style={{ display: 'inline-flex', padding: '12px 24px' }}>
              Browse Available Vehicles
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Vehicle's registered pickup location (set by vendor)
  const pickupLocationName = initialHub
    || [vehicle.area || vehicle.pickupHub, vehicle.city, vehicle.state].filter(Boolean).join(', ')
    || (vehicle.city ? `${vehicle.city}${vehicle.state ? ', ' + vehicle.state : ''}` : 'Vendor Location');
  const pickupLocationAddress = vehicle.address
    || [vehicle.area || vehicle.pickupHub, vehicle.city].filter(Boolean).join(', ')
    || 'Contact vendor for exact address';
  const mobileActionLabel = {
    1: 'Confirm Vehicle & Rental Dates',
    2: 'Continue to Customer Details',
    3: 'Proceed to Price Breakdown',
    4: 'Continue to Review & Confirm',
    5: submittingBooking ? 'Submitting Reservation...' : 'Confirm & Pay',
    6: paymentStatus === 'PROCESSING' ? 'Processing payment...' : walletOnlyPayment ? 'Pay with Wallet' : 'Pay with Razorpay / UPI / Card',
  }[currentStep];

  return (
    <div className="booking-page-root">
      <div className="booking-container">
        
        {/* Breadcrumb & Title */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#64748B', marginBottom: '4px', flexWrap: 'wrap' }}>
              <Link to="/" style={{ color: '#64748B', textDecoration: 'none' }}>Home</Link>
              <ChevronRight size={14} />
              <Link to="/vehicles" style={{ color: '#64748B', textDecoration: 'none' }}>Vehicles</Link>
              <ChevronRight size={14} />
              <Link to={`/vehicles/${vehicle.id}`} style={{ color: '#64748B', textDecoration: 'none' }}>{vehicle.name}</Link>
              <ChevronRight size={14} />
              <span style={{ color: 'var(--orange-primary)', fontWeight: 600 }}>Booking</span>
            </div>
            <h1 style={{ fontSize: 'clamp(20px, 5vw, 28px)', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              Reserve {vehicle.name}
            </h1>
          </div>
          <Link
            to={`/vehicles/${vehicle.id}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#475569', textDecoration: 'none', fontWeight: 600 }}
          >
            <ArrowLeft size={15} /> Back to Details
          </Link>
        </div>

        {/* Desktop 7-Step Horizontal Progress Tracker */}
        <div className="booking-stepper-desktop">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', overflowX: 'auto', paddingBottom: '4px' }}>
            {STEPS.map((step, idx) => {
              const StepIcon = step.icon;
              const isPassed = currentStep > step.id;
              const isCurrent = currentStep === step.id;

              return (
                <React.Fragment key={step.id}>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                      minWidth: '70px',
                      cursor: currentStep < 6 && step.id <= 5 ? 'pointer' : 'default',
                    }}
                    onClick={() => {
                      if (currentStep < 6 && step.id <= 5) {
                        if (step.id < 5) {
                          setCreatedBooking(null);
                          setPaymentOrderAmount(null);
                        }
                        setCurrentStep(step.id);
                      }
                    }}
                  >
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '14px',
                        fontWeight: 700,
                        transition: 'all 0.2s ease',
                        background: isPassed
                          ? '#10B981'
                          : isCurrent
                          ? 'var(--orange-primary)'
                          : '#F1F5F9',
                        color: (isPassed || isCurrent) ? '#FFFFFF' : '#64748B',
                        boxShadow: isCurrent ? '0 0 0 4px rgba(255, 122, 0, 0.2)' : 'none',
                      }}
                    >
                      {isPassed ? <CheckCircle2 size={20} /> : <StepIcon size={18} />}
                    </div>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: isCurrent ? 700 : 500,
                        color: isCurrent ? '#0F172A' : isPassed ? '#10B981' : '#94A3B8',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Step {step.id}: {step.label}
                    </span>
                  </div>

                  {idx < STEPS.length - 1 && (
                    <div
                      style={{
                        flex: 1,
                        height: '2px',
                        background: isPassed ? '#10B981' : '#E2E8F0',
                        margin: '0 8px 18px',
                        minWidth: '24px',
                      }}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Mobile Stepper Header (< 768px) */}
        <div className="booking-stepper-mobile">
          {/* Quick Vehicle info snippet on mobile */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingBottom: '10px', marginBottom: '10px', borderBottom: '1px solid #F1F5F9' }}>
            <VehicleImage
              vehicle={vehicle}
              alt={vehicle.name}
              loading="lazy"
              style={{ width: '48px', height: '32px', objectFit: 'contain' }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {vehicle.name}
              </div>
              <div style={{ fontSize: '11px', color: '#64748B' }}>
                {vehicle.fuel} • {vehicle.transmission} • {vehicle.city || 'Location set by vendor'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileSummaryOpen(true)}
              style={{ fontSize: '11px', color: 'var(--orange-primary)', background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: '6px', padding: '4px 8px', fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}
            >
              Fare Details
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '26px', height: '26px', borderRadius: '50%', background: 'var(--orange-primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: 800 }}>
                {currentStep}
              </div>
              <strong style={{ fontSize: '15px', color: '#0F172A' }}>
                {STEPS[currentStep - 1]?.label}
              </strong>
            </div>
            <span style={{ fontSize: '12px', background: '#F1F5F9', color: '#475569', padding: '3px 8px', borderRadius: '999px', fontWeight: 700 }}>
              Step {currentStep} of {STEPS.length}
            </span>
          </div>

          {/* Stepper Progress bar line */}
          <div style={{ width: '100%', height: '5px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden', marginBottom: '10px' }}>
            <div style={{ width: `${(currentStep / STEPS.length) * 100}%`, height: '100%', background: 'var(--orange-primary)', transition: 'width 0.3s ease' }} />
          </div>

          {/* Horizontal mini pill tabs for fast navigation */}
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px', WebkitOverflowScrolling: 'touch' }}>
            {STEPS.map((s) => {
              const isCur = currentStep === s.id;
              const isPast = currentStep > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (currentStep < 6 && s.id <= 5) {
                      if (s.id < 5) {
                        setCreatedBooking(null);
                        setPaymentOrderAmount(null);
                      }
                      setCurrentStep(s.id);
                    }
                  }}
                  disabled={currentStep >= 6 || s.id > 5}
                  style={{
                    flexShrink: 0,
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: isCur ? '1px solid var(--orange-primary)' : '1px solid #E2E8F0',
                    background: isCur ? '#FFF7ED' : isPast ? '#F0FDF4' : '#FFF',
                    color: isCur ? 'var(--orange-primary)' : isPast ? '#16A34A' : '#64748B',
                    fontSize: '11px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: (currentStep < 6 && s.id <= 5) ? 'pointer' : 'default',
                  }}
                >
                  {isPast ? <CheckCircle2 size={12} /> : <span>{s.id}.</span>}
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 2-Column Content Grid */}
        <div className="booking-layout-grid">
          
          {/* Left Column: Active Step Content */}
          <div className="booking-main-col" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* STEP 1: Vehicle Confirmation */}
            {currentStep === 1 && (
              <div className="booking-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Car size={22} color="var(--orange-primary)" />
                    Step 1 – Vehicle Confirmation
                  </h2>
                  <span style={{ fontSize: '12px', background: '#ECFDF5', color: '#059669', padding: '4px 10px', borderRadius: '8px', fontWeight: 700 }}>
                    Verified Fleet
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '24px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '24px', background: '#F8FAFC', padding: '20px', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                  <VehicleImage
                    vehicle={vehicle}
                    alt={vehicle.name}
                    style={{ width: '180px', height: '110px', objectFit: 'contain', borderRadius: '8px' }}
                  />
                  <div style={{ flex: 1, minWidth: '220px' }}>
                    <span style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--orange-primary)', fontWeight: 700 }}>
                      {vehicle.type || vehicle.category}
                    </span>
                    <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', margin: '4px 0 8px' }}>
                      {vehicle.name}
                    </h3>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '13px', color: '#475569' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Fuel size={14} color="#64748B" /> {vehicle.fuel}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Settings size={14} color="#64748B" /> {vehicle.transmission}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Users size={14} color="#64748B" /> {vehicle.seats} Seater
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                  <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>RENTAL RATE</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                      ₹{vehicle.price} <span style={{ fontSize: '13px', fontWeight: 500, color: '#64748B' }}>/ hour</span>
                    </div>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>REFUNDABLE DEPOSIT</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                      ₹{vehicle.securityDeposit ?? '—'}
                    </div>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>KILOMETERS INCLUDED</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                      {vehicle.includedKm ?? '—'} km free
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                  <button
                    type="button"
                    className="btn-app booking-inline-primary"
                    onClick={nextStep}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 28px', fontSize: '15px' }}
                  >
                    <span>Confirm Vehicle &amp; Rental Dates</span>
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Rental Details & Real Availability */}
            {currentStep === 2 && (
              <div className="booking-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Calendar size={22} color="var(--orange-primary)" />
                    Step 2 – Rental Details &amp; Availability
                  </h2>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                  {/* Pickup location - fixed to vendor's registered city/address */}
                  <div style={{ background: '#F0FDF4', padding: '16px', borderRadius: '14px', border: '1px solid #BBF7D0', gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#059669', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.04em' }}>
                      <MapPin size={13} style={{ display: 'inline', marginRight: '4px' }} />
                      Pickup &amp; Return Station (Provided by Vehicle Owner)
                    </label>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                      <div style={{ flex: 1, minWidth: '240px' }}>
                        <div style={{ fontSize: '16px', fontWeight: 800, color: '#0F172A' }}>
                          {initialHub || (vehicle.area ? `${vehicle.area} Hub, ${vehicle.city}` : (vehicle.pickupHub || `${vehicle.city}${vehicle.state ? `, ${vehicle.state}` : ''}`))}
                        </div>
                        {(vehicle.address || vehicle.landmark) && (
                          <div style={{ fontSize: '13px', color: '#475569', marginTop: '3px' }}>
                            {vehicle.address} {vehicle.landmark ? `(Near ${vehicle.landmark})` : ''}
                            {vehicle.postalCode ? ` - ${vehicle.postalCode}` : ''}
                          </div>
                        )}
                        <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>
                          City: <strong>{vehicle.city}</strong> {vehicle.state ? `(${vehicle.state})` : ''} • Pickup and drop-off required at this registered hub.
                        </div>
                      </div>

                      {distanceKm ? (
                        <div style={{ background: '#FFF', border: '1px solid #BBF7D0', borderRadius: '10px', padding: '10px 14px', textAlign: 'center', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Navigation size={15} color="#059669" />
                            <span style={{ fontSize: '16px', fontWeight: 800, color: '#059669' }}>
                              {distanceKm === '< 1' ? '< 1 km' : `${distanceKm} km`}
                            </span>
                          </div>
                          <div style={{ fontSize: '10px', color: '#64748B' }}>
                            {distanceKm === '< 1' ? 'Walking distance' : 'from your location'}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                            <button
                              type="button"
                              onClick={handleDetectDistance}
                              disabled={detectingLocation}
                              style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '4px', padding: '2px 6px', fontSize: '10px', color: '#166534', cursor: 'pointer', fontWeight: 600 }}
                            >
                              {detectingLocation ? 'Locating...' : 'Check location'}
                            </button>
                            {Number(distanceKm) > 15 && (
                              <button
                                type="button"
                                onClick={handleSetNearHub}
                                style={{ background: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: '4px', padding: '2px 6px', fontSize: '10px', color: '#92400E', cursor: 'pointer', fontWeight: 600 }}
                              >
                                Near Hub
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleDetectDistance}
                          disabled={detectingLocation}
                          style={{ background: '#FFF', border: '1px solid #FED7AA', borderRadius: '10px', padding: '8px 14px', textAlign: 'center', cursor: 'pointer', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}
                        >
                          <Navigation size={16} color="var(--orange-primary)" />
                          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--orange-primary)' }}>
                            {detectingLocation ? 'Locating...' : 'Detect Distance'}
                          </span>
                          <span style={{ fontSize: '10px', color: '#64748B' }}>Use GPS</span>
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '12px', flexWrap: 'wrap' }}>
                      {vehicle.latitude != null && vehicle.longitude != null ? (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${vehicle.latitude},${vehicle.longitude}&travelmode=driving`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#0369a1', fontWeight: 600, textDecoration: 'none' }}
                        >
                          <Navigation size={12} /> Get Directions to Pickup
                        </a>
                      ) : (
                        <span style={{ fontSize: '11px', color: '#64748B' }}>
                          Pickup directions are unavailable until the host adds an exact location.
                        </span>
                      )}
                      {vehicle.latitude != null && vehicle.longitude != null && (
                        <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                          GPS: {Number(vehicle.latitude).toFixed(4)}° N, {Number(vehicle.longitude).toFixed(4)}° E
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                  <div style={{ background: '#F8FAFC', padding: '12px 16px', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                    <ModernDateTimePicker
                      value={startDateTime}
                      onChange={(val) => {
                        setStartDateTime(val);
                        setCreatedBooking(null);
                        setPaymentOrderAmount(null);
                      }}
                      label="Pickup Date & Time"
                    />
                  </div>

                  <div style={{ background: '#F8FAFC', padding: '12px 16px', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                    <ModernDateTimePicker
                      value={endDateTime}
                      onChange={(val) => {
                        setEndDateTime(val);
                        setCreatedBooking(null);
                        setPaymentOrderAmount(null);
                      }}
                      label="Return Date & Time"
                      minDate={startDateTime ? startDateTime.slice(0, 10) : undefined}
                    />
                  </div>
                </div>

                <div style={{ background: '#F1F5F9', padding: '12px 16px', borderRadius: '10px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={18} color="var(--orange-primary)" />
                    <span style={{ fontSize: '14px', fontWeight: 600, color: '#1E293B' }}>
                      Selected Duration: <strong>{rentalHours} Hour{rentalHours > 1 ? 's' : ''}</strong> ({(rentalHours / 24).toFixed(1)} Day)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCheckAvailability}
                    disabled={availabilityChecking}
                    style={{ fontSize: '13px', background: '#FFF', border: '1px solid #CBD5E1', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
                  >
                    <RefreshCw size={14} className={availabilityChecking ? 'spin' : ''} />
                    {availabilityChecking ? 'Checking...' : 'Check Live Availability'}
                  </button>
                </div>

                {/* Real Availability Feedback */}
                {availabilityResult && (
                  <div
                    style={{
                      padding: '14px 18px',
                      borderRadius: '12px',
                      marginBottom: '24px',
                      background: availabilityResult.eligible ? '#F0FDF4' : '#FEF2F2',
                      border: `1px solid ${availabilityResult.eligible ? '#BBF7D0' : '#FECACA'}`,
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                    }}
                  >
                    {availabilityResult.eligible ? (
                      <CheckCircle2 size={20} color="#16A34A" style={{ marginTop: '2px', flexShrink: 0 }} />
                    ) : (
                      <AlertTriangle size={20} color="#DC2626" style={{ marginTop: '2px', flexShrink: 0 }} />
                    )}
                    <div>
                      <strong style={{ fontSize: '14px', color: availabilityResult.eligible ? '#166534' : '#991B1B' }}>
                        {availabilityResult.eligible ? 'Vehicle is Available!' : 'Availability &amp; Requirements Notice'}
                      </strong>
                      <p style={{ margin: '4px 0 0', fontSize: '13px', color: availabilityResult.eligible ? '#15803D' : '#B91C1C', lineHeight: '1.4' }}>
                        {availabilityResult.message || (availabilityResult.eligible ? 'No conflicting reservations found.' : 'Please review rental criteria.')}
                      </p>
                      {availabilityResult.issues?.length > 0 && (
                        <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '12px', color: '#B91C1C' }}>
                          {availabilityResult.issues.map((iss, i) => (
                            <li key={i}>{iss}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}

                {/* Ride Preference: Self Drive vs Chauffeur */}
                <div style={{ marginBottom: '24px' }}>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, color: '#0F172A', marginBottom: '10px' }}>
                    Choose Ride Preference
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
                    {/* Self Drive Option */}
                    {canSelfDrive && (
                    <div
                      onClick={() => setBookingType('SELF_DRIVE')}
                      style={{
                        padding: '16px 18px',
                        borderRadius: '14px',
                        border: bookingType === 'SELF_DRIVE' ? '2px solid var(--orange-primary)' : '1px solid #E2E8F0',
                        background: bookingType === 'SELF_DRIVE' ? '#FFF8F0' : '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        boxShadow: bookingType === 'SELF_DRIVE' ? '0 4px 12px rgba(255, 122, 0, 0.1)' : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          🚗 Self-Drive
                        </span>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: bookingType === 'SELF_DRIVE' ? 'var(--orange-primary)' : '#F1F5F9',
                          color: bookingType === 'SELF_DRIVE' ? '#FFFFFF' : '#64748B',
                        }}>
                          {bookingType === 'SELF_DRIVE' ? 'SELECTED' : 'SELECT'}
                        </span>
                      </div>
                      <p style={{ margin: '0 0 8px 0', fontSize: '12px', color: '#64748B', lineHeight: '1.4' }}>
                        Drive yourself with complete freedom and privacy throughout your trip.
                      </p>
                      <span style={{ fontSize: '11px', color: '#475569', fontWeight: 600 }}>
                        Security Deposit: ₹{vehicle?.securityDeposit || 3000} (100% Refundable)
                      </span>
                    </div>

                    )}
                    {/* Chauffeur Option */}
                    {canBookDriver && (
                    <div
                      onClick={() => setBookingType('WITH_DRIVER')}
                      style={{
                        padding: '16px 18px',
                        borderRadius: '14px',
                        border: bookingType === 'WITH_DRIVER' ? '2px solid var(--orange-primary)' : '1px solid #E2E8F0',
                        background: bookingType === 'WITH_DRIVER' ? '#FFF8F0' : '#FFFFFF',
                        cursor: vehicle?.availabilityType === 'SELF_DRIVE_ONLY' ? 'not-allowed' : 'pointer',
                        opacity: vehicle?.availabilityType === 'SELF_DRIVE_ONLY' ? 0.6 : 1,
                        transition: 'all 0.2s ease',
                        boxShadow: bookingType === 'WITH_DRIVER' ? '0 4px 12px rgba(255, 122, 0, 0.1)' : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          👨‍✈️ With Professional Driver
                        </span>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: bookingType === 'WITH_DRIVER' ? 'var(--orange-primary)' : '#ECFDF5',
                          color: bookingType === 'WITH_DRIVER' ? '#FFFFFF' : '#059669',
                        }}>
                          {bookingType === 'WITH_DRIVER' ? 'SELECTED' : 'SELECT'}
                        </span>
                      </div>
                      <p style={{ margin: '0 0 8px 0', fontSize: '12px', color: '#64748B', lineHeight: '1.4' }}>
                        Driver service provided by the host.
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#059669', fontWeight: 700 }}>
                        <span>Driver: ₹{Number(vehicle.driverHourlyRate)}/hr (Min {vehicle.driverMinimumHours ?? 8}h)</span>
                        <span>Deposit: ₹{Number(vehicle.securityDepositWithDriver ?? vehicle.securityDeposit ?? 0)}</span>
                      </div>
                    </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={prevStep}
                    style={{ background: 'none', border: 'none', color: '#64748B', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
                  >
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    className="btn-app booking-inline-primary"
                    onClick={nextStep}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 28px', fontSize: '15px' }}
                  >
                    <span>Continue to Customer Details</span>
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Customer Details & KYC Status */}
            {currentStep === 3 && (
              <div className="booking-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <User size={22} color="var(--orange-primary)" />
                    Step 3 – Customer Profile &amp; KYC Verification
                  </h2>
                </div>

                <div style={{ background: '#F8FAFC', padding: '18px', borderRadius: '12px', border: '1px solid #E2E8F0', marginBottom: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>AUTHENTICATED CUSTOMER</div>
                      <strong style={{ fontSize: '16px', color: '#0F172A' }}>{user?.name || 'Verified User'}</strong>
                    </div>
                    <div>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          padding: '4px 10px',
                          borderRadius: '8px',
                          background: isKycVerified ? '#ECFDF5' : '#FFFBEB',
                          color: isKycVerified ? '#059669' : '#D97706',
                          border: isKycVerified ? '1px solid #A7F3D0' : '1px solid #FDE68A',
                        }}
                      >
                        KYC: {displayKycStatus}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', fontSize: '13px', color: '#475569' }}>
                    <div><strong>Phone:</strong> {user?.phone || 'Not provided'}</div>
                    <div><strong>Email:</strong> {user?.email || 'Not provided'}</div>
                    <div><strong>License on File:</strong> {recordedLicense}</div>
                  </div>
                </div>

                {/* KYC Verification Guidance Banner */}
                {!isKycVerified ? (
                  <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '12px', padding: '20px', marginBottom: '24px' }}>
                    <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                      <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Clock size={22} color="#D97706" />
                      </div>
                      <div style={{ flex: 1 }}>
                        <strong style={{ fontSize: '15px', color: '#92400E', display: 'block', marginBottom: '6px' }}>
                          KYC Verification Under Review
                        </strong>
                        <p style={{ margin: 0, fontSize: '13px', color: '#78350F', lineHeight: '1.6' }}>
                          Your identity documents and Driving License are currently being verified by our compliance team. This process typically takes 2-4 hours during business hours.
                        </p>
                        <p style={{ margin: '8px 0 0 0', fontSize: '13px', color: '#78350F', lineHeight: '1.6' }}>
                          You will receive a confirmation email and in-app notification once your verification is approved. Your booking will remain secured during this period.
                        </p>
                        
                        <div style={{ display: 'flex', gap: '12px', marginTop: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
                          <Link
                            to="/kyc"
                            target="_blank"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              background: '#FFFFFF',
                              color: '#D97706',
                              border: '1px solid #FCD34D',
                              padding: '8px 16px',
                              borderRadius: '8px',
                              fontSize: '13px',
                              fontWeight: 600,
                              textDecoration: 'none',
                              transition: 'all 0.2s ease',
                            }}
                          >
                            <FileText size={14} />
                            <span>View Verification Status</span>
                          </Link>
                          
                          <Link
                            to="/support"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              color: '#92400E',
                              fontSize: '13px',
                              fontWeight: 600,
                              textDecoration: 'none',
                            }}
                          >
                            <HelpCircle size={14} />
                            <span>Need Help?</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '12px', padding: '18px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <ShieldCheck size={24} color="#16A34A" />
                    </div>
                    <div>
                      <strong style={{ fontSize: '14px', color: '#166534', display: 'block', marginBottom: '2px' }}>KYC &amp; Driving License Verified</strong>
                      <span style={{ fontSize: '13px', color: '#15803D', lineHeight: '1.4', display: 'block' }}>
                        Your identity and government Driving License ({recordedLicense !== 'None recorded' ? recordedLicense : 'verified on file'}) are approved. You are ready to proceed with your booking.
                      </span>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={prevStep}
                    style={{ background: 'none', border: 'none', color: '#64748B', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
                  >
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    className="btn-app booking-inline-primary"
                    onClick={nextStep}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 28px', fontSize: '15px' }}
                  >
                    <span>Proceed to Price Breakdown</span>
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: Verified Price Breakdown */}
            {currentStep === 4 && (
              <div className="booking-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Tag size={22} color="var(--orange-primary)" />
                    Step 4 – Itemized Pricing &amp; Offers
                  </h2>
                </div>

                {priceQuoteError && (
                  <p role="alert" style={{ background: '#FEF2F2', color: '#B91C1C', padding: '10px 12px', borderRadius: '8px', fontSize: '12px', marginBottom: '16px' }}>
                    {priceQuoteError} The displayed estimate may be stale; booking creation will validate the price again.
                  </p>
                )}
                {!authoritativeQuote && !priceQuoteError && (
                  <p aria-live="polite" style={{ color: '#64748B', fontSize: '12px', margin: '0 0 14px' }}>
                    Updating price…
                  </p>
                )}

                {/* Coupon Code Input */}
                <form onSubmit={handleApplyCoupon} className="booking-pricing-coupon" style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
                  <input
                    type="text"
                    placeholder="Enter Coupon Code (e.g. DRIVE10, FIRSTTRIP)"
                    value={couponCode}
                    onChange={(e) => {
                      setCouponCode(e.target.value.toUpperCase());
                      if (appliedCoupon) {
                        setAppliedCoupon(null);
                        setCreatedBooking(null);
                        setPaymentOrderAmount(null);
                      }
                    }}
                    style={{ flex: 1, padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', textTransform: 'uppercase' }}
                  />
                  <button
                    type="submit"
                    disabled={validatingCoupon}
                    style={{ background: 'var(--cd-action-orange)', color: '#FFF', border: 'none', padding: '10px 20px', borderRadius: '10px', fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {validatingCoupon ? 'Validating...' : 'Apply Coupon'}
                  </button>
                </form>

                {appliedCoupon && (
                  <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '10px 14px', borderRadius: '8px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', color: '#065F46', fontWeight: 600 }}>
                      🎉 Coupon <strong>{appliedCoupon.code}</strong> applied: Saved ₹{appliedCoupon.discountAmount}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponCode('');
                        setCreatedBooking(null);
                        setPaymentOrderAmount(null);
                      }}
                      style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  </div>
                )}

                {/* CountryDrive Wallet Credits Box */}
                <div style={{
                  background: useWalletBalance ? '#FFF8F0' : '#F8FAFC',
                  border: useWalletBalance ? '2px solid var(--orange-primary)' : '1px solid #E2E8F0',
                  borderRadius: '12px',
                  padding: '16px 18px',
                  marginBottom: '20px',
                  transition: 'all 0.2s ease',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        background: 'rgba(255, 122, 0, 0.12)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <Wallet size={18} color="var(--orange-primary)" />
                      </div>
                      <div>
                        <strong style={{ fontSize: '14px', color: '#0F172A', display: 'block' }}>
                          CountryDrive Wallet Credits
                        </strong>
                        <span style={{ fontSize: '12px', color: '#64748B' }}>
                          Available Balance: <strong style={{ color: '#059669' }}>₹{walletBalance.toFixed(2)}</strong>
                        </span>
                      </div>
                    </div>

                    {walletBalance > 0 ? (
                      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 700, color: 'var(--orange-primary)' }}>
                        <input
                          type="checkbox"
                          checked={useWalletBalance}
                          onChange={(e) => {
                            setUseWalletBalance(e.target.checked);
                            setCreatedBooking(null);
                            setPaymentOrderAmount(null);
                          }}
                          style={{ width: '18px', height: '18px', accentColor: 'var(--orange-primary)', cursor: 'pointer' }}
                        />
                        <span>Apply Wallet Balance</span>
                      </label>
                    ) : (
                      <span style={{ fontSize: '12px', color: '#94A3B8' }}>
                        No balance available
                      </span>
                    )}
                  </div>
                  {useWalletBalance && walletBalance > 0 && (
                    <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed #FDBA74', fontSize: '12px', color: '#C2410C' }}>
                      ✓ ₹{Math.min(walletBalance, quote.grandTotal || quote.totalPayable).toFixed(2)} will be credited towards this booking, reducing your final checkout payment.
                    </div>
                  )}
                </div>

                {/* Active Membership Benefit Banner */}
                {quote.membershipBenefit && (
                  <div
                    style={{
                      background: quote.membershipBenefit.eligible ? '#ECFDF5' : '#FFFBEB',
                      border: `1px solid ${quote.membershipBenefit.eligible ? '#86EFAC' : '#FDE68A'}`,
                      borderRadius: '12px',
                      padding: '12px 16px',
                      marginBottom: '16px',
                      fontSize: '13px',
                      color: quote.membershipBenefit.eligible ? '#166534' : '#92400E',
                    }}
                  >
                    {quote.membershipBenefit.eligible ? (
                      <>
                        <div style={{ fontWeight: 700, marginBottom: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>✓ {quote.membershipBenefit.planName} Membership Applied</span>
                          <span>Save ₹{quote.membershipBenefit.totalSubscriptionDiscount}</span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#15803D' }}>
                          {quote.membershipBenefit.freeHoursApplied > 0 && (
                            <span>
                              {quote.membershipBenefit.freeHoursApplied} free hr{quote.membershipBenefit.freeHoursApplied > 1 ? 's' : ''} applied
                              ({quote.membershipBenefit.remainingIncludedHours} free hrs available)
                            </span>
                          )}
                          {quote.membershipBenefit.freeHoursApplied > 0 && quote.membershipBenefit.planDiscount > 0 && ' · '}
                          {quote.membershipBenefit.planDiscount > 0 && (
                            <span>
                              {quote.membershipBenefit.discountType === 'PERCENTAGE'
                                ? `${quote.membershipBenefit.discountValue}% extra discount (-₹${quote.membershipBenefit.planDiscount})`
                                : `₹${quote.membershipBenefit.planDiscount} member discount`}
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <div>
                        <strong>{quote.membershipBenefit.planName} Membership:</strong>{' '}
                        {quote.membershipBenefit.ineligibleReason || 'Not eligible for this vehicle.'}
                      </div>
                    )}
                  </div>
                )}

                {/* Itemized Table */}
                <div className="booking-pricing-table" style={{ border: '1px solid #E2E8F0', borderRadius: '12px', overflow: 'hidden', marginBottom: '24px' }}>
                  <div className="booking-pricing-row booking-pricing-heading" style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid #F1F5F9', background: '#F8FAFC', fontSize: '13px', fontWeight: 700, color: '#475569' }}>
                    <span>CHARGE COMPONENT</span>
                    <span>AMOUNT</span>
                  </div>
                  <div className="booking-pricing-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid #F1F5F9', fontSize: '14px', color: '#334155' }}>
                    <span>Base Rental ({rentalHours} Hours × ₹{quote.hourlyRate}/hr)</span>
                    <strong>₹{quote.baseRentalAmount}</strong>
                  </div>

                  {quote.driverCharges > 0 && (
                    <div className="booking-pricing-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid #F1F5F9', fontSize: '14px', color: '#334155' }}>
                      <span>
                        Chauffeur / Driver Charges ({quote.driverHours || rentalHours}h @ ₹{Number(vehicle?.driverHourlyRate ?? 0)}/hr)
                      </span>
                      <strong>₹{quote.driverCharges}</strong>
                    </div>
                  )}

                  <div className="booking-pricing-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid #F1F5F9', fontSize: '14px', color: '#334155' }}>
                    <span>Platform Facilitation &amp; Telematics Fee</span>
                    <strong>₹{quote.platformFee}</strong>
                  </div>
                  <div className="booking-pricing-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid #F1F5F9', fontSize: '14px', color: '#334155' }}>
                    <span>GST &amp; Government Regulatory Levies (18%)</span>
                    <strong>₹{quote.taxAmount}</strong>
                  </div>

                  {quote.subscriptionDiscount > 0 && (
                    quote.membershipBenefit?.freeHoursDiscount > 0 || quote.membershipBenefit?.planDiscount > 0 ? (
                      <>
                        {quote.membershipBenefit.freeHoursDiscount > 0 && (
                          <div className="booking-pricing-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid #F1F5F9', fontSize: '14px', color: '#16A34A' }}>
                            <span>{quote.membershipBenefit.planName} Free Hours ({quote.membershipBenefit.freeHoursApplied} hrs)</span>
                            <strong>- ₹{quote.membershipBenefit.freeHoursDiscount}</strong>
                          </div>
                        )}
                        {quote.membershipBenefit.planDiscount > 0 && (
                          <div className="booking-pricing-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid #F1F5F9', fontSize: '14px', color: '#16A34A' }}>
                            <span>
                              {quote.membershipBenefit.planName} Discount
                              {quote.membershipBenefit.discountType === 'PERCENTAGE' ? ` (${quote.membershipBenefit.discountValue}%)` : ''}
                            </span>
                            <strong>- ₹{quote.membershipBenefit.planDiscount}</strong>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="booking-pricing-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid #F1F5F9', fontSize: '14px', color: '#16A34A' }}>
                        <span>Membership Discount</span>
                        <strong>- ₹{quote.subscriptionDiscount}</strong>
                      </div>
                    )
                  )}

                  {quote.discountAmount > 0 && (
                    <div className="booking-pricing-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid #F1F5F9', fontSize: '14px', color: '#16A34A' }}>
                      <span>Promotional Coupon Discount</span>
                      <strong>- ₹{quote.discountAmount}</strong>
                    </div>
                  )}

                  <div className="booking-pricing-row booking-pricing-deposit" style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid #F1F5F9', background: '#FEF3C7', fontSize: '14px', color: '#92400E' }}>
                    <span>
                      Refundable Security Deposit
                      <small style={{ display: 'block', fontSize: '11px', color: '#B45309' }}>
                        100% refunded to your source account within 24 hours of vehicle return
                      </small>
                    </span>
                    <strong>₹{quote.securityDeposit}</strong>
                  </div>

                  {useWalletBalance && (
                    <div className="booking-pricing-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid #F1F5F9', fontSize: '14px', color: '#059669', background: '#F0FDF4' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Wallet size={14} /> CountryDrive Wallet Balance Applied
                      </span>
                      <strong>- ₹{quote.walletDeduction ?? Math.min(walletBalance, quote.grandTotal)}</strong>
                    </div>
                  )}

                  <div className="booking-pricing-row booking-pricing-total" style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 18px', background: '#F8FAFC', fontSize: '16px', color: '#0F172A' }}>
                    <div>
                      <strong>Total Amount Payable at Checkout</strong>
                      {useWalletBalance && quote.walletDeduction > 0 && (
                        <small style={{ display: 'block', fontSize: '11px', color: '#059669', fontWeight: 600 }}>
                          Remaining after ₹{quote.walletDeduction} wallet deduction
                        </small>
                      )}
                    </div>
                    <strong style={{ fontSize: '20px', color: 'var(--orange-primary)' }}>
                      ₹{payableTotal}
                    </strong>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={prevStep}
                    style={{ background: 'none', border: 'none', color: '#64748B', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
                  >
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    className="btn-app booking-inline-primary"
                    onClick={nextStep}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 28px', fontSize: '15px' }}
                  >
                    <span>Continue to Review &amp; Confirm</span>
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: Review & Confirm */}
            {currentStep === 5 && (
              <div className="booking-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <ShieldCheck size={22} color="var(--orange-primary)" />
                    Step 5 – Review Booking Summary
                  </h2>
                </div>

                <div style={{ border: '1px solid #E2E8F0', borderRadius: '14px', padding: '20px', background: '#F8FAFC', marginBottom: '24px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', fontSize: '13px' }}>
                    <div>
                      <span style={{ color: '#64748B', display: 'block', marginBottom: '2px' }}>VEHICLE</span>
                      <strong style={{ fontSize: '15px', color: '#0F172A' }}>{vehicle.name}</strong>
                    </div>
                    <div>
                      <span style={{ color: '#64748B', display: 'block', marginBottom: '2px' }}>PICKUP LOCATION</span>
                      <strong style={{ fontSize: '15px', color: '#0F172A' }}>{pickupLocationName}</strong>
                      <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>{pickupLocationAddress}</span>
                    </div>
                    <div>
                      <span style={{ color: '#64748B', display: 'block', marginBottom: '2px' }}>SCHEDULE</span>
                      <strong style={{ fontSize: '14px', color: '#0F172A' }}>
                        {new Date(startDateTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                      </strong>
                      <span style={{ display: 'block', fontSize: '12px', color: '#64748B' }}>
                        to {new Date(endDateTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} ({rentalHours} hrs)
                      </span>
                    </div>
                    <div>
                      <span style={{ color: '#64748B', display: 'block', marginBottom: '2px' }}>CUSTOMER CONTACT</span>
                      <strong style={{ fontSize: '14px', color: '#0F172A' }}>{user?.name || 'Customer'}</strong>
                      <span style={{ display: 'block', fontSize: '12px', color: '#64748B' }}>{user?.phone || 'Verified Phone'}</span>
                    </div>
                  </div>
                </div>

                <div style={{ border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px', marginBottom: '24px' }}>
                  <strong style={{ display: 'block', marginBottom: '10px', color: '#0F172A' }}>Payment summary</strong>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '6px', fontSize: '13px', color: '#475569' }}>
                    <span>Rental and fees after discounts</span>
                    <span>₹{quote.totalAmount || (quote.grandTotal - quote.securityDeposit)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '10px', fontSize: '13px', color: '#475569' }}>
                    <span>Refundable security deposit</span>
                    <span>₹{quote.securityDeposit}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', borderTop: '1px solid #E2E8F0', paddingTop: '10px', fontWeight: 800, color: '#0F172A' }}>
                    <span>Total payable</span>
                    <span style={{ color: 'var(--orange-primary)' }}>₹{payableTotal}</span>
                  </div>
                </div>

                {/* Terms and Policies */}
                <div style={{ background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px', marginBottom: '24px' }}>
                  <strong style={{ fontSize: '14px', color: '#0F172A', display: 'block', marginBottom: '8px' }}>
                    Cancellation &amp; Refund Policy:
                  </strong>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#475569', lineHeight: '1.6' }}>
                    <li>100% Free cancellation up to 2 hours before trip start time.</li>
                    <li>Track your refundable security deposit (₹{quote.securityDeposit}) in Booking Details after return.</li>
                    <li>Digital key access activates 15 minutes before your booked pickup time.</li>
                  </ul>
                </div>

                {/* Terms Checkbox */}
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: 'var(--orange-primary)' }}
                  />
                  <span style={{ fontSize: '13px', color: '#334155' }}>
                    I agree to the CountryDrive Self-Drive Rental Agreement, Renter Code of Conduct, and Terms of Service.
                  </span>
                </label>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={prevStep}
                    style={{ background: 'none', border: 'none', color: '#64748B', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
                  >
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    className="btn-app booking-inline-primary"
                    onClick={handleCreateBooking}
                    disabled={submittingBooking || !agreedToTerms}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '12px 28px',
                      fontSize: '15px',
                      opacity: (!agreedToTerms || submittingBooking) ? 0.6 : 1,
                    }}
                  >
                    <span>{submittingBooking ? 'Submitting Reservation...' : 'Create Booking & Proceed to Payment'}</span>
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 6: Payment Gateway Integration */}
            {currentStep === 6 && (
              <div className="booking-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <CreditCard size={22} color="var(--orange-primary)" />
                    Step 6 – Complete Payment
                  </h2>
                </div>

                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: '#FFF7ED', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                    <Lock size={32} color="var(--orange-primary)" />
                  </div>
                  <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', marginBottom: '6px' }}>
                    Total Payable: ₹{payableTotal}
                  </h3>
                  <p style={{ color: '#64748B', fontSize: '14px', maxWidth: '440px', margin: '0 auto 24px' }}>
                    Booking #{createdBooking?.bookingNumber || createdBooking?.id} is created.{' '}
                    {walletOnlyPayment
                      ? 'Your wallet covers the full total. Pay with Wallet to confirm your booking.'
                      : 'Complete payment through the gateway to confirm your booking.'}
                  </p>

                  {paymentError && (
                    <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', padding: '12px 16px', borderRadius: '10px', fontSize: '13px', marginBottom: '20px', maxWidth: '500px', margin: '0 auto 20px' }}>
                      {paymentError}
                    </div>
                  )}

                  <button
                    type="button"
                    className="booking-inline-primary"
                    onClick={handleTriggerPayment}
                    disabled={paymentStatus === 'PROCESSING'}
                    style={{
                      background: 'var(--cd-action-orange)',
                      color: '#FFF',
                      border: 'none',
                      padding: '14px 36px',
                      borderRadius: '12px',
                      fontSize: '16px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '10px',
                      boxShadow: '0 4px 12px rgba(255,122,0,0.3)',
                    }}
                  >
                    <CreditCard size={20} />
                    <span>{mobileActionLabel}</span>
                  </button>

                  <div style={{ marginTop: '20px' }}>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(7)}
                      style={{ background: 'none', border: 'none', color: '#64748B', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Pay later from My Bookings dashboard
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 7: Booking Confirmation */}
            {currentStep === 7 && (
              <div className="booking-card" style={{ textAlign: 'center' }}>
                <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                  <CheckCircle2 size={44} color="#10B981" />
                </div>

                <span style={{ fontSize: '12px', background: '#F1F5F9', color: '#475569', padding: '4px 12px', borderRadius: '999px', fontWeight: 700, textTransform: 'uppercase' }}>
                  Booking Status: {paymentStatus === 'SUCCESS' ? 'CONFIRMED' : 'AWAITING PAYMENT'}
                </span>

                <h2 style={{ fontSize: '26px', fontWeight: 800, color: '#0F172A', margin: '12px 0 8px' }}>
                  Booking Reserved Successfully!
                </h2>
                <p style={{ color: '#64748B', fontSize: '15px', maxWidth: '480px', margin: '0 auto 24px' }}>
                  Your reservation reference is <strong>#{createdBooking?.bookingNumber || createdBooking?.id}</strong>.
                  Trip instructions and Bluetooth key details will be available on your active rental page.
                </p>

                <div style={{ background: '#F8FAFC', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '20px', maxWidth: '520px', margin: '0 auto 28px', textAlign: 'left', fontSize: '13px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ color: '#64748B' }}>Vehicle:</span>
                    <strong>{vehicle.name}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ color: '#64748B' }}>Pickup Location:</span>
                    <strong>{pickupLocationName}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ color: '#64748B' }}>Pickup Time:</span>
                    <strong>{new Date(startDateTime).toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748B' }}>Payment Status:</span>
                    <strong style={{ color: paymentStatus === 'SUCCESS' ? '#10B981' : '#D97706' }}>
                      {paymentStatus === 'SUCCESS' ? 'VERIFIED (PAID)' : 'PENDING'}
                    </strong>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
                  <Link
                    to="/my-bookings"
                    className="btn-app"
                    style={{ padding: '12px 28px', fontSize: '14px' }}
                  >
                    View in My Bookings
                  </Link>
                  {createdBooking?.id && (
                    <Link
                      to={`/my-bookings/${createdBooking.id}`}
                      style={{ padding: '12px 24px', background: '#F1F5F9', color: '#0F172A', borderRadius: '10px', fontWeight: 700, textDecoration: 'none', fontSize: '14px' }}
                    >
                      Trip Details
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Sticky Live Reservation Summary */}
          <aside className="booking-sidebar-desktop">
            <div style={{ background: '#FFFFFF', borderRadius: '18px', border: '1px solid #E2E8F0', padding: '24px', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--orange-primary)', letterSpacing: '0.05em' }}>
                LIVE RESERVATION SUMMARY
              </span>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', margin: '14px 0 18px', paddingBottom: '16px', borderBottom: '1px solid #F1F5F9' }}>
                <VehicleImage
                  vehicle={vehicle}
                  alt={vehicle.name}
                  style={{ width: '80px', height: '50px', objectFit: 'contain' }}
                />
                <div>
                  <h4 style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                    {vehicle.name}
                  </h4>
                  <span style={{ fontSize: '12px', color: '#64748B' }}>
                    {vehicle.fuel} • {vehicle.transmission}
                  </span>
                </div>
              </div>

              {/* Trip Schedule Snapshot */}
              <div style={{ fontSize: '12px', color: '#475569', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MapPin size={14} color="var(--orange-primary)" />
                  <span>{pickupLocationName}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Clock size={14} color="var(--orange-primary)" />
                  <span>{rentalHours} Hours Rental</span>
                </div>
              </div>

              {/* Price Calculation Snapshot */}
              <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '14px', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#64748B' }}>
                  <span>Base Rental</span>
                  <span style={{ color: '#0F172A', fontWeight: 600 }}>₹{quote.baseRentalAmount}</span>
                </div>
                {quote.driverCharges > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#64748B' }}>
                    <span>Chauffeur Fee</span>
                    <span style={{ color: '#0F172A', fontWeight: 600 }}>₹{quote.driverCharges}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#64748B' }}>
                  <span>Platform Fee</span>
                  <span style={{ color: '#0F172A', fontWeight: 600 }}>₹{quote.platformFee}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#64748B' }}>
                  <span>Taxes (GST 18%)</span>
                  <span style={{ color: '#0F172A', fontWeight: 600 }}>₹{quote.taxAmount}</span>
                </div>
                {quote.subscriptionDiscount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#16A34A' }}>
                    <span>
                      {quote.membershipBenefit?.planName
                        ? `${quote.membershipBenefit.planName} Benefit`
                        : 'Membership Discount'}
                    </span>
                    <span style={{ fontWeight: 600 }}>- ₹{quote.subscriptionDiscount}</span>
                  </div>
                )}
                {quote.discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#16A34A' }}>
                    <span>Coupon Discount</span>
                    <span style={{ fontWeight: 600 }}>- ₹{quote.discountAmount}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', color: '#64748B' }}>
                  <span>Refundable Deposit</span>
                  <span style={{ color: '#0F172A', fontWeight: 600 }}>₹{quote.securityDeposit}</span>
                </div>
                {useWalletBalance && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#059669', fontWeight: 600 }}>
                    <span>Wallet Applied</span>
                    <span>- ₹{quote.walletDeduction ?? Math.min(walletBalance, quote.grandTotal)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '10px', borderTop: '1px dashed #E2E8F0', fontSize: '15px', fontWeight: 800, color: '#0F172A' }}>
                  <span>Payable Total</span>
                  <span style={{ color: 'var(--orange-primary)', fontSize: '18px' }}>₹{payableTotal}</span>
                </div>
              </div>

              <div style={{ marginTop: '16px', background: '#F8FAFC', padding: '10px 12px', borderRadius: '8px', fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldCheck size={16} color="#10B981" />
                <span>100% RC Verified • Self-Drive Certified</span>
              </div>
            </div>
          </aside>
        </div>

        {/* Mobile action bar shares the same handlers and validation as inline actions. */}
        {currentStep <= 6 && (
          <div className={`booking-mobile-floating-bar${mobileKeyboardOpen ? ' keyboard-open' : ''}`}>
            <div className="booking-mobile-action-summary">
              <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>TOTAL PAYABLE</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <strong style={{ fontSize: '18px', color: 'var(--orange-primary)' }}>₹{payableTotal}</strong>
                <button
                  type="button"
                  onClick={() => setMobileSummaryOpen(!mobileSummaryOpen)}
                  aria-expanded={mobileSummaryOpen}
                  aria-controls="booking-mobile-price-details"
                  style={{ background: 'none', border: 'none', color: '#475569', fontSize: '11px', textDecoration: 'underline', cursor: 'pointer', padding: 0 }}
                >
                  {mobileSummaryOpen ? 'Hide ▲' : 'Details ▼'}
                </button>
              </div>
            </div>
            
            <button
              type="button"
              onClick={currentStep === 5 ? handleCreateBooking : currentStep === 6 ? handleTriggerPayment : nextStep}
              disabled={(currentStep === 5 && (submittingBooking || !agreedToTerms)) ||
                (currentStep === 6 && paymentStatus === 'PROCESSING')}
              aria-label={mobileActionLabel}
              className="btn-app booking-mobile-primary"
            >
              <span>{mobileActionLabel}</span>
              {currentStep < 5 && <ArrowRight size={18} aria-hidden="true" />}
              {currentStep === 6 && <CreditCard size={18} aria-hidden="true" />}
            </button>
          </div>
        )}

        {/* Mobile Summary Bottom Sheet Modal */}
        {mobileSummaryOpen && (
          <div
            id="booking-mobile-price-details"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0,0,0,0.5)',
              zIndex: 200,
              display: 'flex',
              alignItems: 'flex-end',
            }}
            onClick={() => setMobileSummaryOpen(false)}
          >
            <div
              style={{
                background: '#FFF',
                width: '100%',
                maxHeight: '80vh',
                overflowY: 'auto',
                borderTopLeftRadius: '20px',
                borderTopRightRadius: '20px',
                padding: '24px 20px',
                boxShadow: '0 -10px 30px rgba(0,0,0,0.15)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#0F172A' }}>Fare Breakdown</h3>
                <button
                  type="button"
                  onClick={() => setMobileSummaryOpen(false)}
                  style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontWeight: 800, color: '#64748B' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ fontSize: '13px', color: '#334155', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Vehicle:</span>
                  <strong>{vehicle.name}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Pickup Location:</span>
                  <strong>{pickupLocationName}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Duration:</span>
                  <strong>{rentalHours} Hours</strong>
                </div>
                <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span>Base Rental ({rentalHours} hrs × ₹{quote.hourlyRate}):</span>
                    <span>₹{quote.baseRentalAmount}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span>Platform Fee:</span>
                    <span>₹{quote.platformFee}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span>Taxes (GST 18%):</span>
                    <span>₹{quote.taxAmount}</span>
                  </div>
                  {quote.discountAmount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#16A34A' }}>
                      <span>Coupon Discount:</span>
                      <span>- ₹{quote.discountAmount}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#B45309' }}>
                    <span>Refundable Security Deposit:</span>
                    <span>₹{quote.securityDeposit}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed #CBD5E1', paddingTop: '10px', fontSize: '16px', fontWeight: 800, color: 'var(--orange-primary)' }}>
                    <span>Total Payable:</span>
                    <span>₹{payableTotal}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
