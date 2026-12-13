import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { getStoredToken, vendorApi, VENDOR_SESSION_EXPIRED } from './lib/api';
import VendorAuthScreen from './components/VendorAuthScreen';
import VendorSidebar from './components/VendorSidebar';
import OverviewTab from './components/OverviewTab';
import VehiclesTab from './components/VehiclesTab';
import BookingsTab from './components/BookingTab';
import EarningsTab from './components/EarningsTab';
import SettlementsTab from './components/SettlementsTab';
import ReviewsTab from './components/ReviewsTab';
import NotificationsTab from './components/NotificationsTab';
import KycTab from './components/KycTab';
import VendorReportsAndSupportTab from './components/VendorReportsAndSupportTab';
import VendorProfileAndSettingsTab from './components/VendorProfileAndSettingsTab';
import InspectionModal from './components/InspectionModal';
import AddVehicleModal from './components/AddVehicleModal';
import { getDriverSettings } from './components/DriverSettings';
import CookieConsent from './components/CookieConsent';
import VendorLegalPage from './components/VendorLegalPage';
import HostLandingPage from './components/HostLandingPage';
import {
  RefreshCw,
  Menu,
  Bell,
  Plus,
  Car,
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  ChevronRight,
  Filter
} from 'lucide-react';

const VENDOR_TABS = [
  'overview', 'vehicles', 'bookings', 'active_rentals', 'inspections',
  'earnings', 'settlements', 'reviews', 'notifications', 'support',
  'profile', 'kyc', 'settings',
];

const tabFromPath = (pathname: string): string => {
  const segment = decodeURIComponent(pathname.replace(/^\/+|\/+$/g, '')).toLowerCase();
  if (!segment || segment === 'dashboard' || segment === 'index.html') return 'overview';
  const matched = VENDOR_TABS.find((tab) => tab.toLowerCase() === segment);
  return matched || 'overview';
};

const pathFromTab = (tab: string): string => tab === 'overview' ? '/' : `/${encodeURIComponent(tab)}`;

