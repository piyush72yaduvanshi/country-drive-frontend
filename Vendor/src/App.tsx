import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { vendorApi } from './lib/api';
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
import CookieConsent from './components/CookieConsent';
import VendorLegalPage from './components/VendorLegalPage';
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

export default function VendorDashboard() {
  const [mounted, setMounted] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Authenticated Real Host State
  const [currentHost, setCurrentHost] = useState<any>(null);

  const [stats, setStats] = useState<any>({});
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [bookingsError, setBookingsError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [ledger, setLedger] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Filter States
  const [dateFilter, setDateFilter] = useState('30_DAYS');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals
  const [selectedBookingForInspection, setSelectedBookingForInspection] = useState<any>(null);
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
  const [bannerNotice, setBannerNotice] = useState('');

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
    const primaryImg = primaryMedia?.fileUrl || primaryMedia?.url || '';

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
      rearPhoto: orderedMedia[1]?.fileUrl || null,
      leftPhoto: orderedMedia[2]?.fileUrl || null,
      rightPhoto: orderedMedia[3]?.fileUrl || null,
      interiorPhoto: orderedMedia[4]?.fileUrl || null,
      dashboardPhoto: orderedMedia[5]?.fileUrl || null,
      rejectionReason: v.rejectionReason || null,
      totalTrips: v._count?.bookings ?? null,
      totalEarned: null,
    };
  };

  // Map backend booking to UI booking shape
  const mapBackendBooking = (b: any) => {
    const gross = b.totalAmount != null ? Number(b.totalAmount) : null;

    let uiStatus = b.status;
    if (b.status === 'ACTIVE_RENTAL') uiStatus = 'ACTIVE';
    if (b.status === 'RETURN_INSPECTION') uiStatus = 'RETURN_PENDING';

    return {
      id: b.bookingNumber || b.id,
      dbId: b.id,
      vehicleId: b.vehicleId,
      vehicleName: `${b.vehicle?.make || ''} ${b.vehicle?.model || ''}`.trim() || 'Vehicle',
      customerName: b.customer?.name || 'Customer',
      customerId: b.customer?.id || null,
      customerPhone: b.customer?.phone || '',
      customerEmail: b.customer?.email || '',
      faceVerified: Boolean(b.isKycVerifiedAtBooking || b.customer?.customerProfile?.isKycVerified),
      pickupTime: b.startAt ? new Date(b.startAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '',
      returnTime: b.endAt ? new Date(b.endAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '',
      date: b.startAt ? b.startAt.split('T')[0] : '',
      createdAt: b.createdAt || null,
      status: uiStatus,
      rawStatus: b.status,
      startOdometer: b.startOdometer !== undefined && b.startOdometer !== null ? Number(b.startOdometer) : null,
      allowedKm: Number(b.allowedKm || b.vehicle?.includedKm || 0),
      grossAmount: gross,
      paymentStatus: b.paymentStatus || '',
      ownerShare: null,
      platformShare: null,
      rentalSession: b.rentalSession || null,
      startFuel: b.startFuelLevel !== undefined && b.startFuelLevel !== null ? `${b.startFuelLevel}%` : '',
      endFuel: b.endFuelLevel !== undefined && b.endFuelLevel !== null ? `${b.endFuelLevel}%` : '',
    };
  };

  // Load data for the currently authenticated vendor host
  const loadBackendData = useCallback(async () => {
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
        profileError = error;
        console.error('Failed to refresh vendor profile:', error);
      }

      // Fetch fleet, bookings, and notifications in parallel
      const [vehiclesResult, bookingsResult, notifsResult] = await Promise.all([
      vendorApi.getVehicles()
        .then((data: any) => ({ data, error: null }))
        .catch((error: any) => ({ data: null, error })),
      vendorApi.getBookings()
        .then((data: any) => ({ data, error: null }))
        .catch((error: any) => ({ data: null, error })),
      vendorApi.getNotifications()
        .then((data: any) => ({ data, error: null }))
        .catch((error: any) => ({ data: null, error })),
      ]);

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
        setBookings(bookingRows.map(mapBackendBooking));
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

      // Calculate earnings from real bookings (80% owner, 20% platform)
      let loadedVehicles: any[] | null = null;
      if (vehiclesResult.error) {
        console.error('Failed to load vendor vehicles:', vehiclesResult.error);
      } else if (Array.isArray(vehiclesResult.data)) {
        loadedVehicles = vehiclesResult.data.map(mapBackendVehicle);
        setVehicles(loadedVehicles);
      }

      let totalRevenue = 0;
      let activeCount = 0;
      let upcomingCount = 0;
      let completedCount = 0;

      if (Array.isArray(bookingRows)) {
        bookingRows.forEach((b: any) => {
          const gross = Number(b.totalAmount || 0);
          if (gross > 0) {
            totalRevenue += gross;
          }
          if (b.status === 'ACTIVE' || b.status === 'ACTIVE_RENTAL') activeCount++;
          if (['CONFIRMED', 'UPCOMING', 'PAYMENT_PENDING'].includes(b.status || '')) upcomingCount++;
          if (b.status === 'COMPLETED') completedCount++;
        });
      }

      const ownerEarnings = Math.round(totalRevenue * 0.8 * 100) / 100;
      const platformCommission = Math.round(totalRevenue * 0.2 * 100) / 100;

      setStats({
        totalVehicles: loadedVehicles?.length ?? 0,
        availableVehicles: loadedVehicles?.filter((v: any) => v.status === 'AVAILABLE').length ?? 0,
        activeRentals: activeCount,
        upcomingBookings: upcomingCount,
        completedRentals: completedCount,
        totalRevenue,
        ownerEarnings,
        platformCommission,
        pendingSettlement: ownerEarnings, // In development, all earnings are considered pending
      });
      setLedger([]);
    } catch (err: any) {
      console.error('Backend sync failed:', err);
      setSyncError(err.message || 'Backend data could not be refreshed.');
    } finally {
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

        if (session?.user?.role === 'HOST') {
          setIsAuthenticated(true);
          setCurrentHost(session.user);
          await loadBackendData();
        } else {
          if (session?.user) {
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
    if (isAuthenticated && activeTab === 'bookings') {
      void loadBackendData();
    }
  }, [activeTab, isAuthenticated, loadBackendData]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void loadBackendData();
    };
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [isAuthenticated, loadBackendData]);

  // Auth Success Callback from Login / Register
  const handleAuthSuccess = async (user: any) => {
    if (user?.role !== 'HOST') {
      await vendorApi.logout();
      throw new Error('This account is not authorized to access the Vendor Panel.');
    }
    setAuthError('');
    setIsAuthenticated(true);
    setCurrentHost(user);
    setLoading(true);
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
          <RefreshCw className="h-8 w-8 animate-spin text-indigo-500" />
          <p className="text-xs font-bold tracking-wider uppercase text-slate-400">
            Verifying CountryDrive Partner Session...
          </p>
        </div>
        <CookieConsent />
      </>
    );
  }

  // 2. Unauthenticated state: Render VendorAuthScreen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 p-4">
        <CookieConsent />
        <VendorAuthScreen onAuthSuccess={handleAuthSuccess} sessionError={authError} />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 overflow-hidden font-sans">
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
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-slate-50">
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
              <RefreshCw className={`h-3.5 w-3.5 text-indigo-600 ${refreshing ? 'animate-spin' : ''}`} />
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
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
                <RefreshCw className="h-8 w-8 animate-spin text-indigo-600" />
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
                    onDeleteVehicle={handleDeleteVehicle}
                    onResubmitVehicle={handleSaveVehicle}
                    onRefresh={() => loadBackendData()}
                  />
                )}

                {activeTab === 'bookings' && (
                  <BookingsTab
                    bookings={filteredBookings}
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
                <a className="hover:text-indigo-700" href="/legal/vendor-terms">Vendor Terms</a>
                <a className="hover:text-indigo-700" href="/legal/privacy">Privacy Policy</a>
                <a className="hover:text-indigo-700" href="/legal/cookies">Cookie Policy</a>
                <a className="hover:text-indigo-700" href="/legal/commission-payouts">Payouts &amp; Commission</a>
                <a className="hover:text-indigo-700" href="/legal/vendor-cancellations">Cancellation &amp; Claims</a>
                <a className="hover:text-indigo-700" href="/legal/contact">Support</a>
              </nav>
              </div>
              <div>
                <button
                  type="button"
                  className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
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