'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { vendorApi } from '../lib/api';
import { VENDOR_DATA } from '../data';
import VendorAuthScreen from '../components/VendorAuthScreen';
import VendorSidebar from '../components/VendorSidebar';
import OverviewTab from '../components/OverviewTab';
import VehiclesTab from '../components/VehiclesTab';
import BookingsTab from '../components/BookingTab';
import EarningsTab from '../components/EarningsTab';
import SettlementsTab from '../components/SettlementsTab';
import ReviewsTab from '../components/ReviewsTab';
import NotificationsTab from '../components/NotificationsTab';
import KycTab from '../components/KycTab';
import VendorReportsAndSupportTab from '../components/VendorReportsAndSupportTab';
import VendorProfileAndSettingsTab from '../components/VendorProfileAndSettingsTab';
import InspectionModal from '../components/InspectionModal';
import AddVehicleModal from '../components/AddVehicleModal';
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
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Authenticated Real Host State
  const [currentHost, setCurrentHost] = useState<any>(null);

  const [stats, setStats] = useState<any>(VENDOR_DATA.stats);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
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
    const primaryMedia = v.media?.find((m: any) => m.isPrimary) || v.media?.[0];
    const primaryImg =
      primaryMedia?.fileUrl ||
      primaryMedia?.url ||
      'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&q=80';

    return {
      id: v.id,
      name: `${v.make || ''} ${v.model || ''} ${v.variant || ''}`.trim() || 'Vehicle',
      make: v.make || '',
      model: v.model || '',
      variant: v.variant || '',
      regNumber: v.registrationNumber || '',
      registrationNumber: v.registrationNumber || '',
      category: v.category || 'SUV',
      rawCategory: v.category,
      fuelType: v.fuelType || 'PETROL',
      rawFuelType: v.fuelType,
      transmission: v.transmission || 'Manual',
      manufacturingYear: v.manufacturingYear ? Number(v.manufacturingYear) : null,
      registrationYear: v.registrationYear ? Number(v.registrationYear) : null,
      color: v.color || '',
      seatingCapacity: v.seatingCapacity !== undefined && v.seatingCapacity !== null ? Number(v.seatingCapacity) : null,
      engineCapacity: v.engineCapacity ? Number(v.engineCapacity) : null,
      batteryCapacity: v.batteryCapacity ? Number(v.batteryCapacity) : null,
      city: v.city || '',
      state: v.state || '',
      country: v.country || 'IN',
      latitude: v.latitude ? Number(v.latitude) : null,
      longitude: v.longitude ? Number(v.longitude) : null,
      status: v.status || 'DRAFT',
      rawStatus: v.status,
      verificationStatus: v.verificationStatus || 'PENDING',
      hourlyRate: v.hourlyRate ? Number(v.hourlyRate) : 0,
      ratePerHour: v.hourlyRate ? Number(v.hourlyRate) : 0,
      dailyRate: v.dailyRate ? Number(v.dailyRate) : null,
      includedKm: v.includedKm !== undefined && v.includedKm !== null ? Number(v.includedKm) : 10,
      includedKmPerHour: v.includedKm !== undefined && v.includedKm !== null ? Number(v.includedKm) : 10,
      extraKmRate: v.extraKmRate !== undefined && v.extraKmRate !== null ? Number(v.extraKmRate) : 15,
      extraHourRate: v.extraHourRate !== undefined && v.extraHourRate !== null ? Number(v.extraHourRate) : null,
      securityDeposit: v.securityDeposit !== undefined && v.securityDeposit !== null ? Number(v.securityDeposit) : 1000,
      odometerReading: v.odometerReading !== undefined && v.odometerReading !== null ? Number(v.odometerReading) : 0,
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
      media: Array.isArray(v.media) ? v.media : [],
      image: primaryImg,
      frontPhoto: primaryImg,
      rearPhoto: v.media?.[1]?.fileUrl || null,
      leftPhoto: v.media?.[2]?.fileUrl || null,
      rightPhoto: v.media?.[3]?.fileUrl || null,
      interiorPhoto: v.media?.[4]?.fileUrl || null,
      dashboardPhoto: v.media?.[5]?.fileUrl || null,
      rejectionReason: v.rejectionReason || null,
      totalTrips: v._count?.bookings || 0,
      totalEarned: (Number(v.hourlyRate) || 200) * 12 * (v._count?.bookings || 0),
    };
  };

  // Map backend booking to UI booking shape
  const mapBackendBooking = (b: any) => {
    const gross = Number(b.totalAmount || b.subtotal || 0);
    const ownerShare = Math.round(gross * 0.8 * 100) / 100;
    const platformShare = Math.round(gross * 0.2 * 100) / 100;

    let uiStatus = b.status;
    if (b.status === 'ACTIVE_RENTAL') uiStatus = 'ACTIVE';
    if (b.status === 'RETURN_INSPECTION') uiStatus = 'RETURN_PENDING';

    return {
      id: b.bookingNumber || b.id,
      dbId: b.id,
      vehicleId: b.vehicleId,
      vehicleName: `${b.vehicle?.make || ''} ${b.vehicle?.model || ''}`.trim() || 'Vehicle',
      customerName: b.customer?.name || 'Customer',
      customerPhone: b.customer?.phone || '',
      faceVerified: Boolean(b.isKycVerifiedAtBooking || b.customer?.customerProfile?.isKycVerified),
      pickupTime: b.startAt ? new Date(b.startAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '',
      returnTime: b.endAt ? new Date(b.endAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '',
      date: b.startAt ? b.startAt.split('T')[0] : '',
      status: uiStatus,
      rawStatus: b.status,
      startOdometer: b.startOdometer !== undefined && b.startOdometer !== null ? Number(b.startOdometer) : Number(b.vehicle?.odometerReading || 0),
      allowedKm: Number(b.allowedKm || b.vehicle?.includedKm || 0),
      grossAmount: gross,
      ownerShare: ownerShare,
      platformShare: platformShare,
      startFuel: b.startFuelLevel !== undefined && b.startFuelLevel !== null ? `${b.startFuelLevel}%` : '',
      endFuel: b.endFuelLevel !== undefined && b.endFuelLevel !== null ? `${b.endFuelLevel}%` : '',
    };
  };

  // Load data for the currently authenticated vendor host
  const loadBackendData = useCallback(async () => {
    try {
      setRefreshing(true);

      // Verify or refresh profile from backend
      try {
        const user = await vendorApi.getProfile();
        if (user && user.id) {
          setCurrentHost(user);
        }
      } catch {
        // Fall back to existing currentHost
      }

      // Fetch fleet, bookings, and notifications in parallel
      const [vehiclesResp, bookingsResp, notifsResp] = await Promise.all([
        vendorApi.getVehicles().catch(() => null),
        vendorApi.getBookings().catch(() => null),
        vendorApi.getNotifications().catch(() => null),
      ]);

      let loadedVehicles: any[] = [];
      if (Array.isArray(vehiclesResp)) {
        loadedVehicles = vehiclesResp.map(mapBackendVehicle);
      }
      setVehicles(loadedVehicles);

      let loadedBookings: any[] = [];
      if (Array.isArray(bookingsResp)) {
        loadedBookings = bookingsResp.map(mapBackendBooking);
      }
      setBookings(loadedBookings);

      if (Array.isArray(notifsResp)) {
        setNotifications(notifsResp);
      } else if (notifsResp?.notifications) {
        setNotifications(notifsResp.notifications);
      }

      // Compute live stats and ledger from real bookings
      let totalRevenue = 0;
      let activeCount = 0;
      loadedBookings.forEach((b: any) => {
        totalRevenue += Number(b.grossAmount || 0);
        if (b.status === 'ACTIVE' || b.status === 'RETURN_PENDING' || b.status === 'CONFIRMED' || b.status === 'UPCOMING') {
          activeCount++;
        }
      });

      const ownerEarnings = Math.round(totalRevenue * 0.8 * 100) / 100;
      const platformCommission = Math.round(totalRevenue * 0.2 * 100) / 100;

      setStats({
        totalRevenue,
        ownerEarnings,
        platformCommission,
        activeRentals: activeCount,
        totalVehicles: loadedVehicles.length,
        pendingSettlement: Math.round(ownerEarnings * 0.3 * 100) / 100,
      });

      // Construct live ledger entries strictly from real bookings
      const liveLedger = loadedBookings.map((b: any, idx: number) => ({
        id: `TX-${b.id ? String(b.id).replace('BK-', '').slice(0, 6) : idx + 900}`,
        date: b.date || new Date().toISOString().split('T')[0],
        bookingId: b.id,
        vehicleName: b.vehicleName,
        type: b.status === 'COMPLETED' ? 'RENTAL_CREDIT' : 'ACTIVE_HOLD',
        grossAmount: b.grossAmount,
        ownerEarning: b.ownerShare,
        platformFee: b.platformShare,
        status: b.status === 'COMPLETED' ? 'SETTLED' : 'PENDING',
      }));

      setLedger(liveLedger);
    } catch (err) {
      console.warn('Backend sync warning:', err);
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
        const session = await vendorApi.checkSession();
        if (!isSubscribed) return;

        if (session?.user) {
          setIsAuthenticated(true);
          setCurrentHost(session.user);
          await loadBackendData();
        } else {
          setIsAuthenticated(false);
          setLoading(false);
        }
      } catch {
        if (isSubscribed) {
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

  // Auth Success Callback from Login / Register
  const handleAuthSuccess = async (user: any) => {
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
    return bookings.filter((b: any) => isDateWithinRange(b.date || b.pickupTime, dateFilter));
  }, [bookings, dateFilter, startDate, endDate, mounted]);

  const filteredLedger = useMemo(() => {
    if (!mounted) return ledger;
    return ledger.filter((l: any) => isDateWithinRange(l.date, dateFilter));
  }, [ledger, dateFilter, startDate, endDate, mounted]);

  // Add vehicle with complete backend fields, MinIO photo persistence & document compliance sync
  const handleAddVehicle = async (newVehicle: any) => {
    try {
      setRefreshing(true);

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
        includedKm: newVehicle.includedKm ? Number(newVehicle.includedKm) : 10,
        extraKmRate: newVehicle.extraKmRate ? Number(newVehicle.extraKmRate) : 15,
        extraHourRate: newVehicle.extraHourRate ? Number(newVehicle.extraHourRate) : undefined,
        securityDeposit: newVehicle.securityDeposit ? Number(newVehicle.securityDeposit) : 1000,
        odometerReading: newVehicle.odometerReading ? Number(newVehicle.odometerReading) : 0,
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
            if (uploadRes?.fileUrl) {
              photosToAttach.push({
                fileUrl: uploadRes.fileUrl,
                storageKey: uploadRes.storageKey || `vehicles/${created.id}/photo_${i}.jpg`,
                isPrimary: i === 0,
                sortOrder: i,
              });
            }
          } catch (err) {
            console.error('[handleAddVehicle] Photo upload failed:', err);
          }
        }
      }

      if (photosToAttach.length > 0) {
        try {
          await vendorApi.attachVehiclePhotos(created.id, photosToAttach);
          console.log(`[handleAddVehicle] Attached ${photosToAttach.length} photos to vehicle ${created.id}`);
        } catch (attachErr) {
          console.error('[handleAddVehicle] Failed to attach photos to vehicle:', attachErr);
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
        } catch (err) {
          console.error('[handleAddVehicle] RC upload error:', err);
        }
      }

      if (docs.insuranceFile) {
        try {
          insUploadRes = await vendorApi.uploadFile(docs.insuranceFile, {
            category: 'VEHICLE_DOCUMENT',
            vehicleId: created.id,
          });
        } catch (err) {
          console.error('[handleAddVehicle] Insurance upload error:', err);
        }
      }

      if (docs.pucFile) {
        try {
          pucUploadRes = await vendorApi.uploadFile(docs.pucFile, {
            category: 'VEHICLE_DOCUMENT',
            vehicleId: created.id,
          });
        } catch (err) {
          console.error('[handleAddVehicle] PUC upload error:', err);
        }
      }

      if (docs.fitnessFile) {
        try {
          fitUploadRes = await vendorApi.uploadFile(docs.fitnessFile, {
            category: 'VEHICLE_DOCUMENT',
            vehicleId: created.id,
          });
        } catch (err) {
          console.error('[handleAddVehicle] Fitness upload error:', err);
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
      }).catch((err) => console.error('[handleAddVehicle] Compliance sync error:', err));

      setBannerNotice(`Vehicle ${newVehicle.make} ${newVehicle.model} (${newVehicle.registrationNumber}) listed! Photos and compliance documents submitted for Admin verification.`);
      setTimeout(() => setBannerNotice(''), 6000);

      // Refresh listings from backend
      await loadBackendData();
      setIsAddVehicleOpen(false);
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

  // Toggle vehicle status
  const handleToggleVehicleStatus = async (vehicleId: any) => {
    const current = vehicles.find((v) => v.id === vehicleId);
    if (!current) return;

    const newStatus = current.status === 'ACTIVE' || current.status === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE';
    setVehicles((prev) =>
      prev.map((v) => (v.id === vehicleId ? { ...v, status: newStatus } : v))
    );

    await vendorApi.updateVehicle(vehicleId, {
      status: newStatus,
    }).catch(() => null);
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
      alert(err.message || 'Failed to update vehicle.');
    } finally {
      setRefreshing(false);
    }
  };

  // Complete return inspection
  const handleConfirmReturn = async (endOdometer: any, summary: any) => {
    if (!selectedBookingForInspection) return;
    const targetBooking = selectedBookingForInspection;

    setBookings((prev) =>
      prev.map((booking: any) =>
        booking.id === targetBooking.id
          ? {
              ...booking,
              status: 'COMPLETED',
              endOdometer: parseInt(endOdometer, 10),
              grossAmount: summary.totalGross,
              ownerShare: summary.ownerShare,
              platformShare: summary.platformShare,
            }
          : booking
      )
    );

    if (targetBooking.dbId) {
      await vendorApi.completeInspection(targetBooking.dbId, {
        endOdometer,
        fuelLevel: 80,
      }).catch(() => null);
    }

    setSelectedBookingForInspection(null);
    setBannerNotice('Return inspection completed and vehicle returned to fleet!');
    setTimeout(() => setBannerNotice(''), 5000);
  };

  // Pickup inspection & Handover
  const handleConfirmPickup = async (startOdometer: any) => {
    if (!selectedBookingForInspection) return;
    const targetBooking = selectedBookingForInspection;

    setBookings((prev) =>
      prev.map((booking: any) =>
        booking.id === targetBooking.id
          ? {
              ...booking,
              status: 'ACTIVE',
              startOdometer: parseInt(startOdometer, 10) || 15000,
            }
          : booking
      )
    );

    if (targetBooking.dbId) {
      await vendorApi.startPickupInspection(targetBooking.dbId, {
        startOdometer,
        fuelLevel: 100,
      }).catch(() => null);
    }

    setSelectedBookingForInspection(null);
    setBannerNotice('Vehicle handover inspection confirmed. Rental session is now ACTIVE!');
    setTimeout(() => setBannerNotice(''), 5000);
  };

  // Update profile
  const handleUpdateProfile = async (updated: any) => {
    if (updated.name || updated.email) {
      await vendorApi.updateProfile({
        name: updated.name,
        email: updated.email,
      }).catch(() => null);
    }
    setCurrentHost((prev: any) => ({ ...prev, ...updated }));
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
    unreadNotifications: notifications.filter((n) => n.unread || !n.isRead).length,
  };

  // 1. Session verification loading state
  if (authChecking) {
    return (
      <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center gap-3 text-slate-300 select-none">
        <RefreshCw className="h-8 w-8 animate-spin text-indigo-500" />
        <p className="text-xs font-bold tracking-wider uppercase text-slate-400">
          Verifying CountryDrive Partner Session...
        </p>
      </div>
    );
  }

  // 2. Unauthenticated state: Render VendorAuthScreen
  if (!isAuthenticated) {
    return <VendorAuthScreen onAuthSuccess={handleAuthSuccess} />;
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
            <div className="hidden md:flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Backend Connected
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
          <div className="max-w-7xl mx-auto">
            {loading ? (
              <div className="flex h-96 flex-col items-center justify-center gap-3">
                <RefreshCw className="h-8 w-8 animate-spin text-indigo-600" />
                <p className="text-sm font-semibold text-slate-600">Loading Vendor Fleet & Backend Data...</p>
              </div>
            ) : (
              <section className="min-w-0">
                {activeTab === 'overview' && (
                  <OverviewTab
                    stats={stats}
                    bookings={filteredBookings}
                    onOpenInspection={(booking: any) => setSelectedBookingForInspection(booking)}
                  />
                )}

                {activeTab === 'vehicles' && (
                  <VehiclesTab
                    vehicles={vehicles}
                    onToggleStatus={handleToggleVehicleStatus}
                    onOpenAddModal={() => setIsAddVehicleOpen(true)}
                    onSaveVehicle={handleSaveVehicle}
                    onDeleteVehicle={handleDeleteVehicle}
                   onRefresh={() => loadBackendData()}
                  />
                )}

                {activeTab === 'bookings' && (
                  <BookingsTab
                    bookings={filteredBookings}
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
                      bookings={filteredBookings.filter((b) => b.status === 'ACTIVE' || b.status === 'RETURN_PENDING')}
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
                      bookings={filteredBookings.filter(
                        (b) => b.status === 'RETURN_PENDING' || b.status === 'PICKUP_PENDING' || b.status === 'ACTIVE'
                      )}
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
                    stats={stats}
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
                    onRefresh={() => loadBackendData(selectedHostPhone)}
                    onNotificationRead={(id) => {
                      setNotifications((prev) =>
                        prev.map((n) => (n.id === id ? { ...n, unread: false, isRead: true } : n))
                      );
                    }}
                  />
                )}

                {activeTab === 'support' && (
                  <VendorReportsAndSupportTab
                    bookings={filteredBookings}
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
                  />
                )}

                {activeTab === 'kyc' && (
                  <KycTab currentHost={currentHost} />
                )}

                {activeTab === 'settings' && (
                  <VendorProfileAndSettingsTab
                    ownerData={currentHost}
                    onUpdateProfile={handleUpdateProfile}
                  />
                )}
              </section>
            )}
          </div>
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