export default function VendorDashboard() {
  const [mounted, setMounted] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTabState] = useState(() => tabFromPath(window.location.pathname));
  const [supportBookingId, setSupportBookingId] = useState<string | null>(null);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Routing / View State for Public Host Landing & Auth
  const getInitialAuthView = (): 'landing' | 'login' | 'register' => {
    if (typeof window === 'undefined') return 'landing';
    const path = window.location.pathname;
    if (path === '/login') return 'login';
    if (path === '/register' || path === '/signup') return 'register';
    return 'landing';
  };

  const [currentPath, setCurrentPath] = useState(typeof window !== 'undefined' ? window.location.pathname : '/');
  const [authViewMode, setAuthViewMode] = useState<'landing' | 'login' | 'register'>(getInitialAuthView);

  const setActiveTab = useCallback((tab: string) => {
    if (!VENDOR_TABS.includes(tab)) return;
    setSupportBookingId(null);
    setActiveTabState(tab);
    const targetPath = pathFromTab(tab);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ tab }, '', targetPath);
    }
  }, []);

  const openBookingSupport = (bookingId: string) => {
    setActiveTab('support');
    setSupportBookingId(bookingId);
  };

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      setCurrentPath(path);
      const pathTab = tabFromPath(path);
      setActiveTabState(pathTab);
      if (path === '/login') {
        setAuthViewMode('login');
      } else if (path === '/register' || path === '/signup') {
        setAuthViewMode('register');
      } else if (path === '/host' || path === '/') {
        setAuthViewMode('landing');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const pathTab = tabFromPath(window.location.pathname);
    setActiveTabState(pathTab);
    if (window.location.pathname !== pathFromTab(pathTab) && !['/login', '/register', '/signup', '/host'].includes(window.location.pathname)) {
      window.history.replaceState({ tab: pathTab }, '', pathFromTab(pathTab));
    }
    const onPopState = () => setActiveTabState(tabFromPath(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = (path: string, mode?: 'landing' | 'login' | 'register') => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
      if (mode) setAuthViewMode(mode);
    }
  };

  const handleStartHosting = () => {
    navigateTo('/register', 'register');
  };

  const handleHostLogin = () => {
    navigateTo('/login', 'login');
  };

  const handleBackToLanding = () => {
    navigateTo('/host', 'landing');
  };

  // Authenticated Real Host State
  const [currentHost, setCurrentHost] = useState<any>(null);

  const [stats, setStats] = useState<any>({});
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [bookingsError, setBookingsError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [ledger, setLedger] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [payoutAccounts, setPayoutAccounts] = useState<any[]>([]);

  // Filter States
  const [dateFilter, setDateFilter] = useState('30_DAYS');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals
  const [selectedBookingForInspection, setSelectedBookingForInspection] = useState<any>(null);
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
  const [bannerNotice, setBannerNotice] = useState('');

  const normalizeMediaUrl = (url: string | null | undefined): string => {
    if (!url || typeof url !== 'string') return '';
    const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    const storageOrigin = `${typeof window !== 'undefined' ? window.location.protocol : 'http:'}//${host}:9000`;
    const raw = url.trim();
    if (raw.startsWith('/rental-vehicle-assets/')) return `${storageOrigin}${raw}`;
    return raw
      .replace(/https?:\/\/(?:host\.docker\.internal|minio|localhost|127\.0\.0\.1):9000/gi, storageOrigin);
  };

  // Map backend vehicle to UI vehicle shape with full properties & media
  const mapBackendVehicle = (v: any) => {
    const orderedMedia = [...(v.media || [])].sort((a: any, b: any) => {
      if (Boolean(a.isPrimary) !== Boolean(b.isPrimary)) {
        return a.isPrimary ? -1 : 1;
      }
      return (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER);
    });
    const primaryMedia = orderedMedia.find((m: any) => m.mediaType === 'IMAGE' && m.isPrimary)
      || orderedMedia.find((m: any) => m.mediaType === 'IMAGE');
    const primaryImg = normalizeMediaUrl(primaryMedia?.fileUrl || primaryMedia?.url || '');

    return {
      id: v.id,
      name: `${v.make || ''} ${v.model || ''} ${v.variant || ''}`.trim() || 'Vehicle',
      make: v.make || '',
      model: v.model || '',
      variant: v.variant || '',
      regNumber: v.registrationNumber || '',
      registrationNumber: v.registrationNumber || '',
      category: v.category || '',
      rawCategory: v.category,
      fuelType: v.fuelType || '',
      rawFuelType: v.fuelType,
      transmission: v.transmission || '',
      manufacturingYear: v.manufacturingYear ? Number(v.manufacturingYear) : null,
      registrationYear: v.registrationYear ? Number(v.registrationYear) : null,
      color: v.color || '',
      seatingCapacity: v.seatingCapacity !== undefined && v.seatingCapacity !== null ? Number(v.seatingCapacity) : null,
      engineCapacity: v.engineCapacity ? Number(v.engineCapacity) : null,
      batteryCapacity: v.batteryCapacity ? Number(v.batteryCapacity) : null,
      city: v.city || '',
      state: v.state || '',
      country: v.country || '',
      latitude: v.latitude !== undefined && v.latitude !== null ? Number(v.latitude) : null,
      longitude: v.longitude !== undefined && v.longitude !== null ? Number(v.longitude) : null,
      status: v.status || 'Unknown',
      rawStatus: v.status,
      verificationStatus: v.verificationStatus || 'PENDING',
      hourlyRate: v.hourlyRate !== undefined && v.hourlyRate !== null ? Number(v.hourlyRate) : null,
      ratePerHour: v.hourlyRate !== undefined && v.hourlyRate !== null ? Number(v.hourlyRate) : null,
      ...getDriverSettings(v),
      dailyRate: v.dailyRate ? Number(v.dailyRate) : null,
      includedKm: v.includedKm !== undefined && v.includedKm !== null ? Number(v.includedKm) : null,
      includedKmPerHour: v.includedKm !== undefined && v.includedKm !== null ? Number(v.includedKm) : null,
      extraKmRate: v.extraKmRate !== undefined && v.extraKmRate !== null ? Number(v.extraKmRate) : null,
      extraHourRate: v.extraHourRate !== undefined && v.extraHourRate !== null ? Number(v.extraHourRate) : null,
      securityDeposit: v.securityDeposit !== undefined && v.securityDeposit !== null ? Number(v.securityDeposit) : null,
      odometerReading: v.odometerReading !== undefined && v.odometerReading !== null ? Number(v.odometerReading) : null,
      fuelLevel: v.fuelLevel !== null && v.fuelLevel !== undefined ? Number(v.fuelLevel) : null,
      batteryLevel: v.batteryLevel !== null && v.batteryLevel !== undefined ? Number(v.batteryLevel) : null,
      description: v.description || '',
      chassisNumber: v.chassisNumber || '',
      engineNumber: v.engineNumber || '',
      fastagId: v.fastagId || '',
      rcExpiryAt: v.rcExpiryAt ? v.rcExpiryAt : null,
      insuranceExpiryAt: v.insuranceExpiryAt ? v.insuranceExpiryAt : null,
      pucExpiryAt: v.pucExpiryAt ? v.pucExpiryAt : null,
      fitnessExpiryAt: v.fitnessExpiryAt ? v.fitnessExpiryAt : null,
      documents: Array.isArray(v.documents) ? v.documents : [],
      media: orderedMedia,
      image: primaryImg,
      frontPhoto: primaryImg,
      rearPhoto: normalizeMediaUrl(orderedMedia[1]?.fileUrl || null),
      leftPhoto: normalizeMediaUrl(orderedMedia[2]?.fileUrl || null),
      rightPhoto: normalizeMediaUrl(orderedMedia[3]?.fileUrl || null),
      interiorPhoto: normalizeMediaUrl(orderedMedia[4]?.fileUrl || null),
      dashboardPhoto: normalizeMediaUrl(orderedMedia[5]?.fileUrl || null),
      rejectionReason: v.rejectionReason || null,
      totalTrips: v._count?.bookings ?? null,
      totalEarned: null,
    };
  };

  // Map backend booking to UI booking shape
  const mapBackendBooking = (b: any) => {
    // Accept the customer relation and common DTO aliases so customer details
    // render when the API includes them, while retaining safe fallbacks.
    const customer = b.customer || b.user || b.customerDetails || b.customerInfo || {};
    const customerName = customer.name || customer.fullName || customer.displayName
      || b.customerName || b.customerFullName || 'Customer';
    const customerPhone = customer.phone || customer.phoneNumber || customer.mobile
      || b.customerPhone || b.customerMobile || '';
    const totalAmount = b.totalAmount != null ? Number(b.totalAmount) : 0;
    const depositAmount = b.securityDepositAmount != null ? Number(b.securityDepositAmount) : 0;
    const subtotal = b.subtotal != null ? Number(b.subtotal) : (b.pricingSnapshot?.baseRentalAmount ? Number(b.pricingSnapshot.baseRentalAmount) : totalAmount);
    const discountAmount = b.discountAmount != null ? Number(b.discountAmount) : (b.pricingSnapshot?.couponDiscount ? Number(b.pricingSnapshot.couponDiscount) : 0);
    const platformFee = b.platformFee != null ? Number(b.platformFee) : (b.pricingSnapshot?.platformFee ? Number(b.pricingSnapshot.platformFee) : 99);
    const taxAmount = b.taxAmount != null ? Number(b.taxAmount) : (b.pricingSnapshot?.taxAmount ? Number(b.pricingSnapshot.taxAmount) : 0);

    const successfulPayment = Array.isArray(b.payments) ? b.payments.find((p: any) => p.status === 'SUCCESS') : null;
    const totalCustomerPaid = successfulPayment?.amount != null ? Number(successfulPayment.amount) : (totalAmount + depositAmount);

    let uiStatus = b.status;
    if (b.status === 'ACTIVE_RENTAL') uiStatus = 'ACTIVE';
    if (b.status === 'RETURN_INSPECTION') uiStatus = 'RETURN_PENDING';

    const orderedMedia = [...(b.vehicle?.media || [])].sort((a: any, b: any) => {
      if (Boolean(a.isPrimary) !== Boolean(b.isPrimary)) {
        return a.isPrimary ? -1 : 1;
      }
      return (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER);
    });
    const primaryMedia = orderedMedia.find((m: any) => (m.mediaType || 'IMAGE') === 'IMAGE' && m.isPrimary)
      || orderedMedia.find((m: any) => (m.mediaType || 'IMAGE') === 'IMAGE')
      || orderedMedia[0];
    const vehicleImage = normalizeMediaUrl(primaryMedia?.fileUrl || primaryMedia?.url || primaryMedia?.thumbnailUrl || b.vehicle?.coverImageUrl || b.vehicle?.imageUrl || '');
    const vehicleImages = orderedMedia
      .filter((media: any) => !media.mediaType || media.mediaType === 'IMAGE')
      .map((media: any) => normalizeMediaUrl(media.fileUrl || media.url || media.thumbnailUrl || ''))
      .filter(Boolean);

      const vObj = b.vehicle || {};
      const resolveLoc = (locObj: any) => {
        if (locObj) {
          if (typeof locObj === 'string' && locObj.trim()) return locObj.trim();
          if (locObj.name) return locObj.city && !locObj.name.includes(locObj.city) ? `${locObj.name}, ${locObj.city}` : locObj.name;
          if (locObj.area && locObj.city) return `${locObj.area}, ${locObj.city}`;
          if (locObj.addressLine) return locObj.city ? `${locObj.addressLine}, ${locObj.city}` : locObj.addressLine;
          if (locObj.city) return `${locObj.city} Central Hub`;
        }
        const vLoc = Array.isArray(vObj.locations) && vObj.locations.length > 0 ? vObj.locations[0] : null;
        if (vLoc) {
          if (vLoc.name) return vLoc.city && !vLoc.name.includes(vLoc.city) ? `${vLoc.name}, ${vLoc.city}` : vLoc.name;
          if (vLoc.area && vLoc.city) return `${vLoc.area}, ${vLoc.city}`;
          if (vLoc.addressLine) return vLoc.city ? `${vLoc.addressLine}, ${vLoc.city}` : vLoc.addressLine;
          if (vLoc.city) return `${vLoc.city} Central Hub`;
        }
        if (typeof vObj.description === 'string') {
          const hubMatch = vObj.description.match(/\[Pickup Hub:\s*([^|\]]+)/i);
          const addrMatch = vObj.description.match(/Address:\s*([^|\]]+)/i);
          if (hubMatch && hubMatch[1]?.trim()) {
            const hubName = hubMatch[1].trim();
            return vObj.city && !hubName.toLowerCase().includes(vObj.city.toLowerCase()) ? `${hubName}, ${vObj.city}` : hubName;
          }
          if (addrMatch && addrMatch[1]?.trim()) {
            const parts = addrMatch[1].split(',').map((s: string) => s.trim()).filter(Boolean);
            if (parts.length >= 2) return `${parts[0]}, ${parts[1]}`;
            return addrMatch[1].trim();
          }
        }
        if (vObj.area && vObj.city) return `${vObj.area}, ${vObj.city}`;
        if (vObj.city && vObj.state) return `${vObj.city}, ${vObj.state}`;
        if (vObj.city) return `${vObj.city} Central Hub`;
        return 'Station Hub';
      };

      const resolvedPickup = resolveLoc(b.pickupLocation);
      const resolvedReturn = resolveLoc(b.returnLocation);

      return {
        id: b.bookingNumber || b.id,
        dbId: b.id,
        bookingNumber: b.bookingNumber || b.id,
        vehicleId: b.vehicleId,
        vehicleName: `${b.vehicle?.make || ''} ${b.vehicle?.model || ''} ${b.vehicle?.variant || ''}`.trim() || 'Vehicle',
        vehicleRegistration: b.vehicle?.registrationNumber || '',
        vehicleCategory: b.vehicle?.category || '',
        vehicleFuel: b.vehicle?.fuelType || '',
        vehicleImage,
        vehicleImages,
        customerName,
        customerId: customer.id || b.customerId || null,
        customerPhone,
        customerEmail: customer.email || b.customerEmail || '',
        faceVerified: Boolean(b.isKycVerifiedAtBooking || customer.customerProfile?.isKycVerified),
        pickupTime: b.startAt ? new Date(b.startAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '',
        returnTime: b.endAt ? new Date(b.endAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '',
        date: b.startAt ? b.startAt.split('T')[0] : '',
        createdAt: b.createdAt || null,
        status: uiStatus,
        rawStatus: b.status,
        startOdometer: b.startOdometer !== undefined && b.startOdometer !== null ? Number(b.startOdometer) : null,
        allowedKm: Number(b.allowedKm || b.vehicle?.includedKm || 0),
        grossAmount: totalAmount,
        subtotal,
        discountAmount,
        platformFee,
        taxAmount,
        securityDepositAmount: depositAmount,
        customerPaid: totalCustomerPaid,
        totalAmount: totalAmount,
        paymentStatus: b.paymentStatus || '',
        payments: b.payments || [],
        pricingSnapshot: b.pricingSnapshot || null,
        ownerShare: b.ownerPayable?.netPayableAmount != null ? Number(b.ownerPayable.netPayableAmount) : null,
        platformShare: null,
        rentalSession: b.rentalSession || null,
        pickupLocation: resolvedPickup,
        returnLocation: resolvedReturn,
        pickupLocationRaw: b.pickupLocation || null,
        returnLocationRaw: b.returnLocation || null,
        startFuel: b.startFuelLevel !== undefined && b.startFuelLevel !== null ? `${b.startFuelLevel}%` : '',
        endFuel: b.endFuelLevel !== undefined && b.endFuelLevel !== null ? `${b.endFuelLevel}%` : '',
      };
  };

  // Load data for the currently authenticated vendor host
  const syncInFlight = useRef(false);
  const loadBackendData = useCallback(async () => {
    if (syncInFlight.current || !getStoredToken()) return;
    syncInFlight.current = true;
    try {
      setRefreshing(true);
      setBookingsError('');
      setSyncError('');

      let profileError = null;
      try {
        const user = await vendorApi.getProfile();
        if (user && user.id) {
          setCurrentHost(user);
        }
      } catch (error: any) {
        if (error.status === 401 || error.status === 429) throw error;
        profileError = error;
        console.error('Failed to refresh vendor profile:', error);
      }

      // Fetch fleet, bookings, notifications, earnings, and the host's payable statement in parallel
      const [vehiclesResult, bookingsResult, notifsResult, earningsResult, payablesResult, payoutHistoryResult, payoutAccountsResult] = await Promise.all([
        vendorApi.getVehicles()
          .then((data: any) => ({ data, error: null }))
          .catch((error: any) => ({ data: null, error })),
        vendorApi.getBookings()
          .then((data: any) => ({ data, error: null }))
          .catch((error: any) => ({ data: null, error })),
        vendorApi.getNotifications()
          .then((data: any) => ({ data, error: null }))
          .catch((error: any) => ({ data: null, error })),
        vendorApi.getEarningsSummary()
          .then((data: any) => ({ data, error: null }))
          .catch((error: any) => ({ data: null, error })),
        vendorApi.getPayables({ page: 1, limit: 100 })
          .then((data: any) => ({ data, error: null }))
          .catch((error: any) => ({ data: null, error })),
        vendorApi.getPayoutHistory({ page: 1, limit: 100 })
          .then((data: any) => ({ data, error: null }))
          .catch((error: any) => ({ data: null, error })),
        vendorApi.getPayoutAccounts()
          .then((data: any) => ({ data, error: null }))
          .catch((error: any) => ({ data: null, error })),
      ]);

      const accountRows = payoutAccountsResult.data?.accounts || payoutAccountsResult.data?.data?.accounts || [];
      if (!payoutAccountsResult.error && Array.isArray(accountRows)) setPayoutAccounts(accountRows);

      const fleetRows = Array.isArray(vehiclesResult.data)
        ? vehiclesResult.data
        : Array.isArray(vehiclesResult.data?.vehicles)
        ? vehiclesResult.data.vehicles
        : Array.isArray(vehiclesResult.data?.data)
        ? vehiclesResult.data.data
        : [];
      const fleetById = new Map(fleetRows.map((vehicle: any) => [vehicle.id, vehicle]));

      const bookingsResp = bookingsResult.data;
      const bookingRows = Array.isArray(bookingsResp)
        ? bookingsResp
        : Array.isArray(bookingsResp?.bookings)
        ? bookingsResp.bookings
        : null;

      if (bookingsResult.error) {
        console.error('Failed to load vendor bookings:', bookingsResult.error);
        setBookingsError(bookingsResult.error.message || 'Unable to load bookings. Please sync again.');
      } else if (bookingRows) {
        setBookingsError('');
        // The booking list endpoint omits vehicle media. Join the host's own
        // listings response so the booking cards can use their uploaded photos.
        const bookingsWithVehicleMedia = bookingRows.map((booking: any) => {
          const fleetVehicle = fleetById.get(booking.vehicleId);
          if (!fleetVehicle) return booking;
          return {
            ...booking,
            vehicle: {
              ...(fleetVehicle || {}),
              ...(booking.vehicle || {}),
              media: booking.vehicle?.media?.length ? booking.vehicle.media : (fleetVehicle.media || []),
              coverImageUrl: booking.vehicle?.coverImageUrl || fleetVehicle.coverImageUrl,
              imageUrl: booking.vehicle?.imageUrl || fleetVehicle.imageUrl,
            },
          };
        });
        setBookings(bookingsWithVehicleMedia.map(mapBackendBooking));
      } else {
        const error = new Error('The server returned an unexpected bookings response.');
        console.error(error);
        setBookingsError(error.message);
      }

      const failures = [];
      if (profileError) failures.push('Profile could not be refreshed.');
      if (vehiclesResult.error) failures.push('Vehicles could not be refreshed.');
      if (notifsResult.error) failures.push('Notifications could not be refreshed.');
      if (failures.length) setSyncError(failures.join(' '));

      const notifsResp = notifsResult.data;
      if (Array.isArray(notifsResp)) {
        setNotifications(notifsResp.map((notification: any) => ({
          ...notification,
          isRead: notification.readAt != null,
          unread: notification.readAt == null,
        })));
      } else if ((notifsResp as any)?.notifications) {
        setNotifications((notifsResp as any).notifications.map((notification: any) => ({
          ...notification,
          isRead: notification.readAt != null,
          unread: notification.readAt == null,
        })));
      }

      // Calculate earnings from real verified bookings & backend owner payables
      let loadedVehicles: any[] | null = null;
      if (vehiclesResult.error) {
        console.error('Failed to load vendor vehicles:', vehiclesResult.error);
      } else if (fleetRows.length > 0 || Array.isArray(vehiclesResult.data)) {
        loadedVehicles = fleetRows.map(mapBackendVehicle);
        setVehicles(loadedVehicles);
      }

      let verifiedGrossRevenue = 0;
      let completedGrossRevenue = 0;
      let activeCount = 0;
      let upcomingCount = 0;
      let completedCount = 0;
      let calculatedOwnerEarnings = 0;

      if (Array.isArray(bookingRows)) {
        bookingRows.forEach((b: any) => {
          const isCompleted = b.status === 'COMPLETED';
          const isActive = b.status === 'ACTIVE' || b.status === 'ACTIVE_RENTAL';
          const isUpcoming = b.status === 'CONFIRMED' || b.status === 'UPCOMING';
          const isExpiredOrCancelled = ['EXPIRED', 'CANCELLED', 'DRAFT'].includes(b.status || '');

          if (isActive) activeCount++;
          if (isUpcoming) upcomingCount++;
          if (isCompleted) completedCount++;

          // Only count revenue from verified active/completed/confirmed bookings (never expired/unpaid bookings)
          if (!isExpiredOrCancelled && (isCompleted || isActive || isUpcoming)) {
            const fareAmount = Number(b.totalAmount || b.pricingSnapshot?.customerPayableAmount || 0);
            verifiedGrossRevenue += fareAmount;
            if (isCompleted) completedGrossRevenue += fareAmount;

            if (b.ownerPayable?.netPayableAmount != null) {
              calculatedOwnerEarnings += Number(b.ownerPayable.netPayableAmount);
            }
          }
        });
      }

      // Real backend earnings summary from owner payable ledger
      const earningsData = earningsResult.data;
      const ownerEarnings = earningsData?.totalEarnings != null
        ? Number(earningsData.totalEarnings)
        : (calculatedOwnerEarnings > 0 ? calculatedOwnerEarnings : Math.round(verifiedGrossRevenue * 0.8 * 100) / 100);

      const pendingSettlement = earningsData?.availableBalance != null
        ? Number(earningsData.availableBalance)
        : (earningsData?.pendingPayouts != null ? Number(earningsData.pendingPayouts) : ownerEarnings);

      const totalRevenue = verifiedGrossRevenue > 0 ? verifiedGrossRevenue : (completedGrossRevenue || Math.round(ownerEarnings / 0.8 * 100) / 100);

      setStats({
        totalVehicles: loadedVehicles?.length ?? 0,
        availableVehicles: loadedVehicles?.filter((v: any) => v.status === 'AVAILABLE').length ?? 0,
        activeRentals: activeCount,
        upcomingBookings: upcomingCount,
        completedRentals: completedCount,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        ownerEarnings: Math.round(ownerEarnings * 100) / 100,
        pendingSettlement: Math.round(pendingSettlement * 100) / 100,
      });
      const payablesData = payablesResult.data?.payables || payablesResult.data?.data?.payables || [];
      const payoutRows = payoutHistoryResult.data?.withdrawals || payoutHistoryResult.data?.data?.withdrawals || [];
      const payoutByAmount = new Map((Array.isArray(payoutRows) ? payoutRows : [])
        .filter((payout: any) => payout.status === 'SUCCESS')
        .map((payout: any) => [Number(payout.amount).toFixed(2), payout]));
      const vehicleByBooking = new Map((bookingRows || []).map((booking: any) => [booking.id, booking.vehicle]));
      setLedger(Array.isArray(payablesData) ? payablesData.map((payable: any) => {
        const bookingVehicle = vehicleByBooking.get(payable.bookingId) || {};
        return {
          id: payable.id,
          bookingId: payable.bookingNumber || payable.bookingId,
          vehicleName: `${bookingVehicle.make || ''} ${bookingVehicle.model || ''} ${bookingVehicle.variant || ''}`.trim() || 'Vehicle',
          grossAmount: Number(payable.grossAmount || 0),
          platformFee: Number(payable.platformFee || 0),
          ownerEarning: Number(payable.netPayableAmount || 0),
          status: payable.status === 'PAID' ? 'SETTLED' : 'PENDING',
          payoutStatus: payable.status,
          transactionReference: payoutByAmount.get(Number(payable.netPayableAmount).toFixed(2))?.gatewayReference || null,
          paidAt: payoutByAmount.get(Number(payable.netPayableAmount).toFixed(2))?.processedAt || payable.paidAt || null,
          date: payable.paidAt || payable.createdAt,
        };
      }) : []);
    } catch (err: any) {
      console.error('Backend sync failed:', err);
      setSyncError(err.message || 'Backend data could not be refreshed.');
    } finally {
      syncInFlight.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Check auth session on startup
  useEffect(() => {
    setMounted(true);
    let isSubscribed = true;

    async function checkAuth() {
      try {
        setAuthChecking(true);
        setAuthError('');
        const session = await vendorApi.checkSession();
        if (!isSubscribed) return;

        if (session?.user?.role === 'HOST' && session.user.isPhoneVerified) {
          setIsAuthenticated(true);
          setCurrentHost(session.user);
          await loadBackendData();
        } else {
          if (session?.user && session.user.role !== 'HOST') {
            console.error('Rejected non-HOST account from Vendor Panel.');
            await vendorApi.logout();
          }
          setIsAuthenticated(false);
          setLoading(false);
        }
      } catch (error: any) {
        if (isSubscribed) {
          setAuthError(error.message || 'Could not verify the vendor session. Please try again.');
          setIsAuthenticated(false);
          setLoading(false);
        }
      } finally {
        if (isSubscribed) {
          setAuthChecking(false);
        }
      }
    }

    checkAuth();
    return () => {
      isSubscribed = false;
    };
  }, [loadBackendData]);

  useEffect(() => {
    if (isAuthenticated && (activeTab === 'bookings' || activeTab === 'notifications')) {
      void loadBackendData();
    }
  }, [activeTab, isAuthenticated, loadBackendData]);

  useEffect(() => {
    const handleSessionExpired = () => {
      setIsAuthenticated(false);
      setCurrentHost(null);
      setVehicles([]);
      setBookings([]);
      setNotifications([]);
      navigateTo('/login', 'login');
      setAuthError('Your vendor session expired. Sign in again to continue.');
    };
    window.addEventListener(VENDOR_SESSION_EXPIRED, handleSessionExpired);
    return () => {
      window.removeEventListener(VENDOR_SESSION_EXPIRED, handleSessionExpired);
    };
  }, []);

  // Auth Success Callback from Login / Register
  const handleAuthSuccess = async (user: any) => {
    if (user?.role !== 'HOST') {
      await vendorApi.logout();
      throw new Error('This account is not authorized to access the Vendor Panel.');
    }
    if (!user.isPhoneVerified) {
      throw new Error('Verify your phone number before accessing the Vendor Panel.');
    }
    setAuthError('');
    setIsAuthenticated(true);
    setCurrentHost(user);
    setLoading(true);
    navigateTo('/', 'landing');
    await loadBackendData();
    setLoading(false);
  };

  // Date filtering helper
  const isDateWithinRange = (dateString: any, range: any) => {
    if (!dateString || range === 'ALL') return true;
    const itemDate = new Date(dateString);

    if (range === 'CUSTOM') {
      if (!startDate && !endDate) return true;
      const start = startDate ? new Date(startDate) : new Date('2020-01-01');
      const end = endDate ? new Date(endDate) : new Date();
      end.setHours(23, 59, 59, 999);
      return itemDate >= start && itemDate <= end;
    }

    const now = typeof window !== 'undefined' ? new Date() : new Date('2026-01-01');
    const diffInMs = now.getTime() - itemDate.getTime();
    const diffInDays = diffInMs / (1000 * 60 * 60 * 24);

    if (range === 'TODAY') return diffInDays <= 1 && diffInDays >= 0;
    if (range === '7_DAYS') return diffInDays <= 7 && diffInDays >= 0;
    if (range === '30_DAYS') return diffInDays <= 30 && diffInDays >= 0;
    return true;
  };

  const filteredBookings = useMemo(() => {
    if (!mounted) return bookings;
    return bookings.filter((b: any) => {
      const filterDate = dateFilter === 'CUSTOM'
        ? b.date || b.pickupTime
        : b.createdAt || b.date || b.pickupTime;
      return isDateWithinRange(filterDate, dateFilter);
    });
  }, [bookings, dateFilter, startDate, endDate, mounted]);

  const filteredLedger = useMemo(() => {
    if (!mounted) return ledger;
    return ledger.filter((l: any) => isDateWithinRange(l.date, dateFilter));
  }, [ledger, dateFilter, startDate, endDate, mounted]);

  // Add vehicle with complete backend fields, MinIO photo persistence & document compliance sync
  const handleAddVehicle = async (newVehicle: any) => {
    try {
      setRefreshing(true);
      const uploadErrors: string[] = [];

      // 1. Create base vehicle record
      const created = await vendorApi.createVehicle({
        category: newVehicle.category,
        fuelType: newVehicle.fuelType,
        registrationNumber: newVehicle.registrationNumber,
        make: newVehicle.make,
        model: newVehicle.model,
        variant: newVehicle.variant || undefined,
        manufacturingYear: newVehicle.manufacturingYear ? Number(newVehicle.manufacturingYear) : undefined,
        color: newVehicle.color || undefined,
        seatingCapacity: newVehicle.seatingCapacity ? Number(newVehicle.seatingCapacity) : undefined,
        transmission: newVehicle.transmission || undefined,
        city: newVehicle.city,
        state: newVehicle.state,
        latitude: newVehicle.latitude !== undefined && newVehicle.latitude !== null && newVehicle.latitude !== '' ? Number(newVehicle.latitude) : undefined,
        longitude: newVehicle.longitude !== undefined && newVehicle.longitude !== null && newVehicle.longitude !== '' ? Number(newVehicle.longitude) : undefined,
        hourlyRate: Number(newVehicle.hourlyRate),
        availabilityType: newVehicle.availabilityType,
        driverName: newVehicle.driverName,
        driverPhone: newVehicle.driverPhone,
        driverLicenseNumber: newVehicle.driverLicenseNumber,
        driverLicenseExpiry: newVehicle.driverLicenseExpiry,
        driverHourlyRate: newVehicle.driverHourlyRate,
        driverMinimumHours: newVehicle.driverMinimumHours,
        securityDepositWithDriver: newVehicle.securityDepositWithDriver,
        dailyRate: newVehicle.dailyRate ? Number(newVehicle.dailyRate) : undefined,
        includedKm: newVehicle.includedKm !== '' && newVehicle.includedKm != null ? Number(newVehicle.includedKm) : undefined,
        extraKmRate: newVehicle.extraKmRate !== '' && newVehicle.extraKmRate != null ? Number(newVehicle.extraKmRate) : undefined,
        extraHourRate: newVehicle.extraHourRate ? Number(newVehicle.extraHourRate) : undefined,
        securityDeposit: newVehicle.securityDeposit !== '' && newVehicle.securityDeposit != null ? Number(newVehicle.securityDeposit) : undefined,
        odometerReading: newVehicle.odometerReading !== '' && newVehicle.odometerReading != null ? Number(newVehicle.odometerReading) : undefined,
        description: newVehicle.description || undefined,
      });

      if (!created?.id) {
        throw new Error('Vehicle creation failed on backend server.');
      }

      // 2. Upload and attach photos to the created vehicle
      const photosToAttach: any[] = [];
      if (Array.isArray(newVehicle.photoFiles) && newVehicle.photoFiles.length > 0) {
        for (let i = 0; i < newVehicle.photoFiles.length; i++) {
          const file = newVehicle.photoFiles[i];
          try {
            const uploadRes = await vendorApi.uploadFile(file, {
              category: 'VEHICLE_PHOTO',
              vehicleId: created.id,
            });
            if (uploadRes?.fileUrl && uploadRes?.storageKey) {
              photosToAttach.push({
                fileUrl: uploadRes.fileUrl,
                storageKey: uploadRes.storageKey,
                isPrimary: i === 0,
                sortOrder: i,
              });
            } else {
              uploadErrors.push(`Photo ${file.name} did not return a valid storage reference.`);
            }
          } catch (err: any) {
            console.error('[handleAddVehicle] Photo upload failed:', err);
            uploadErrors.push(`Photo ${file.name}: ${err.message || 'upload failed'}`);
          }
        }
      }

      if (photosToAttach.length > 0) {
        try {
          await vendorApi.attachVehiclePhotos(created.id, photosToAttach);
          console.log(`[handleAddVehicle] Attached ${photosToAttach.length} photos to vehicle ${created.id}`);
        } catch (attachErr: any) {
          console.error('[handleAddVehicle] Failed to attach photos to vehicle:', attachErr);
          uploadErrors.push(`Photo attachment: ${attachErr.message || 'failed'}`);
        }
      }

      // 3. Upload compliance documents if provided
      const docs = newVehicle.documentFiles || {};
      let rcUploadRes = null;
      let insUploadRes = null;
      let pucUploadRes = null;
      let fitUploadRes = null;

      if (docs.rcFile) {
        try {
          rcUploadRes = await vendorApi.uploadFile(docs.rcFile, {
            category: 'VEHICLE_DOCUMENT',
            vehicleId: created.id,
          });
        } catch (err: any) {
          console.error('[handleAddVehicle] RC upload error:', err);
          uploadErrors.push(`Registration document: ${err.message || 'upload failed'}`);
        }
      }

      if (docs.insuranceFile) {
        try {
          insUploadRes = await vendorApi.uploadFile(docs.insuranceFile, {
            category: 'VEHICLE_DOCUMENT',
            vehicleId: created.id,
          });
        } catch (err: any) {
          console.error('[handleAddVehicle] Insurance upload error:', err);
          uploadErrors.push(`Insurance document: ${err.message || 'upload failed'}`);
        }
      }

      if (docs.pucFile) {
        try {
          pucUploadRes = await vendorApi.uploadFile(docs.pucFile, {
            category: 'VEHICLE_DOCUMENT',
            vehicleId: created.id,
          });
        } catch (err: any) {
          console.error('[handleAddVehicle] PUC upload error:', err);
          uploadErrors.push(`PUC document: ${err.message || 'upload failed'}`);
        }
      }

      if (docs.fitnessFile) {
        try {
          fitUploadRes = await vendorApi.uploadFile(docs.fitnessFile, {
            category: 'VEHICLE_DOCUMENT',
            vehicleId: created.id,
          });
        } catch (err: any) {
          console.error('[handleAddVehicle] Fitness upload error:', err);
          uploadErrors.push(`Fitness document: ${err.message || 'upload failed'}`);
        }
      }

      // 4. Sync compliance data (chassis, engine, fastag, expiries & uploaded documents) onto the vehicle record
      await vendorApi.syncVehicleComplianceDetails(created.id, {
        chassisNumber: newVehicle.chassisNumber || undefined,
        engineNumber: newVehicle.engineNumber || undefined,
        fastagId: newVehicle.fastagId || undefined,
        rcExpiryAt: newVehicle.rcExpiryAt || undefined,
        insuranceExpiryAt: newVehicle.insuranceExpiryAt || undefined,
        pucExpiryAt: newVehicle.pucExpiryAt || undefined,
        fitnessExpiryAt: newVehicle.fitnessExpiryAt || undefined,
        rcFileUrl: rcUploadRes?.fileUrl,
        rcStorageKey: rcUploadRes?.storageKey,
        insuranceFileUrl: insUploadRes?.fileUrl,
        insuranceStorageKey: insUploadRes?.storageKey,
        pucFileUrl: pucUploadRes?.fileUrl,
        pucStorageKey: pucUploadRes?.storageKey,
        fitnessFileUrl: fitUploadRes?.fileUrl,
        fitnessStorageKey: fitUploadRes?.storageKey,
      }).catch((err: any) => {
        console.error('[handleAddVehicle] Compliance sync error:', err);
        uploadErrors.push(`Compliance data: ${err.message || 'sync failed'}`);
      });

      // Refresh listings from backend
      await loadBackendData();
      setIsAddVehicleOpen(false);
      setBannerNotice(
        uploadErrors.length
          ? `Vehicle record created, but some files or compliance details were not saved: ${uploadErrors.join('; ')}`
          : `Vehicle ${newVehicle.make} ${newVehicle.model} (${newVehicle.registrationNumber}) created.`
      );
      setTimeout(() => setBannerNotice(''), 10000);
    } catch (err: any) {
      alert(err.message || 'Failed to create vehicle listing.');
    } finally {
      setRefreshing(false);
    }
  };

  // Vehicle Delete Handler
  const handleDeleteVehicle = async (vehicleId: string) => {
    try {
      setRefreshing(true);
      const res = await vendorApi.deleteVehicle(vehicleId);
      setVehicles((prev) => prev.filter((v) => v.id !== vehicleId));
      setBannerNotice(res?.message || 'Vehicle removed or de-listed from live marketplace.');
      setTimeout(() => setBannerNotice(''), 5000);
      await loadBackendData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete vehicle.');
    } finally {
      setRefreshing(false);
    }
  };

  // Save / Update vehicle specs and compliance details
  const handleSaveVehicle = async (updatedVehicle: any) => {
    if (!updatedVehicle.id) return;

    try {
      setRefreshing(true);

      // 1. Update base vehicle specifications via PATCH /vehicles/:id
      const patchPayload: Record<string, any> = {
        ...updatedVehicle.driverSettings,
        make: updatedVehicle.make || undefined,
        model: updatedVehicle.model || undefined,
        variant: updatedVehicle.variant || undefined,
        category: updatedVehicle.category || undefined,
        fuelType: updatedVehicle.fuelType || undefined,
        transmission: updatedVehicle.transmission || undefined,
        color: updatedVehicle.color || undefined,
        seatingCapacity: updatedVehicle.seatingCapacity !== '' && updatedVehicle.seatingCapacity !== undefined ? Number(updatedVehicle.seatingCapacity) : undefined,
        manufacturingYear: updatedVehicle.manufacturingYear !== '' && updatedVehicle.manufacturingYear !== undefined ? Number(updatedVehicle.manufacturingYear) : undefined,
        city: updatedVehicle.city || undefined,
        state: updatedVehicle.state || undefined,
        latitude: updatedVehicle.latitude !== '' && updatedVehicle.latitude !== undefined && updatedVehicle.latitude !== null ? Number(updatedVehicle.latitude) : undefined,
        longitude: updatedVehicle.longitude !== '' && updatedVehicle.longitude !== undefined && updatedVehicle.longitude !== null ? Number(updatedVehicle.longitude) : undefined,
        hourlyRate: updatedVehicle.hourlyRate !== '' && updatedVehicle.hourlyRate !== undefined ? Number(updatedVehicle.hourlyRate) : undefined,
        dailyRate: updatedVehicle.dailyRate !== '' && updatedVehicle.dailyRate !== undefined ? Number(updatedVehicle.dailyRate) : undefined,
        includedKm: updatedVehicle.includedKm !== '' && updatedVehicle.includedKm !== undefined ? Number(updatedVehicle.includedKm) : undefined,
        extraKmRate: updatedVehicle.extraKmRate !== '' && updatedVehicle.extraKmRate !== undefined ? Number(updatedVehicle.extraKmRate) : undefined,
        extraHourRate: updatedVehicle.extraHourRate !== '' && updatedVehicle.extraHourRate !== undefined ? Number(updatedVehicle.extraHourRate) : undefined,
        securityDeposit: updatedVehicle.securityDeposit !== '' && updatedVehicle.securityDeposit !== undefined ? Number(updatedVehicle.securityDeposit) : undefined,
        odometerReading: updatedVehicle.odometerReading !== '' && updatedVehicle.odometerReading !== undefined ? Number(updatedVehicle.odometerReading) : undefined,
        fuelLevel: updatedVehicle.fuelLevel !== '' && updatedVehicle.fuelLevel !== undefined ? Number(updatedVehicle.fuelLevel) : undefined,
        description: updatedVehicle.description !== undefined ? updatedVehicle.description : undefined,
      };

      await vendorApi.updateVehicle(updatedVehicle.id, patchPayload);

      // 2. Synchronize regulatory compliance details (Chassis, Engine, FASTag, Expiries)
      if (
        updatedVehicle.chassisNumber ||
        updatedVehicle.engineNumber ||
        updatedVehicle.fastagId ||
        updatedVehicle.rcExpiryAt ||
        updatedVehicle.insuranceExpiryAt ||
        updatedVehicle.pucExpiryAt ||
        updatedVehicle.fitnessExpiryAt
      ) {
        await vendorApi.syncVehicleComplianceDetails(updatedVehicle.id, {
          chassisNumber: updatedVehicle.chassisNumber || undefined,
          engineNumber: updatedVehicle.engineNumber || undefined,
          fastagId: updatedVehicle.fastagId || undefined,
          rcExpiryAt: updatedVehicle.rcExpiryAt || undefined,
          insuranceExpiryAt: updatedVehicle.insuranceExpiryAt || undefined,
          pucExpiryAt: updatedVehicle.pucExpiryAt || undefined,
          fitnessExpiryAt: updatedVehicle.fitnessExpiryAt || undefined,
        });
      }

      setBannerNotice(`Vehicle specifications and compliance data updated and synchronized!`);
      setTimeout(() => setBannerNotice(''), 5000);

      await loadBackendData();
    } catch (err: any) {
      console.error('Failed to save vehicle specs:', err);
      throw err;
    } finally {
      setRefreshing(false);
    }
  };

  const handleChangeVehicleStatus = async (vehicleId: string, status: 'AVAILABLE' | 'MAINTENANCE' | 'INACTIVE') => {
    await vendorApi.updateVehicleStatus(vehicleId, status);
    const label = status === 'AVAILABLE' ? 'Available' : status === 'MAINTENANCE' ? 'In Maintenance' : 'Unavailable (Inactive)';
    setBannerNotice(`Vehicle status changed to ${label}.`);
    await loadBackendData();
    setTimeout(() => setBannerNotice(''), 5000);
  };

  // Complete return inspection
  const handleConfirmReturn = async (inspection: any) => {
    if (!selectedBookingForInspection) return;
    const targetBooking = selectedBookingForInspection;
    if (!targetBooking.dbId) throw new Error('Booking reference is missing; return was not submitted.');
    await vendorApi.completeInspection(targetBooking.dbId, inspection);
    await loadBackendData();
    setSelectedBookingForInspection(null);
    setBannerNotice('Return inspection saved by the backend.');
    setTimeout(() => setBannerNotice(''), 5000);
  };

  // Pickup inspection & Handover
  const handleConfirmPickup = async (inspection: any) => {
    if (!selectedBookingForInspection) return;
    const targetBooking = selectedBookingForInspection;
    if (!targetBooking.dbId) throw new Error('Booking reference is missing; pickup was not submitted.');
    await vendorApi.startPickupInspection(targetBooking.dbId, inspection);
    await loadBackendData();
    setSelectedBookingForInspection(null);
    setBannerNotice('Pickup inspection saved by the backend.');
    setTimeout(() => setBannerNotice(''), 5000);
  };

  // Update profile
  const handleUpdateProfile = async (updated: any) => {
    const saved = await vendorApi.updateProfile({
      name: updated.name,
      email: updated.email,
      ownerProfile: {
        ownerType: updated.ownerType,
        businessName: updated.businessName,
        businessRegistrationNumber: updated.businessRegNumber,
        taxId: updated.taxId,
      },
    });
    const updatedUser = saved?.user || saved?.data || saved;
    setCurrentHost((prev: any) => ({ ...prev, ...updatedUser }));
  };

  const handleLogout = async () => {
    await vendorApi.logout();
    setIsAuthenticated(false);
    setCurrentHost(null);
    setVehicles([]);
    setBookings([]);
    setNotifications([]);
    navigateTo('/host', 'landing');
  };

  // Dynamic counter badges for sidebar
  const counts = {
    vehicles: vehicles.length,
    activeRentals: bookings.filter((b) => b.status === 'ACTIVE' || b.status === 'RETURN_PENDING').length,
    upcomingBookings: bookings.filter((b) => b.status === 'UPCOMING' || b.status === 'CONFIRMED').length,
    pendingInspections: bookings.filter((b) => b.status === 'RETURN_PENDING' || b.status === 'PICKUP_PENDING').length,
    unreadNotifications: notifications.filter((n) => n.unread ?? !n.readAt).length,
  };

  const legalMatch = window.location.pathname.match(/^\/legal\/([^/]+)\/?$/);
  if (legalMatch) {
    return <VendorLegalPage slug={decodeURIComponent(legalMatch[1])} />;
  }

  // 1. Session verification loading state
  if (authChecking) {
    return (
      <>
        <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center gap-3 text-slate-300 select-none">
          <RefreshCw className="h-8 w-8 animate-spin text-[#FF7A00]" />
          <p className="text-xs font-bold tracking-wider uppercase text-slate-500">
            Verifying CountryDrive Partner Session...
          </p>
        </div>
        <CookieConsent />
      </>
    );
  }

  // 2. Unauthenticated state or Landing Page view
  if (!isAuthenticated) {
    if (authViewMode === 'login' || authViewMode === 'register') {
      return (
        <div className="min-h-screen bg-[#F8FAFC]">
          <CookieConsent />
          <VendorAuthScreen
            onAuthSuccess={handleAuthSuccess}
            sessionError={authError}
            initialMode={authViewMode}
            onBackToLanding={handleBackToLanding}
          />
        </div>
      );
    }

    // Default public view: Premium Host Landing Page
    return (
      <>
        <CookieConsent />
        <HostLandingPage
          onStartHosting={handleStartHosting}
          onHostLogin={handleHostLogin}
          onGoToDashboard={() => navigateTo('/', 'landing')}
          isAuthenticated={false}
          currentHost={null}
        />
      </>
    );
  }

  // 3. Authenticated state: If user is explicitly on /host, render the Host Landing Page with "Go to Dashboard" button
  if (currentPath === '/host') {
    return (
      <>
        <CookieConsent />
        <HostLandingPage
          onStartHosting={handleStartHosting}
          onHostLogin={handleHostLogin}
          onGoToDashboard={() => navigateTo('/', 'landing')}
          isAuthenticated={true}
          currentHost={currentHost}
        />
      </>
    );
  }

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-slate-900 overflow-hidden font-sans">
      {/* 1. Left Persistent Sidebar */}
      <VendorSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentHost={currentHost}
        onOpenAddVehicle={() => setIsAddVehicleOpen(true)}
        onLogout={handleLogout}
        counts={counts}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />

      {/* 2. Main Content Right Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#F8FAFC]">
        {/* Top Header Bar */}
        <header className="h-16 shrink-0 border-b border-slate-200 bg-white px-4 sm:px-6 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger Drawer Trigger */}
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Breadcrumb Navigation */}
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <span className="hidden sm:inline">CountryDrive</span>
              <ChevronRight className="h-3 w-3 text-slate-300 hidden sm:inline" />
              <span className="font-bold text-slate-900 capitalize">
                {activeTab.replace('_', ' ')}
              </span>
            </div>
          </div>

          {/* Right Header CTAs & Status */}
          <div className="flex items-center gap-3">
            {/* Live Synchronized Pill */}
            <div className={`hidden md:flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${syncError || bookingsError ? 'border-rose-200 bg-rose-50 text-rose-700' : refreshing ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${syncError || bookingsError ? 'bg-rose-500' : refreshing ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
              {syncError || bookingsError ? 'Sync issues' : refreshing ? 'Syncing' : 'Backend connected'}
            </div>

            {/* Date Filter Dropdown */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-600 font-medium">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="bg-transparent outline-none text-slate-800 font-semibold cursor-pointer text-xs"
              >
                <option value="30_DAYS">Last 30 Days</option>
                <option value="7_DAYS">Last 7 Days</option>
                <option value="TODAY">Today</option>
                <option value="ALL">All Time</option>
              </select>
            </div>

            {/* Refresh / Sync Live Button */}
            <button
              type="button"
              onClick={() => loadBackendData()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition"
              title="Sync live data with backend"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#FF7A00] ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{refreshing ? 'Syncing...' : 'Sync'}</span>
            </button>

            {/* Notifications Bell */}
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
              title="View Notifications"
            >
              <Bell className="h-4 w-4" />
              {counts.unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </button>

            {/* Primary Add Vehicle CTA */}
            <button
              type="button"
              onClick={() => setIsAddVehicleOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF7900] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#E86B00] transition active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Add Vehicle</span>
            </button>
          </div>
        </header>

        {/* Global Action Banner */}
        {bannerNotice && (
          <div className="bg-emerald-600 text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span>{bannerNotice}</span>
            </div>
            <button onClick={() => setBannerNotice('')} className="text-emerald-100 hover:text-white">
              ✕
            </button>
          </div>
        )}

        {/* Scrollable View Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <CookieConsent />
          <div className="max-w-7xl mx-auto">
            {loading ? (
              <div className="flex h-96 flex-col items-center justify-center gap-3">
                <RefreshCw className="h-8 w-8 animate-spin text-[#FF7A00]" />
                <p className="text-sm font-semibold text-slate-600">Loading Vendor Fleet & Backend Data...</p>
              </div>
            ) : (
              <section className="min-w-0">
                {syncError && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{syncError}</p>}
                {activeTab === 'overview' && (
                  <OverviewTab
                    stats={stats}
                    bookings={bookings}
                    bookingsError={bookingsError}
                    onOpenInspection={(booking: any) => setSelectedBookingForInspection(booking)}
                  />
                )}

                {activeTab === 'vehicles' && (
                  <VehiclesTab
                    vehicles={vehicles}
                    onOpenAddModal={() => setIsAddVehicleOpen(true)}
                    onSaveVehicle={handleSaveVehicle}
                    onUpdateVehicle={handleSaveVehicle}
                    onChangeVehicleStatus={handleChangeVehicleStatus}
                    onDeleteVehicle={handleDeleteVehicle}
                    onResubmitVehicle={handleSaveVehicle}
                    onRefresh={() => loadBackendData()}
                  />
                )}

                {activeTab === 'bookings' && (
                  <BookingsTab
                    bookings={filteredBookings}
                    onRaiseTicket={openBookingSupport}
                    bookingsError={bookingsError}
                    isRefreshing={refreshing}
                    onRefresh={() => loadBackendData()}
                    onOpenInspection={(booking: any) => setSelectedBookingForInspection(booking)}
                  />
                )}

                {activeTab === 'active_rentals' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">Active & Ongoing Rentals</h2>
                        <p className="text-xs text-slate-500 mt-1">
                          Live trips currently in progress. Perform vehicle return inspections upon customer drop-off.
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-100 text-emerald-800 font-bold px-3 py-1 text-xs">
                        {counts.activeRentals} Vehicles on the Road
                      </span>
                    </div>

                    <BookingsTab
                      bookings={bookings.filter((b) => b.status === 'ACTIVE' || b.status === 'RETURN_PENDING')}
                      bookingsError={bookingsError}
                      isRefreshing={refreshing}
                      onRefresh={() => loadBackendData()}
                      onOpenInspection={(booking: any) => setSelectedBookingForInspection(booking)}
                      onRaiseTicket={openBookingSupport}
                    />
                  </div>
                )}

                {activeTab === 'inspections' && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h2 className="text-lg font-bold text-slate-900">Pickup & Return Inspection Hub</h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Verify vehicle exterior condition, odometer readings, and fuel levels prior to customer departure and upon vehicle return.
                      </p>
                    </div>

                    <BookingsTab
                      bookings={bookings.filter(
                        (b) => b.status === 'CONFIRMED' || b.status === 'ACTIVE' || b.status === 'RETURN_PENDING'
                      )}
                      bookingsError={bookingsError}
                      isRefreshing={refreshing}
                      onRefresh={() => loadBackendData()}
                      onOpenInspection={(booking: any) => setSelectedBookingForInspection(booking)}
                    />
                  </div>
                )}

                {activeTab === 'earnings' && (
                  <EarningsTab
                    ledger={filteredLedger}
                    stats={stats}
                    bankDetails={currentHost.bankDetails}
                  />
                )}

                {activeTab === 'settlements' && (
                  <SettlementsTab
                    ledger={filteredLedger}
                    currentHost={currentHost}
                  />
                )}

                {activeTab === 'reviews' && (
                  <ReviewsTab vehicles={vehicles} />
                )}

                {activeTab === 'notifications' && (
                  <NotificationsTab
                    notifications={notifications}
                    onRefresh={() => loadBackendData()}
                    onNotificationRead={(id) => {
                      setNotifications((prev) =>
                        prev.map((n) => (n.id === id ? { ...n, unread: false, isRead: true } : n))
                      );
                    }}
                  />
                )}

                {activeTab === 'support' && (
                  <VendorReportsAndSupportTab
                    initialBookingId={supportBookingId}
                    bookings={bookings}
                    ledger={filteredLedger}
                    vehicles={vehicles}
                    notifications={notifications}
                    onUpdateNotifications={setNotifications}
                  />
                )}

                {activeTab === 'profile' && (
                  <VendorProfileAndSettingsTab
                    ownerData={currentHost}
                    payoutAccounts={payoutAccounts}
                    onUpdateProfile={handleUpdateProfile}
                    onLogout={handleLogout}
                  />
                )}

                {activeTab === 'kyc' && (
                  <KycTab currentHost={currentHost} />
                )}

                {activeTab === 'settings' && (
                  <VendorProfileAndSettingsTab
                    ownerData={currentHost}
                    payoutAccounts={payoutAccounts}
                    onUpdateProfile={handleUpdateProfile}
                    onLogout={handleLogout}
                  />
                )}
              </section>
            )}
          </div>
          <footer className="mx-auto mt-10 max-w-7xl border-t border-slate-200 pt-5 text-xs text-slate-500">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p>© {new Date().getFullYear()} CountryDrive</p>
              <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Vendor legal and support">
                <a className="hover:text-[#FF7A00]" href="/legal/vendor-terms">Vendor Terms</a>
                <a className="hover:text-[#FF7A00]" href="/legal/privacy">Privacy Policy</a>
                <a className="hover:text-[#FF7A00]" href="/legal/cookies">Cookie Policy</a>
                <a className="hover:text-[#FF7A00]" href="/legal/commission-payouts">Payouts &amp; Commission</a>
                <a className="hover:text-[#FF7A00]" href="/legal/vendor-cancellations">Cancellation &amp; Claims</a>
                <a className="hover:text-[#FF7A00]" href="/legal/contact">Support</a>
              </nav>
              </div>
              <div>
                <button
                  type="button"
                  className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:border-orange-300 hover:bg-orange-50 hover:text-[#C2410C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7A00]"
                  onClick={() => window.dispatchEvent(new Event('countrydrive:open-cookie-settings'))}
                >
                  Cookie settings
                </button>
              </div>
            </div>
          </footer>
        </main>
      </div>

      {/* Return & Pickup Inspection Modal */}
      {selectedBookingForInspection && (
        <InspectionModal
          booking={selectedBookingForInspection}
          onClose={() => setSelectedBookingForInspection(null)}
          onConfirm={handleConfirmReturn}
          onConfirmPickup={handleConfirmPickup}
        />
      )}

      {/* Multi-Step Add Vehicle Wizard Modal */}
      {isAddVehicleOpen && (
        <AddVehicleModal
          onClose={() => setIsAddVehicleOpen(false)}
          onAddVehicle={handleAddVehicle}
        />
      )}
    </div>
  );
}
