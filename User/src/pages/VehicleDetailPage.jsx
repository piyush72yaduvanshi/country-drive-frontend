import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { formatLocalTripTime, readTripDates } from '../utils/tripDates';
import { vehicleService } from '../services/vehicleService';
import { bookingService } from '../services/bookingService';
import RecurringBookingForm from '../components/vehicle/RecurringBookingForm';
import { reviewService } from '../services/reviewService';
import { useAuth } from '../context/AuthContext';
import { VehicleDetailSkeleton } from '../components/common/SkeletonCard';
import VehicleImage from '../components/vehicle/VehicleImage';
import TripDateTimePicker from '../components/common/TripDateTimePicker';
import {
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
  Sparkles,
  FileText,
  X,
  CheckCircle2,
  Heart,
  Share2,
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
  const [searchParams] = useSearchParams();
  const selectedTrip = readTripDates(searchParams);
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
  const [showPriceBreakdown, setShowPriceBreakdown] = useState(true);
  const [showMobileBreakdown, setShowMobileBreakdown] = useState(false);

  // KM Package selection ('limited' | 'unlimited')
  // Hub & City configuration
  const [city, setCity] = useState('');
  const [pickupOption, setPickupOption] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [distanceKm, setDistanceKm] = useState(null);
  const [detectingLocation, setDetectingLocation] = useState(false);

  // Accurate Pick-up and Drop-off State
  const [startDateTime, setStartDateTime] = useState(() => {
    if (selectedTrip) return selectedTrip.start;
    const d = new Date();
    d.setHours(d.getHours() + 2);
    d.setMinutes(0);
    return formatLocalTripTime(d);
  });

  const [endDateTime, setEndDateTime] = useState(() => {
    if (selectedTrip) return selectedTrip.end;
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(d.getHours() + 2);
    d.setMinutes(0);
    return formatLocalTripTime(d);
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

  // Handle Pickup change and ensure Drop-off remains valid
  const handlePickupChange = (newStart) => {
    setStartDateTime(newStart);
    const startMs = new Date(newStart).getTime();
    const endMs = new Date(endDateTime).getTime();
    if (isNaN(endMs) || endMs <= startMs) {
      // Auto-set drop-off to start + 24 hours
      const autoEnd = new Date(startMs + 24 * 60 * 60 * 1000);
      setEndDateTime(formatLocalTripTime(autoEnd));
    }
  };

  // Handle Dropoff change and ensure it's after pickup
  const handleDropoffChange = (newEnd) => {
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
  const platformFee = 99;
  const subtotalBeforeTax = baseRentalAmount + platformFee;
  const taxAmount = Math.round(subtotalBeforeTax * 0.18);
  const securityDeposit = Math.round(Number(vehicle.securityDeposit) || 3000);
  const grandTotal = Math.round(subtotalBeforeTax + taxAmount + securityDeposit);

  const isAvailable = (!vehicle.status || vehicle.status === 'AVAILABLE') && vehicle.isAvailable !== false;
  const listingStatus = isAvailable ? 'Listing active' : ({
    BOOKED: 'Currently booked',
    ACTIVE_RENTAL: 'On a live trip',
    RETURN_INSPECTION: 'Return inspection in progress',
    MAINTENANCE: 'Under maintenance',
  }[vehicle.status] ?? 'Listing unavailable');
  const nowLocal = formatLocalTripTime(new Date());
  const scheduleError = startDateTime < nowLocal
    ? 'Pickup must be in the future.'
    : endDateTime <= startDateTime ? 'Drop-off must be after pickup.' : '';

  const handleProceedToBooking = () => {
    if (!isAvailable) return;
    if (scheduleError) {
      setShowEditDrawer(true);
      return;
    }
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    navigate(`/booking/${vehicle.id}?hours=${rentalHours}&city=${encodeURIComponent(vehicle.city || city)}&hub=${encodeURIComponent(pickupOption)}&start=${encodeURIComponent(startDateTime)}&end=${encodeURIComponent(endDateTime)}`);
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

  const renderScheduleBox = (isMobile = false) => (
    <div className={isMobile ? 'cd-mobile-schedule-wrap' : 'cd-desktop-schedule-wrap'}>
      <div className="cd-simple-schedule">
        <div className="cd-simple-schedule-header">
          <strong>Trip schedule</strong>
          <button type="button" className="cd-cell-edit-btn"
            aria-expanded={showEditDrawer} disabled={showEditDrawer && Boolean(scheduleError)}
            onClick={() => setShowEditDrawer(!showEditDrawer)}>
            {showEditDrawer ? 'Done' : 'Edit'}
          </button>
        </div>
        {showEditDrawer ? (
          <div className="cd-simple-schedule-grid">
            {[
              { label: 'Pickup', value: startDateTime, onChange: handlePickupChange, minDateTime: nowLocal },
              { label: 'Drop-off', value: endDateTime, onChange: handleDropoffChange,
                minDateTime: [nowLocal, formatLocalTripTime(new Date(new Date(startDateTime).getTime() + 60_000))].sort().at(-1) },
            ].map(({ label, value, onChange, minDateTime }) => (
              <fieldset key={label} className="cd-schedule-date-row cd-schedule-custom-picker">
                <legend>{label}</legend>
                <TripDateTimePicker label={label} value={value} minDateTime={minDateTime} onChange={onChange} />
              </fieldset>
            ))}
            <label className="cd-simple-schedule-hub">
              Pickup hub
              <select value={pickupOption} onChange={(event) => setPickupOption(event.target.value)}>
                {pickupOptions.map((option) => (
                  <option key={option.id} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          </div>
        ) : (
          <div className="cd-simple-schedule-grid">
            {[
              ['Pick-up', startDateObj],
              ['Drop-off', endDateObj],
            ].map(([label, date]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{formatPickupDate(date)}</strong>
                <span>{formatPickupTime(date)}</span>
              </div>
            ))}
          </div>
        )}
        {scheduleError && <p className="cd-trip-date-error" role="alert">{scheduleError}</p>}
        <div className="cd-simple-schedule-footer">
          <span>{pickupOptions.find((option) => option.value === pickupOption)?.label || vehicle.city || 'Pickup hub'}</span>
          <span>{scheduleError ? 'Check trip times' : `${rentalHours} hours`}</span>
        </div>
        <div className="cd-schedule-availability">
          <span className={`cd-schedule-status ${isAvailable ? 'is-active' : ''}`}>{listingStatus}</span>
          {isAvailable && <small>Selected times are checked when you reserve.</small>}
        </div>
      </div>
    </div>
  );

  return (
    <div className="cd-vehicle-detail-root">
      {/* Top Breadcrumb Header */}
      <div className="cd-breadcrumb-strip">
        <div className="cd-breadcrumb-inner">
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

      <div className="cd-detail-container">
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
                  <span>{activeImageIdx + 1} / {images.length || 1}</span>
                </div>
              </div>

                {/* Top Actions: Heart Wishlist & Share */}
                <div className="cd-gallery-top-actions">
                  <button
                    type="button"
                    className={`cd-action-circle-btn ${isSaved ? 'active' : ''}`}
                    onClick={() => setIsSaved(!isSaved)}
                    aria-pressed={isSaved}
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
                      <span className="cd-status-dot green"></span> {listingStatus}
                    </span>
                  ) : (
                    <span className="cd-tag cd-tag-red">
                      <span className="cd-status-dot red"></span> {listingStatus}
                    </span>
                  )}
                </div>
              {/* Thumbnails Row if multiple photos exist */}
              {images.length > 1 && (
                <div className="cd-gallery-thumbs-strip">
                  {images.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`cd-thumb-tile ${activeImageIdx === idx ? 'is-active' : ''}`}
                      aria-label={`Show photo ${idx + 1}`}
                      aria-pressed={activeImageIdx === idx}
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
                  <img src="/countrydrive-art/spec-transmission.webp" alt="" width="26" height="26" />
                </div>
                <div className="cd-spec-content">
                  <strong className="cd-spec-val">{vehicle.transmission || 'Manual'}</strong>
                  <span className="cd-spec-lbl">Transmission</span>
                </div>
              </div>

              <div className="cd-spec-item">
                <div className="cd-spec-icon-wrap">
                  <img src="/countrydrive-art/spec-capacity.webp" alt="" width="26" height="26" />
                </div>
                <div className="cd-spec-content">
                  <strong className="cd-spec-val">{vehicle.seats ?? 5} Seats</strong>
                  <span className="cd-spec-lbl">Capacity</span>
                </div>
              </div>

              <div className="cd-spec-item">
                <div className="cd-spec-icon-wrap">
                  <img src="/countrydrive-art/fuel.webp" alt="" width="26" height="26" />
                </div>
                <div className="cd-spec-content">
                  <strong className="cd-spec-val">{vehicle.fuel || 'Petrol'}</strong>
                  <span className="cd-spec-lbl">Fuel Type</span>
                </div>
              </div>

              <div className="cd-spec-item">
                <div className="cd-spec-icon-wrap">
                  <img src="/countrydrive-art/spec-body-type.webp" alt="" width="26" height="26" />
                </div>
                <div className="cd-spec-content">
                  <strong className="cd-spec-val">{vehicle.type || 'Hatchback'}</strong>
                  <span className="cd-spec-lbl">Body Type</span>
                </div>
              </div>
            </div>

            {/* MOBILE ONLY: SCHEDULE & DURATION PICKER AT THE TOP */}
            {renderScheduleBox(true)}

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

              {vehicle.description && !vehicle.description.trim().startsWith('[Pickup Hub:') && (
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
                    {detectingLocation ? <Loader2 size={13} className="spin" /> : <Navigation size={13} />}
                    <span>{detectingLocation ? 'Updating...' : 'Check distance'}</span>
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
                    A ₹{securityDeposit.toLocaleString('en-IN')} refundable security deposit applies. Track its status in Booking Details after vehicle return and safety handover check.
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

              {/* SCHEDULE & HUB SELECTION */}
              {renderScheduleBox(false)}

              {/* Refundable Deposit Notice */}
              <div className="cd-refund-notice-pill">
                <Info size={14} color="#1E40AF" />
                <span>₹{securityDeposit.toLocaleString('en-IN')} security deposit. Track its status in Booking Details after return.</span>
              </div>

              {/* ======================================================
                  TRANSPARENT PRICE SUMMARY & BREAKDOWN
                  ====================================================== */}
              <div className="cd-pricing-summary-card">
                <div className="cd-price-row">
                  <span>Base Fare ({rentalHours} hrs × ₹{hourlyRate})</span>
                  <span>₹{baseRentalAmount.toLocaleString('en-IN')}</span>
                </div>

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
                    <span>{listingStatus}</span>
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

              {isAuthenticated && vehicle.availabilityType !== 'WITH_DRIVER_ONLY' && (
                <RecurringBookingForm key={vehicle.id} vehicleId={vehicle.id} hourlyRate={Number(vehicle.hourlyRate || vehicle.pricePerHour || 0)} />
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
        <div
          className="cd-mobile-fare-info"
          onClick={() => setShowMobileBreakdown((prev) => !prev)}
          role="button"
          tabIndex={0}
        >
          <div className="cd-mobile-fare-tag">
            <span>Total Fare</span>
            <ChevronUp size={12} className={`cd-breakdown-chevron ${showMobileBreakdown ? 'open' : ''}`} />
          </div>
          <div className="cd-mobile-fare-amount">
            <strong>₹{grandTotal.toLocaleString('en-IN')}</strong>
            <span className="cd-mobile-hours-tag">({rentalHours}h)</span>
          </div>
          <span className="cd-mobile-breakdown-hint">Tap for breakup</span>
        </div>

        {!isAvailable ? (
          <button
            type="button"
            className="cd-primary-action-btn disabled"
            disabled
          >
            Unavailable
          </button>
        ) : !isAuthenticated ? (
          <button
            type="button"
            onClick={openAuthModal}
            className="cd-primary-action-btn"
          >
            <span>Login to Book</span>
            <ArrowRight size={15} />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleProceedToBooking}
            className="cd-primary-action-btn"
          >
            <span>Proceed to Reserve</span>
            <ArrowRight size={15} />
          </button>
        )}
      </div>

      {/* MOBILE PRICE BREAKDOWN BOTTOM SHEET */}
      {showMobileBreakdown && (
        <div className="cd-mobile-breakdown-overlay" onClick={() => setShowMobileBreakdown(false)}>
          <div className="cd-mobile-breakdown-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="cd-sheet-head">
              <div>
                <strong style={{ fontSize: '15px', color: '#0F172A' }}>Fare Breakdown</strong>
                <span style={{ fontSize: '11.5px', color: '#64748B', display: 'block' }}>Transparent pricing &bull; No hidden charges</span>
              </div>
              <button
                type="button"
                className="cd-sheet-close-btn"
                onClick={() => setShowMobileBreakdown(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="cd-sheet-body">
              <div className="cd-price-row">
                <span>Base Fare ({rentalHours} hrs × ₹{hourlyRate})</span>
                <span>₹{baseRentalAmount.toLocaleString('en-IN')}</span>
              </div>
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
                  <Info size={11} title="100% refunded to source account" />
                </span>
                <span>₹{securityDeposit.toLocaleString('en-IN')}</span>
              </div>

              <div className="cd-price-total-row" style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed #CBD5E1' }}>
                <div>
                  <strong className="cd-total-label">Total Payable</strong>
                  <span className="cd-total-sub">(Includes ₹{securityDeposit.toLocaleString('en-IN')} refundable deposit)</span>
                </div>
                <strong className="cd-grand-total">₹{grandTotal.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            <button
              type="button"
              className="cd-primary-action-btn"
              onClick={() => {
                setShowMobileBreakdown(false);
                handleProceedToBooking();
              }}
              style={{ marginTop: '16px', width: '100%' }}
            >
              <span>{isAuthenticated ? 'Proceed to Reserve' : 'Login to Book'}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
