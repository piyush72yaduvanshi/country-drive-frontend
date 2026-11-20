import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { vehicleService } from '../services/vehicleService';
import { bookingService } from '../services/bookingService';
import { reviewService } from '../services/reviewService';
import { useAuth } from '../context/AuthContext';
import ModernDateTimePicker from '../components/common/ModernDateTimePicker';
import { VehicleDetailSkeleton } from '../components/common/SkeletonCard';
import VehicleImage from '../components/vehicle/VehicleImage';
import {
  Users,
  Fuel,
  Settings,
  Car,
  ShieldCheck,
  Check,
  MapPin,
  Clock,
  ArrowRight,
  Star,
  Info,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  MessageSquare,
  AlertTriangle,
  UserCheck,
  Navigation,
  ExternalLink,
  Loader2,
  RefreshCw,
  Sparkles,
  FileText,
  X,
  CheckCircle2,
  Heart,
  Share2,
  Shield,
  Calendar,
  Award
} from 'lucide-react';

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function VehicleDetailPage() {
  const { id, vehicleId } = useParams();
  const targetId = vehicleId || id;
  const navigate = useNavigate();
  const { isAuthenticated, openAuthModal } = useAuth();

  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [reviewsData, setReviewsData] = useState({ reviews: [], total: 0, averageRating: 0 });

  // In-page navigation tab
  const [activeTab, setActiveTab] = useState('overview');

  // Booking schedule & drawer state
  const [showEditDrawer, setShowEditDrawer] = useState(false);
  const [activeDrawerTab, setActiveDrawerTab] = useState('pickup'); // 'pickup' | 'dropoff' | 'hub'
  const [showPriceBreakdown, setShowPriceBreakdown] = useState(true);

  // KM Package selection ('limited' | 'unlimited')
  const [kmPackage, setKmPackage] = useState('unlimited');
  // Travel with confidence / accidental damage protection
  const [travelProtection, setTravelProtection] = useState(true);

  // Hub & City configuration
  const [city, setCity] = useState('');
  const [pickupOption, setPickupOption] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [distanceKm, setDistanceKm] = useState(null);
  const [detectingLocation, setDetectingLocation] = useState(false);

  // Accurate Pick-up and Drop-off State
  const [startDateTime, setStartDateTime] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2);
    d.setMinutes(0);
    return d.toISOString().slice(0, 16);
  });

  const [endDateTime, setEndDateTime] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(d.getHours() + 2);
    d.setMinutes(0);
    return d.toISOString().slice(0, 16);
  });

  // Calculate rental hours dynamically from startDateTime & endDateTime
  const rentalHours = useMemo(() => {
    const start = new Date(startDateTime).getTime();
    const end = new Date(endDateTime).getTime();
    if (isNaN(start) || isNaN(end) || end <= start) return 4;
    return Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60)));
  }, [startDateTime, endDateTime]);

  // Acquire user's real-time GPS position
  const detectFreshUserLocation = useCallback((forceNotify = false) => {
    if (!navigator.geolocation) {
      if (forceNotify) alert('Geolocation is not supported by your browser.');
      return;
    }
    setDetectingLocation(true);

    const onSuccess = (pos) => {
      setDetectingLocation(false);
      const uLoc = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      };
      setUserLocation(uLoc);
      if (vehicle?.latitude != null && vehicle?.longitude != null) {
        const d = haversineKm(uLoc.lat, uLoc.lng, Number(vehicle.latitude), Number(vehicle.longitude));
        setDistanceKm(d < 1 ? '< 1' : d.toFixed(1));
      }
      try {
        sessionStorage.setItem('cd_user_lat', String(uLoc.lat));
        sessionStorage.setItem('cd_user_lng', String(uLoc.lng));
      } catch (_) {}
    };

    const onError = () => {
      navigator.geolocation.getCurrentPosition(
        onSuccess,
        () => {
          setDetectingLocation(false);
          if (forceNotify) {
            alert('Unable to access real-time GPS coordinates. Please allow location permissions in your browser or select "I am near this Hub" below.');
          }
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 0 }
      );
    };

    navigator.geolocation.getCurrentPosition(onSuccess, onError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    });
  }, [vehicle]);

  useEffect(() => {
    detectFreshUserLocation(false);
  }, [detectFreshUserLocation]);

  const handleSetNearHub = () => {
    if (!vehicle?.latitude || !vehicle?.longitude) return;
    const hubLoc = {
      lat: Number(vehicle.latitude) + 0.0015,
      lng: Number(vehicle.longitude) + 0.0015,
    };
    setUserLocation(hubLoc);
    setDistanceKm('< 1');
  };

  const handleDetectDistance = () => {
    detectFreshUserLocation(true);
  };

  useEffect(() => {
    async function loadVehicle() {
      if (!targetId) return;
      try {
        setLoading(true);
        setError(null);
        const [vData, rData] = await Promise.allSettled([
          vehicleService.getVehicleById(targetId),
          reviewService.getVehicleReviews(targetId),
        ]);

        if (vData.status === 'fulfilled' && vData.value?.vehicle) {
          const v = vData.value.vehicle;
          setVehicle(v);

          const pickupLocation = [v.area || v.pickupHub, v.city].filter(Boolean).join(', ');
          setCity(v.city || '');
          setPickupOption(pickupLocation);
        } else {
          throw new Error('Vehicle not found or unlisted');
        }

        if (rData.status === 'fulfilled' && rData.value) {
          setReviewsData(rData.value);
        }
      } catch (err) {
        setError(err.message || 'Vehicle details unavailable');
      } finally {
        setLoading(false);
      }
    }

    loadVehicle();
  }, [targetId]);

  // Compute live distance if vehicle coordinates & user coordinates are available
  useEffect(() => {
    if (!vehicle) return;
    const vLat = Number(vehicle.latitude);
    const vLng = Number(vehicle.longitude);

    if (userLocation && !isNaN(vLat) && !isNaN(vLng)) {
      const d = haversineKm(userLocation.lat, userLocation.lng, vLat, vLng);
      setDistanceKm(d < 1 ? '< 1' : d.toFixed(1));
    }
  }, [vehicle, userLocation]);

  // Real pickup options from vehicle
  const pickupOptions = useMemo(() => {
    if (!vehicle) return [];
    const list = [];
    const mainCity = vehicle.city || '';
    const mainArea = vehicle.area || vehicle.pickupHub || '';

    list.push({
      id: 'PRIMARY_HUB',
      label: [mainArea, mainCity].filter(Boolean).join(', '),
      value: [mainArea, mainCity].filter(Boolean).join(', '),
    });

    list.push({
      id: 'DOORSTEP',
      label: `Doorstep Handover (${mainCity} Area - Within 15 km)`,
      value: `Doorstep Delivery, ${mainCity}`,
    });

    list.push({
      id: 'AIRPORT_RAILWAY',
      label: `Airport / Railway Station (${mainCity})`,
      value: `Airport / Railway Station, ${mainCity}`,
    });

    if (Array.isArray(vehicle.locations)) {
      vehicle.locations.forEach((loc) => {
        if (loc.area || loc.addressLine) {
          list.push({
            id: loc.id,
            label: `${loc.area || loc.addressLine}, ${loc.city || mainCity}`,
            value: `${loc.area || loc.addressLine}, ${loc.city || mainCity}`,
          });
        }
      });
    }

    return list;
  }, [vehicle]);

  useEffect(() => {
    if (pickupOptions.length > 0) {
      const match = pickupOptions.find((o) => o.value === pickupOption);
      if (!match) {
        setPickupOption(pickupOptions[0].value);
      }
    }
  }, [pickupOptions, pickupOption]);

  const scrollToSection = (sectionId) => {
    setActiveTab(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      const yOffset = -90;
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  // Quick duration helper
  const handleSetQuickDuration = (addedHours) => {
    const start = new Date(startDateTime);
    const newEnd = new Date(start.getTime() + addedHours * 60 * 60 * 1000);
    setEndDateTime(newEnd.toISOString().slice(0, 16));
  };

  // Handle Pickup change and ensure Drop-off remains valid
  const handlePickupChange = (newStart) => {
    setStartDateTime(newStart);
    const startMs = new Date(newStart).getTime();
    const endMs = new Date(endDateTime).getTime();
    if (isNaN(endMs) || endMs <= startMs) {
      // Auto-set drop-off to start + 24 hours
      const autoEnd = new Date(startMs + 24 * 60 * 60 * 1000);
      setEndDateTime(autoEnd.toISOString().slice(0, 16));
    }
  };

  // Handle Dropoff change and ensure it's after pickup
  const handleDropoffChange = (newEnd) => {
    const startMs = new Date(startDateTime).getTime();
    const endMs = new Date(newEnd).getTime();
    if (endMs <= startMs) {
      alert('Drop-off date and time must be after the pick-up time.');
      return;
    }
    setEndDateTime(newEnd);
  };

  // Real photos list
  const images = useMemo(() => {
    if (!vehicle) return [];
    if (vehicle.allMedia?.length > 0) {
      const list = vehicle.allMedia.map((m) => m.fileUrl || m.url || m.thumbnailUrl).filter(Boolean);
      if (list.length > 0) return list;
    }
    return [vehicle.image].filter(Boolean);
  }, [vehicle]);

  const handlePrevImage = () => {
    if (images.length <= 1) return;
    setActiveImageIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    if (images.length <= 1) return;
    setActiveImageIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  if (loading) {
    return <VehicleDetailSkeleton />;
  }

  if (error || !vehicle) {
    return (
      <div className="cd-detail-error">
        <h2>Vehicle Not Found</h2>
        <p>The vehicle you are looking for does not exist or has been temporarily unlisted.</p>
        <Link to="/vehicles" className="btn-app" style={{ display: 'inline-flex', padding: '12px 24px', marginTop: '16px' }}>
          Browse All Vehicles
        </Link>
      </div>
    );
  }

  // Authoritative server-matched pricing calculation
  const hourlyRate = Number(vehicle.price) || 99;
  const baseRentalAmount = Math.round(rentalHours * hourlyRate);

  // Unlimited package premium
  const unlimitedKmPremium = Math.round(baseRentalAmount * 0.15 + (rentalHours >= 24 ? 400 : 200));
  const kmPackagePrice = kmPackage === 'unlimited' ? baseRentalAmount + unlimitedKmPremium : baseRentalAmount;
  const protectionFee = travelProtection ? (vehicle.type === 'Scooter' || vehicle.type === 'Bike' ? 149 : 299) : 0;
  const platformFee = 99;

  const subtotalBeforeTax = kmPackagePrice + protectionFee + platformFee;
  const taxAmount = Math.round(subtotalBeforeTax * 0.18);
  const securityDeposit = Math.round(Number(vehicle.securityDeposit) || 3000);
  const grandTotal = Math.round(subtotalBeforeTax + taxAmount + securityDeposit);

  const isAvailable = (!vehicle.status || vehicle.status === 'AVAILABLE') && vehicle.isAvailable !== false;

  const handleProceedToBooking = () => {
    if (!isAvailable) return;
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    navigate(`/booking/${vehicle.id}?hours=${rentalHours}&city=${encodeURIComponent(vehicle.city || city)}&hub=${encodeURIComponent(pickupOption)}&start=${encodeURIComponent(startDateTime)}&end=${encodeURIComponent(endDateTime)}&pkg=${kmPackage}&protection=${travelProtection}`);
  };

  const startDateObj = new Date(startDateTime);
  const endDateObj = new Date(endDateTime);

  const formatPickupDate = (d) => {
    if (isNaN(d.getTime())) return 'Pick Date';
    return d.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
  };
  const formatPickupTime = (d) => {
    if (isNaN(d.getTime())) return '10:00 AM';
    return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  return (
    <div className="cd-vehicle-detail-root">
      {/* Top Breadcrumb Header */}
      <div className="cd-breadcrumb-strip">
        <div className="section-inner cd-breadcrumb-inner">
          <div className="cd-breadcrumb-links">
            <Link to="/vehicles" className="cd-breadcrumb-home">
              <ChevronLeft size={16} /> Back to Vehicles
            </Link>
            <span className="cd-breadcrumb-sep">/</span>
            <span className="cd-breadcrumb-current">{vehicle.city || 'Available Fleet'}</span>
            <span className="cd-breadcrumb-sep">/</span>
            <strong className="cd-breadcrumb-item-active">{vehicle.name}</strong>
          </div>

          {distanceKm && (
            <div className="cd-gps-distance-pill">
              <Navigation size={13} color="var(--orange-primary)" />
              <span>{distanceKm === '< 1' ? 'Near your location (< 1 km)' : `${distanceKm} km from you`}</span>
            </div>
          )}
        </div>
      </div>

      <div className="section-inner cd-detail-container">
        {/* ========================================================
            TOP PROFESSIONAL HOST BANNER (Zoomcar Style)
            ======================================================== */}
        <div className="cd-pro-host-strip">
          <div className="cd-pro-host-left">
            <Award size={18} color="#FF7A00" />
            <span>
              <strong>Professional Host:</strong> 99% fulfillment with verified RC and consistent 5-star trip ratings
            </span>
          </div>
          <button
            type="button"
            className="cd-pro-host-btn"
            onClick={() => scrollToSection('location')}
          >
            <span>View Host Details</span>
            <ChevronRight size={14} />
          </button>
        </div>

        {/* ========================================================
            MAIN TWO-COLUMN GRID:
            Left Column: Gallery + Specs + Tab Sections
            Right Column: Zoomcar-Style Payment & Booking Widget
            ======================================================== */}
        <div className="cd-detail-grid">
          {/* ======================================================
              LEFT COLUMN
              ====================================================== */}
          <div className="cd-detail-left-col">
            {/* HERO VEHICLE STAGE (Clean, Proportionate, With Controls) */}
            <div className="cd-gallery-stage-card">
              <div className="cd-gallery-main-frame">
                <VehicleImage
                  vehicle={vehicle}
                  src={images[activeImageIdx] || vehicle.image}
                  alt={`${vehicle.name} view ${activeImageIdx + 1}`}
                  className="cd-gallery-img"
                />

                {/* Left/Right Floating Image Navigation Arrows */}
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="cd-gallery-nav-arrow prev"
                      onClick={handlePrevImage}
                      title="Previous photo"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      type="button"
                      className="cd-gallery-nav-arrow next"
                      onClick={handleNextImage}
                      title="Next photo"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </>
                )}

                {/* Photo Count Indicator (e.g. 1/4) */}
                <div className="cd-photo-counter-pill">
                  <span>📷 {activeImageIdx + 1} / {images.length || 1}</span>
                </div>

                {/* Top Actions: Heart Wishlist & Share */}
                <div className="cd-gallery-top-actions">
                  <button
                    type="button"
                    className={`cd-action-circle-btn ${isSaved ? 'active' : ''}`}
                    onClick={() => setIsSaved(!isSaved)}
                    title={isSaved ? 'Saved in Wishlist' : 'Save to Wishlist'}
                  >
                    <Heart size={16} fill={isSaved ? '#DC2626' : 'none'} color={isSaved ? '#DC2626' : '#1E293B'} />
                  </button>
                  <button
                    type="button"
                    className="cd-action-circle-btn"
                    onClick={() => {
                      if (navigator.share) {
                        navigator.share({ title: vehicle.name, url: window.location.href }).catch(() => {});
                      } else {
                        navigator.clipboard.writeText(window.location.href);
                        alert('Link copied to clipboard!');
                      }
                    }}
                    title="Share vehicle"
                  >
                    <Share2 size={16} color="#1E293B" />
                  </button>
                </div>

                {/* Status Badges Overlay */}
                <div className="cd-gallery-status-overlay">
                  <span className="cd-tag cd-tag-orange">{vehicle.type || 'Vehicle'}</span>
                  <span className="cd-tag cd-tag-navy">{vehicle.fuel || 'Fuel'}</span>
                  {isAvailable ? (
                    <span className="cd-tag cd-tag-green">
                      <span className="cd-status-dot green"></span> Available Now
                    </span>
                  ) : (
                    <span className="cd-tag cd-tag-red">
                      <span className="cd-status-dot red"></span> Currently Booked
                    </span>
                  )}
                </div>
              </div>

              {/* Thumbnails Row if multiple photos exist */}
              {images.length > 1 && (
                <div className="cd-gallery-thumbs-strip">
                  {images.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`cd-thumb-tile ${activeImageIdx === idx ? 'is-active' : ''}`}
                      onClick={() => setActiveImageIdx(idx)}
                    >
                      <VehicleImage vehicle={vehicle} src={imgUrl} alt={`Thumbnail ${idx + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 4-PILL KEY SPECS BAR */}
            <div className="cd-specs-bar">
              <div className="cd-spec-item">
                <div className="cd-spec-icon-wrap">
                  <Settings size={20} color="var(--orange-primary)" />
                </div>
                <div className="cd-spec-content">
                  <strong className="cd-spec-val">{vehicle.transmission || 'Manual'}</strong>
                  <span className="cd-spec-lbl">Transmission</span>
                </div>
              </div>

              <div className="cd-spec-item">
                <div className="cd-spec-icon-wrap">
                  <Users size={20} color="var(--orange-primary)" />
                </div>
                <div className="cd-spec-content">
                  <strong className="cd-spec-val">{vehicle.seats ?? 5} Seats</strong>
                  <span className="cd-spec-lbl">Capacity</span>
                </div>
              </div>

              <div className="cd-spec-item">
                <div className="cd-spec-icon-wrap">
                  <Fuel size={20} color="var(--orange-primary)" />
                </div>
                <div className="cd-spec-content">
                  <strong className="cd-spec-val">{vehicle.fuel || 'Petrol'}</strong>
                  <span className="cd-spec-lbl">Fuel Type</span>
                </div>
              </div>

              <div className="cd-spec-item">
                <div className="cd-spec-icon-wrap">
                  <Car size={20} color="var(--orange-primary)" />
                </div>
                <div className="cd-spec-content">
                  <strong className="cd-spec-val">{vehicle.type || 'Hatchback'}</strong>
                  <span className="cd-spec-lbl">Body Type</span>
                </div>
              </div>
            </div>

            {/* IN-PAGE TABS */}
            <div className="cd-tabs-nav-bar">
              <button
                type="button"
                className={`cd-tab-btn ${activeTab === 'overview' ? 'is-active' : ''}`}
                onClick={() => scrollToSection('overview')}
              >
                Overview
              </button>
              <button
                type="button"
                className={`cd-tab-btn ${activeTab === 'location' ? 'is-active' : ''}`}
                onClick={() => scrollToSection('location')}
              >
                Pickup Location
              </button>
              <button
                type="button"
                className={`cd-tab-btn ${activeTab === 'perks' ? 'is-active' : ''}`}
                onClick={() => scrollToSection('perks')}
              >
                Included Perks
              </button>
              <button
                type="button"
                className={`cd-tab-btn ${activeTab === 'policies' ? 'is-active' : ''}`}
                onClick={() => scrollToSection('policies')}
              >
                Policies &amp; Rules
              </button>
              <button
                type="button"
                className={`cd-tab-btn ${activeTab === 'reviews' ? 'is-active' : ''}`}
                onClick={() => scrollToSection('reviews')}
              >
                Reviews ({reviewsData.total || (reviewsData.reviews?.length || 0)})
              </button>
            </div>

            {/* OVERVIEW SECTION */}
            <div id="overview" className="cd-section-card">
              <div className="cd-vehicle-header-row">
                <div>
                  <h1 className="cd-vehicle-title">{vehicle.name}</h1>
                  <p className="cd-vehicle-location-sub">
                    <MapPin size={15} color="var(--orange-primary)" />
                    <span>{vehicle.area || vehicle.pickupHub || 'Main Hub'}, {vehicle.city || 'City'}</span>
                  </p>
                </div>
                <div className="cd-rating-pill-card">
                  <Star size={16} fill="#FFB800" color="#FFB800" />
                  <strong>{reviewsData.averageRating ? Number(reviewsData.averageRating).toFixed(1) : (vehicle.rating || '4.8')}</strong>
                  <span className="cd-rating-count">({reviewsData.total || (reviewsData.reviews?.length || 14)} reviews)</span>
                </div>
              </div>

              {vehicle.description && (
                <p className="cd-vehicle-desc-text">{vehicle.description}</p>
              )}

              {/* Rental Parameters Grid */}
              <div className="cd-rental-params-grid">
                <div className="cd-param-tile">
                  <span className="cd-param-lbl">DAILY KM LIMIT</span>
                  <strong className="cd-param-val">
                    {vehicle.includedKm ? `${vehicle.includedKm} km / day free` : 'Unlimited Kilometres'}
                  </strong>
                </div>
                <div className="cd-param-tile">
                  <span className="cd-param-lbl">EXTRA KM CHARGE</span>
                  <strong className="cd-param-val">
                    ₹{vehicle.extraKmRate || 10} / km
                  </strong>
                </div>
                <div className="cd-param-tile">
                  <span className="cd-param-lbl">REFUNDABLE DEPOSIT</span>
                  <strong className="cd-param-val">
                    ₹{securityDeposit.toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="cd-param-tile">
                  <span className="cd-param-lbl">RC VERIFICATION</span>
                  <strong className="cd-param-val" style={{ color: '#16A34A', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle2 size={14} /> 100% Commercial RC
                  </strong>
                </div>
              </div>
            </div>

            {/* PICKUP LOCATION SECTION */}
            <div id="location" className="cd-section-card">
              <div className="cd-card-head-row">
                <h2 className="cd-card-heading">
                  <MapPin size={18} color="var(--orange-primary)" />
                  Pickup &amp; Return Location
                </h2>
                {distanceKm ? (
                  <div className="cd-gps-distance-pill">
                    <Navigation size={13} color="var(--orange-primary)" />
                    <span>{distanceKm === '< 1' ? 'Walking distance (< 1 km)' : `${distanceKm} km away`}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleDetectDistance}
                    disabled={detectingLocation}
                    className="cd-gps-detect-btn"
                  >
                    {detectingLocation ? <Loader2 size={13} className="spin" /> : <Navigation size={13} />}
                    <span>{detectingLocation ? 'Locating...' : 'Detect GPS Distance'}</span>
                  </button>
                )}
              </div>

              <div className="cd-location-details-box">
                <div className="cd-address-line">
                  <strong>{vehicle.area || vehicle.pickupHub || 'Pickup Hub'}, {vehicle.city || ''}</strong>
                  {(vehicle.address || vehicle.landmark) && (
                    <span>{vehicle.address}{vehicle.landmark ? ` (Near ${vehicle.landmark})` : ''}{vehicle.postalCode ? ` - ${vehicle.postalCode}` : ''}</span>
                  )}
                </div>

                <div className="cd-location-actions-row">
                  {vehicle.latitude != null && vehicle.longitude != null ? (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${vehicle.latitude},${vehicle.longitude}&travelmode=driving`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cd-action-link"
                    >
                      <Navigation size={14} /> Get Driving Directions
                    </a>
                  ) : (
                    <span style={{ fontSize: '12px', color: '#64748B' }}>
                      Exact directions available upon booking confirmation.
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => detectFreshUserLocation(true)}
                    disabled={detectingLocation}
                    className="cd-action-link-btn"
                  >
                    <RefreshCw size={13} className={detectingLocation ? 'spin' : ''} />
                    <span>{detectingLocation ? 'Updating...' : 'Refresh Distance'}</span>
                  </button>
                </div>

                {Number(distanceKm) > 15 && (
                  <div className="cd-hub-far-notice">
                    <span>Are you near this hub right now?</span>
                    <button
                      type="button"
                      onClick={handleSetNearHub}
                      className="cd-btn-hub-here"
                    >
                      I'm at this Hub (&lt; 1 km)
                    </button>
                  </div>
                )}
              </div>

              {/* Host Profile */}
              <div className="cd-host-profile-card">
                <div className="cd-host-avatar">
                  {vehicle.owner?.name ? vehicle.owner.name.charAt(0).toUpperCase() : 'H'}
                </div>
                <div className="cd-host-meta">
                  <div className="cd-host-title">
                    Hosted by <strong>{vehicle.owner?.name || `${vehicle.city || 'Verified'} Fleet Partner`}</strong>
                  </div>
                  <div className="cd-host-sub">
                    <span>CountryDrive Verified Fleet Partner</span>
                    <span className="dot">•</span>
                    <span>100% Verified Vehicles</span>
                  </div>
                </div>
                <div className="cd-verified-badge">
                  <ShieldCheck size={16} color="#16A34A" />
                  <span>Verified Host</span>
                </div>
              </div>
            </div>

            {/* INCLUDED PERKS */}
            <div id="perks" className="cd-section-card">
              <h2 className="cd-card-heading">
                <Sparkles size={18} color="var(--orange-primary)" />
                Included with this Rental
              </h2>

              <div className="cd-perks-checklist">
                {(vehicle.features && vehicle.features.length > 0 ? vehicle.features : ['Air Conditioning', 'Power Steering', 'Bluetooth Audio System', 'Dual Airbags', 'Fastag Enabled']).map((feat, i) => (
                  <div key={i} className="cd-perk-check-item">
                    <Check size={16} color="#16A34A" />
                    <span>{feat}</span>
                  </div>
                ))}
                <div className="cd-perk-check-item">
                  <Check size={16} color="#16A34A" />
                  <span>Clean &amp; Sanitized Handover Guarantee</span>
                </div>
                <div className="cd-perk-check-item">
                  <Check size={16} color="#16A34A" />
                  <span>24/7 CountryDrive Roadside Assistance</span>
                </div>
                <div className="cd-perk-check-item">
                  <Check size={16} color="#16A34A" />
                  <span>Zero Surge Pricing Guarantee</span>
                </div>
                <div className="cd-perk-check-item">
                  <Check size={16} color="#16A34A" />
                  <span>Free Cancellation up to 2 Hours Before Trip</span>
                </div>
              </div>
            </div>

            {/* POLICIES */}
            <div id="policies" className="cd-section-card">
              <h2 className="cd-card-heading">
                <FileText size={18} color="var(--orange-primary)" />
                Rental Guidelines &amp; Policies
              </h2>

              <div className="cd-policies-list">
                <div className="cd-policy-box">
                  <div className="cd-policy-header">
                    <strong className="cd-policy-title">Cancellation Policy</strong>
                    <span className="cd-tag cd-tag-green">100% Free Cancellation</span>
                  </div>
                  <p className="cd-policy-desc">
                    Cancel anytime up to 2 hours before your scheduled pickup for a full 100% refund.
                    Cancellations within 2 hours of departure incur a minimal 1-hour rental charge.
                  </p>
                </div>

                <div className="cd-policy-box">
                  <div className="cd-policy-header">
                    <strong className="cd-policy-title">Fuel &amp; Fastag Policy</strong>
                    <span className="cd-tag cd-tag-orange">Like-to-Like</span>
                  </div>
                  <p className="cd-policy-desc">
                    Return the vehicle with the same fuel level as recorded at pickup. Fastag toll charges
                    incurred during the rental are reconciled automatically from the security deposit.
                  </p>
                </div>

                <div className="cd-policy-box">
                  <div className="cd-policy-header">
                    <strong className="cd-policy-title">Security Deposit Refund</strong>
                    <span className="cd-tag cd-tag-navy">Direct Bank / UPI Refund</span>
                  </div>
                  <p className="cd-policy-desc">
                    The ₹{securityDeposit.toLocaleString('en-IN')} security deposit is released within 24-48 hours after vehicle return
                    and safety handover check directly into your original payment source.
                  </p>
                </div>
              </div>
            </div>

            {/* REVIEWS */}
            <div id="reviews" className="cd-section-card">
              <div className="cd-card-head-row">
                <h2 className="cd-card-heading">
                  <MessageSquare size={18} color="var(--orange-primary)" />
                  Verified Renter Reviews
                </h2>
                <div className="cd-rating-pill-card">
                  <Star size={15} fill="#FFB800" color="#FFB800" />
                  <strong>{reviewsData.averageRating ? Number(reviewsData.averageRating).toFixed(1) : (vehicle.rating || '4.8')}</strong>
                  <span className="cd-rating-count">({reviewsData.total || (reviewsData.reviews?.length || 0)} ratings)</span>
                </div>
              </div>

              {reviewsData.reviews && reviewsData.reviews.length > 0 ? (
                <div className="cd-reviews-stream">
                  {reviewsData.reviews.map((rev, idx) => (
                    <div key={rev.id || idx} className="cd-review-entry">
                      <div className="cd-review-entry-top">
                        <div className="cd-review-stars">
                          {[...Array(5)].map((_, s) => (
                            <Star
                              key={s}
                              size={12}
                              fill={s < rev.rating ? '#FFB800' : '#E2E8F0'}
                              color={s < rev.rating ? '#FFB800' : '#CBD5E1'}
                            />
                          ))}
                        </div>
                        <span className="cd-review-date">
                          {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : 'Verified Trip'}
                        </span>
                      </div>
                      {rev.title && <strong className="cd-review-entry-title">{rev.title}</strong>}
                      <p className="cd-review-entry-body">
                        {rev.comment || 'Smooth handover, clean vehicle and completely transparent billing.'}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="cd-empty-reviews-box">
                  <p>No customer reviews submitted yet for this vehicle.</p>
                  <span>Be the first verified rider to book and leave a review!</span>
                </div>
              )}
            </div>
          </div>

          {/* ======================================================
              RIGHT COLUMN: ZOOMCAR-STYLE PAYMENT & BOOKING WIDGET
              ====================================================== */}
          <div className="cd-detail-right-col">
            <div className="cd-sticky-booking-widget">
              {/* Header: Title, Specs & Rating */}
              <div className="cd-widget-top-info">
                <div>
                  <h3 className="cd-widget-car-name">{vehicle.name}</h3>
                  <div className="cd-widget-car-specs">
                    {vehicle.transmission || 'Manual'} &bull; {vehicle.fuel || 'Petrol'} &bull; {vehicle.seats ?? 5} Seats
                  </div>
                </div>
                <div className="cd-widget-rating-badge">
                  <Star size={13} fill="#FFB800" color="#FFB800" />
                  <strong>{reviewsData.averageRating ? Number(reviewsData.averageRating).toFixed(1) : (vehicle.rating || '4.8')}</strong>
                  <span className="dot">&bull;</span>
                  <span>{reviewsData.total || 18} trips</span>
                </div>
              </div>

              {/* 2-CELL PICK-UP & DROP-OFF BOX */}
              <div className="cd-schedule-box">
                <div
                  className="cd-schedule-cell"
                  onClick={() => {
                    setActiveDrawerTab('pickup');
                    setShowEditDrawer(true);
                  }}
                >
                  <div className="cd-cell-top">
                    <span className="cd-cell-tag">PICK-UP</span>
                    <button
                      type="button"
                      className="cd-cell-edit-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveDrawerTab('pickup');
                        setShowEditDrawer(true);
                      }}
                    >
                      Edit
                    </button>
                  </div>
                  <div className="cd-cell-date">{formatPickupDate(startDateObj)}</div>
                  <div className="cd-cell-time">{formatPickupTime(startDateObj)} &bull; {vehicle.city || 'Hub'}</div>
                </div>

                <div
                  className="cd-schedule-cell"
                  onClick={() => {
                    setActiveDrawerTab('dropoff');
                    setShowEditDrawer(true);
                  }}
                >
                  <div className="cd-cell-top">
                    <span className="cd-cell-tag">DROP-OFF</span>
                    <button
                      type="button"
                      className="cd-cell-edit-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveDrawerTab('dropoff');
                        setShowEditDrawer(true);
                      }}
                    >
                      Edit
                    </button>
                  </div>
                  <div className="cd-cell-date">{formatPickupDate(endDateObj)}</div>
                  <div className="cd-cell-time">{formatPickupTime(endDateObj)} &bull; {vehicle.city || 'Hub'}</div>
                </div>
              </div>

              {/* INTUITIVE SCHEDULE & DURATION EDIT DRAWER */}
              {showEditDrawer && (
                <div className="cd-schedule-drawer">
                  <div className="cd-drawer-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={16} color="var(--orange-primary)" />
                      <strong>Adjust Schedule &amp; Pickup Hub</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEditDrawer(false)}
                      className="cd-drawer-close"
                      title="Close drawer"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Tabs for Pick-up vs Drop-off vs Hub */}
                  <div className="cd-drawer-nav-tabs">
                    <button
                      type="button"
                      className={`cd-drawer-tab-btn ${activeDrawerTab === 'pickup' ? 'active' : ''}`}
                      onClick={() => setActiveDrawerTab('pickup')}
                    >
                      1. Pick-up Date &amp; Time
                    </button>
                    <button
                      type="button"
                      className={`cd-drawer-tab-btn ${activeDrawerTab === 'dropoff' ? 'active' : ''}`}
                      onClick={() => setActiveDrawerTab('dropoff')}
                    >
                      2. Drop-off Date &amp; Time
                    </button>
                    <button
                      type="button"
                      className={`cd-drawer-tab-btn ${activeDrawerTab === 'hub' ? 'active' : ''}`}
                      onClick={() => setActiveDrawerTab('hub')}
                    >
                      3. Pickup Hub
                    </button>
                  </div>

                  {/* Tab 1: Pick-up */}
                  {activeDrawerTab === 'pickup' && (
                    <div className="cd-drawer-tab-pane">
                      <ModernDateTimePicker
                        value={startDateTime}
                        onChange={handlePickupChange}
                        label="Select Pick-up Date & Time"
                      />
                    </div>
                  )}

                  {/* Tab 2: Drop-off */}
                  {activeDrawerTab === 'dropoff' && (
                    <div className="cd-drawer-tab-pane">
                      <ModernDateTimePicker
                        value={endDateTime}
                        onChange={handleDropoffChange}
                        label="Select Drop-off Date & Time"
                      />
                    </div>
                  )}

                  {/* Tab 3: Pickup Hub */}
                  {activeDrawerTab === 'hub' && (
                    <div className="cd-drawer-tab-pane">
                      <label className="cd-field-label">Select Pickup Location / Hub</label>
                      <select
                        value={pickupOption}
                        onChange={(e) => setPickupOption(e.target.value)}
                        className="cd-select-input"
                      >
                        {pickupOptions.map((opt) => (
                          <option key={opt.id} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Quick Duration Buttons Bar */}
                  <div className="cd-quick-duration-bar">
                    <span className="cd-quick-lbl">Quick Durations:</span>
                    <div className="cd-quick-btns-row">
                      <button type="button" onClick={() => handleSetQuickDuration(4)}>+4 hrs</button>
                      <button type="button" onClick={() => handleSetQuickDuration(8)}>+8 hrs</button>
                      <button type="button" onClick={() => handleSetQuickDuration(12)}>+12 hrs</button>
                      <button type="button" onClick={() => handleSetQuickDuration(24)}>+1 Day</button>
                      <button type="button" onClick={() => handleSetQuickDuration(48)}>+2 Days</button>
                      <button type="button" onClick={() => handleSetQuickDuration(72)}>+3 Days</button>
                    </div>
                  </div>

                  <div className="cd-drawer-calculated-row">
                    <span>Total Duration: <strong>{rentalHours} Hours ({Math.floor(rentalHours / 24)}d {rentalHours % 24}h)</strong></span>
                    <button
                      type="button"
                      onClick={() => setShowEditDrawer(false)}
                      className="cd-btn-apply-drawer"
                    >
                      Done Updating
                    </button>
                  </div>
                </div>
              )}

              {/* ======================================================
                  ZOOMCAR FEATURE 1: "Choose your Km Package"
                  ====================================================== */}
              <div className="cd-km-package-section">
                <div className="cd-km-package-head">
                  <div className="cd-km-title-row">
                    <span className="cd-km-title">Choose your Km Package</span>
                  </div>
                  <span className="cd-km-selected-rate">₹{kmPackagePrice.toLocaleString('en-IN')}</span>
                </div>

                <div className="cd-km-options-group">
                  {/* Option 1: Limited KM */}
                  <label
                    className={`cd-km-card ${kmPackage === 'limited' ? 'is-selected' : ''}`}
                    onClick={() => setKmPackage('limited')}
                  >
                    <div className="cd-km-card-left">
                      <input
                        type="radio"
                        name="kmPackageRadio"
                        checked={kmPackage === 'limited'}
                        onChange={() => setKmPackage('limited')}
                        className="cd-custom-radio"
                      />
                      <div className="cd-km-desc">
                        <strong className="cd-km-name">
                          {vehicle.includedKm ? `${vehicle.includedKm * Math.max(1, Math.ceil(rentalHours / 24))} Kms Included` : '300 Kms Included'}
                        </strong>
                        <span className="cd-km-sub">
                          ₹{vehicle.extraKmRate || 10}/km charged in case of excess km
                        </span>
                      </div>
                    </div>
                    <div className="cd-km-card-price">
                      ₹{baseRentalAmount.toLocaleString('en-IN')}
                    </div>
                  </label>

                  {/* Option 2: Unlimited KM */}
                  <label
                    className={`cd-km-card ${kmPackage === 'unlimited' ? 'is-selected' : ''}`}
                    onClick={() => setKmPackage('unlimited')}
                  >
                    <div className="cd-km-card-left">
                      <input
                        type="radio"
                        name="kmPackageRadio"
                        checked={kmPackage === 'unlimited'}
                        onChange={() => setKmPackage('unlimited')}
                        className="cd-custom-radio"
                      />
                      <div className="cd-km-desc">
                        <strong className="cd-km-name">Unlimited Kms Included</strong>
                        <span className="cd-km-sub">
                          Drive as much as you want with zero extra km charges
                        </span>
                      </div>
                    </div>
                    <div className="cd-km-card-price">
                      ₹{(baseRentalAmount + unlimitedKmPremium).toLocaleString('en-IN')}
                    </div>
                  </label>
                </div>
              </div>

              {/* ======================================================
                  ZOOMCAR FEATURE 2: "Travel with confidence"
                  ====================================================== */}
              <div
                className={`cd-protection-card ${travelProtection ? 'is-active' : ''}`}
                onClick={() => setTravelProtection(!travelProtection)}
              >
                <div className="cd-protection-left">
                  <div className="cd-protection-icon">
                    <Shield size={18} color="#FF7A00" />
                  </div>
                  <div className="cd-protection-text">
                    <strong className="cd-protection-title">Travel with confidence</strong>
                    <span className="cd-protection-sub">
                      Your trip is secured against accidental damage with zero customer liability
                    </span>
                  </div>
                </div>
                <div className="cd-protection-right">
                  <span className={`cd-protection-pill ${travelProtection ? 'added' : ''}`}>
                    {travelProtection ? 'Added ✓' : 'Add'}
                  </span>
                  <span className="cd-protection-amount">₹{protectionFee}</span>
                </div>
              </div>

              {/* Refundable Deposit Notice */}
              <div className="cd-refund-notice-pill">
                <Info size={14} color="#1E40AF" />
                <span>₹{securityDeposit.toLocaleString('en-IN')} security deposit is 100% refunded within 24-48 hours after return.</span>
              </div>

              {/* ======================================================
                  TRANSPARENT PRICE SUMMARY & BREAKDOWN
                  ====================================================== */}
              <div className="cd-pricing-summary-card">
                <div className="cd-price-row">
                  <span>Base Fare ({rentalHours} hrs × ₹{hourlyRate})</span>
                  <span>₹{baseRentalAmount.toLocaleString('en-IN')}</span>
                </div>

                {kmPackage === 'unlimited' && (
                  <div className="cd-price-row">
                    <span>Unlimited Km Package Add-on</span>
                    <span>₹{unlimitedKmPremium.toLocaleString('en-IN')}</span>
                  </div>
                )}

                {travelProtection && (
                  <div className="cd-price-row">
                    <span>Accidental Damage Protection</span>
                    <span>₹{protectionFee.toLocaleString('en-IN')}</span>
                  </div>
                )}

                <div className="cd-price-row">
                  <span>Platform &amp; Convenience Fee</span>
                  <span>₹{platformFee}</span>
                </div>

                <div className="cd-price-row">
                  <span>GST &amp; Taxes (18%)</span>
                  <span>₹{taxAmount.toLocaleString('en-IN')}</span>
                </div>

                <div className="cd-price-row cd-deposit-row">
                  <span>
                    Refundable Security Deposit
                    <Info size={11} title="100% refunded to your source account" />
                  </span>
                  <span>₹{securityDeposit.toLocaleString('en-IN')}</span>
                </div>

                {/* Grand Total */}
                <div className="cd-price-total-row">
                  <div>
                    <strong className="cd-total-label">Total Payable</strong>
                    <span className="cd-total-sub">(Includes ₹{securityDeposit.toLocaleString('en-IN')} refundable deposit)</span>
                  </div>
                  <strong className="cd-grand-total">₹{grandTotal.toLocaleString('en-IN')}</strong>
                </div>
              </div>

              {/* Action Button */}
              {!isAvailable ? (
                <div style={{ marginTop: '16px' }}>
                  <div className="cd-unavailable-alert">
                    <AlertTriangle size={16} color="#DC2626" />
                    <span>Currently on a live trip &bull; Unavailable</span>
                  </div>
                  <button
                    type="button"
                    className="cd-primary-action-btn disabled"
                    disabled
                  >
                    Currently Unavailable
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/vehicles')}
                    className="cd-browse-alt-btn"
                  >
                    Browse Other Available Vehicles
                  </button>
                </div>
              ) : !isAuthenticated ? (
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="cd-primary-action-btn"
                >
                  <span>Login to Continue</span>
                  <ArrowRight size={18} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleProceedToBooking}
                  className="cd-primary-action-btn"
                >
                  <span>Proceed to Reserve</span>
                  <ArrowRight size={18} />
                </button>
              )}

              {/* Trust Footer */}
              <div className="cd-trust-guarantee-row">
                <ShieldCheck size={16} color="var(--orange-primary)" />
                <span>100% RC Verified &bull; CountryDrive KYC &amp; Safety Guaranteed</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE FLOATING BOTTOM RESERVATION BAR */}
      <div className="cd-mobile-sticky-bottom-bar">
        <div>
          <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Total Fare</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px' }}>
            <strong style={{ fontSize: '20px', color: '#0F172A', fontWeight: 800 }}>₹{grandTotal.toLocaleString('en-IN')}</strong>
            <span style={{ fontSize: '12px', color: '#64748B' }}>({rentalHours} hrs)</span>
          </div>
        </div>
        {!isAvailable ? (
          <button
            type="button"
            className="cd-primary-action-btn disabled"
            disabled
            style={{ padding: '10px 16px', fontSize: '13px' }}
          >
            Unavailable
          </button>
        ) : (
          <button
            type="button"
            className="cd-primary-action-btn"
            onClick={handleProceedToBooking}
            style={{ padding: '12px 22px', fontSize: '14px', borderRadius: '10px' }}
          >
            <span>Proceed to Reserve</span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
