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
  MessageSquare,
  AlertTriangle,
  UserCheck,
  Navigation,
  ExternalLink,
  Loader2,
  RefreshCw,
  Sparkles,
  HelpCircle,
  FileText,
  X,
  CheckCircle2,
  Phone,
  CalendarCheck,
  Award,
  Zap,
  Gauge
} from 'lucide-react';

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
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
  const [activeImage, setActiveImage] = useState(null);
  const [reviewsData, setReviewsData] = useState({ reviews: [], total: 0, averageRating: 0 });

  // In-page navigation tab
  const [activeTab, setActiveTab] = useState('overview');

  // Booking drawer edit toggle
  const [showEditDrawer, setShowEditDrawer] = useState(false);
  const [showPriceBreakdown, setShowPriceBreakdown] = useState(false);

  // Quote configuration
  const [hours, setHours] = useState(4);
  const [city, setCity] = useState('');
  const [pickupOption, setPickupOption] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [distanceKm, setDistanceKm] = useState(null);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [startDateTime, setStartDateTime] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 1);
    d.setMinutes(0);
    return d.toISOString().slice(0, 16);
  });

  // Acquire user's real-time high-accuracy GPS position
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
          setActiveImage(v.image);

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

  // Vendor-synced pickup hubs & options for this specific vehicle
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
      label: `Doorstep Delivery (${mainCity} Area - Within 15 km)`,
      value: `Doorstep Delivery, ${mainCity}`,
    });

    list.push({
      id: 'AIRPORT_RAILWAY',
      label: `Airport / Railway Station Delivery (${mainCity})`,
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

  // Calculate pricing quote matching backend formula
  const endDateTime = new Date(new Date(startDateTime).getTime() + hours * 60 * 60 * 1000).toISOString();
  const quote = bookingService.calculateFareQuote(
    vehicle.price,
    startDateTime,
    endDateTime,
    vehicle.securityDeposit || 3000
  );

  const isAvailable = (!vehicle.status || vehicle.status === 'AVAILABLE') && vehicle.isAvailable !== false;

  const handleProceedToBooking = () => {
    if (!isAvailable) return;
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    navigate(`/booking/${vehicle.id}?hours=${hours}&city=${encodeURIComponent(vehicle.city || city)}&hub=${encodeURIComponent(pickupOption)}&start=${encodeURIComponent(startDateTime)}`);
  };

  // Real uploaded photos from vehicle
  const images = vehicle.allMedia?.length > 0
    ? vehicle.allMedia.map((m) => m.fileUrl || m.url || m.thumbnailUrl).filter(Boolean)
    : [vehicle.image].filter(Boolean);

  const startDateObj = new Date(startDateTime);
  const endDateObj = new Date(new Date(startDateTime).getTime() + hours * 60 * 60 * 1000);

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
              <ChevronLeft size={16} /> Vehicles
            </Link>
            <span className="cd-breadcrumb-sep">/</span>
            <span className="cd-breadcrumb-current">{vehicle.city || 'Available Fleet'}</span>
            <span className="cd-breadcrumb-sep">/</span>
            <strong className="cd-breadcrumb-item-active">{vehicle.name}</strong>
          </div>

          {distanceKm && (
            <div className="cd-gps-distance-pill">
              <Navigation size={13} color="var(--orange-primary)" />
              <span>{distanceKm === '< 1' ? 'Within walking distance (< 1 km)' : `${distanceKm} km from you`}</span>
            </div>
          )}
        </div>
      </div>

      <div className="section-inner cd-detail-container">
        {/* ========================================================
            HERO VEHICLE SHOWCASE & GALLERY (Crisp, Uncropped, Clean)
            ======================================================== */}
        <div className="cd-hero-showcase-card">
          <div className="cd-hero-image-stage">
            <VehicleImage
              vehicle={vehicle}
              src={activeImage || vehicle.image}
              alt={vehicle.name}
              className="cd-hero-vehicle-img"
            />

            {/* Badges Overlay */}
            <div className="cd-hero-badges-row">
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

          {/* Real Photo Thumbnails Row (Only shown when vehicle has multiple photos) */}
          {images.length > 1 && (
            <div className="cd-hero-thumbs-row">
              {images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`cd-hero-thumb-btn ${activeImage === imgUrl ? 'is-active' : ''}`}
                  onClick={() => setActiveImage(imgUrl)}
                >
                  <VehicleImage vehicle={vehicle} src={imgUrl} alt={`Angle ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ========================================================
            4-PILL KEY SPECS BAR (CountryDrive Orange Squircles)
            ======================================================== */}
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

        {/* ========================================================
            IN-PAGE TAB NAVIGATION (CountryDrive Orange Underline)
            ======================================================== */}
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
            Verified Reviews ({reviewsData.total || (reviewsData.reviews?.length || 0)})
          </button>
        </div>

        {/* ========================================================
            MAIN TWO-COLUMN LAYOUT
            Left Column: Real Vehicle Details & Host Info
            Right Column: Sticky Schedule & Reservation Card
            ======================================================== */}
        <div className="cd-detail-grid">
          {/* LEFT COLUMN */}
          <div className="cd-detail-left-col">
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

              {/* Real Rental Parameters Grid */}
              <div className="cd-rental-params-grid">
                <div className="cd-param-tile">
                  <span className="cd-param-lbl">DAILY KILOMETRE LIMIT</span>
                  <strong className="cd-param-val">
                    {vehicle.includedKm ? `${vehicle.includedKm} km / day free` : 'Unlimited Kilometres'}
                  </strong>
                </div>
                <div className="cd-param-tile">
                  <span className="cd-param-lbl">EXTRA KM CHARGE</span>
                  <strong className="cd-param-val">
                    ₹{vehicle.extraKmRate || 12} / km
                  </strong>
                </div>
                <div className="cd-param-tile">
                  <span className="cd-param-lbl">REFUNDABLE DEPOSIT</span>
                  <strong className="cd-param-val">
                    ₹{vehicle.securityDeposit || quote.securityDeposit}
                  </strong>
                </div>
                <div className="cd-param-tile">
                  <span className="cd-param-lbl">RC &amp; PERMIT STATUS</span>
                  <strong className="cd-param-val" style={{ color: '#16A34A', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle2 size={14} /> 100% Commercial RC
                  </strong>
                </div>
              </div>
            </div>

            {/* PICKUP LOCATION SECTION (Real Data & Real GPS Distance) */}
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

              {/* Host & Fleet Partner Card */}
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

            {/* INCLUDED PERKS SECTION */}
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

            {/* POLICIES & RENTAL RULES */}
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
                    The ₹{quote.securityDeposit} security deposit is released within 24-48 hours after vehicle return
                    and safety handover check directly into your original payment source.
                  </p>
                </div>
              </div>
            </div>

            {/* VERIFIED CUSTOMER REVIEWS */}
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

          {/* RIGHT COLUMN: STICKY RESERVATION & PRICING CARD */}
          <div className="cd-detail-right-col">
            <div className="cd-sticky-booking-widget">
              {/* Header: Rate & Info */}
              <div className="cd-widget-header">
                <div>
                  <span className="cd-widget-badge">LIVE RESERVATION</span>
                  <div className="cd-widget-rate">
                    <span className="curr">₹</span>
                    <span className="amount">{vehicle.price}</span>
                    <span className="unit">/ hour</span>
                  </div>
                </div>
                <div className="cd-rating-pill-compact">
                  <Star size={13} fill="#FFB800" color="#FFB800" />
                  <strong>{reviewsData.averageRating ? Number(reviewsData.averageRating).toFixed(1) : (vehicle.rating || '4.8')}</strong>
                </div>
              </div>
              <span className="cd-widget-sub">No surge pricing • All taxes &amp; GST included</span>

              {/* 2-CELL PICK-UP & DROP-OFF SCHEDULE BOX */}
              <div className="cd-schedule-box">
                <div className="cd-schedule-cell" onClick={() => setShowEditDrawer(!showEditDrawer)}>
                  <div className="cd-cell-top">
                    <span className="cd-cell-tag">PICK-UP</span>
                    <button type="button" className="cd-cell-edit-btn" onClick={(e) => { e.stopPropagation(); setShowEditDrawer(!showEditDrawer); }}>
                      Edit
                    </button>
                  </div>
                  <div className="cd-cell-date">{formatPickupDate(startDateObj)}</div>
                  <div className="cd-cell-time">{formatPickupTime(startDateObj)} • {vehicle.city || 'Hub'}</div>
                </div>

                <div className="cd-schedule-cell" onClick={() => setShowEditDrawer(!showEditDrawer)}>
                  <div className="cd-cell-top">
                    <span className="cd-cell-tag">DROP-OFF</span>
                    <button type="button" className="cd-cell-edit-btn" onClick={(e) => { e.stopPropagation(); setShowEditDrawer(!showEditDrawer); }}>
                      Edit
                    </button>
                  </div>
                  <div className="cd-cell-date">{formatPickupDate(endDateObj)}</div>
                  <div className="cd-cell-time">{formatPickupTime(endDateObj)} • {vehicle.city || 'Hub'}</div>
                </div>
              </div>

              {/* SCHEDULE EDIT DRAWER */}
              {showEditDrawer && (
                <div className="cd-schedule-drawer">
                  <div className="cd-drawer-top">
                    <span>Adjust Duration &amp; Hub</span>
                    <button type="button" onClick={() => setShowEditDrawer(false)} className="cd-drawer-close">
                      <X size={15} />
                    </button>
                  </div>

                  <div className="cd-form-item">
                    <label>Pickup Location / Hub</label>
                    <select value={pickupOption} onChange={(e) => setPickupOption(e.target.value)}>
                      {pickupOptions.map((opt) => (
                        <option key={opt.id} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="cd-form-item">
                    <label>Rental Duration</label>
                    <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
                      <option value={1}>1 Hour</option>
                      <option value={2}>2 Hours</option>
                      <option value={4}>4 Hours (Standard)</option>
                      <option value={8}>8 Hours (Full Day)</option>
                      <option value={12}>12 Hours</option>
                      <option value={24}>24 Hours (Full 1 Day)</option>
                      <option value={48}>48 Hours (Weekend Getaway)</option>
                    </select>
                  </div>

                  <div className="cd-form-item" style={{ position: 'relative', minHeight: '60px' }}>
                    <ModernDateTimePicker
                      value={startDateTime}
                      onChange={(val) => setStartDateTime(val)}
                      label="Trip Start Date & Time"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowEditDrawer(false)}
                    className="cd-btn-apply-drawer"
                  >
                    Done Updating
                  </button>
                </div>
              )}

              {/* Full Refund Guarantee Banner */}
              <div className="cd-refund-notice-pill">
                <Info size={14} color="#1E40AF" />
                <span>₹{quote.securityDeposit} security deposit is 100% refunded within 24-48 hours after return.</span>
              </div>

              {/* Transparent Price Summary & Breakdown */}
              <div className="cd-pricing-summary-card">
                <div className="cd-price-row">
                  <span>Base Rental ({quote.rentalHours} hrs × ₹{quote.hourlyRate})</span>
                  <span>₹{quote.baseRentalAmount}</span>
                </div>
                <div className="cd-price-row">
                  <span>Platform &amp; Convenience Fee</span>
                  <span>₹{quote.platformFee}</span>
                </div>
                <div className="cd-price-row">
                  <span>GST &amp; Taxes (18%)</span>
                  <span>₹{quote.taxAmount}</span>
                </div>
                <div className="cd-price-row cd-deposit-row">
                  <span>
                    Refundable Security Deposit
                    <Info size={11} title="100% refunded to your original payment source" />
                  </span>
                  <span>₹{quote.securityDeposit}</span>
                </div>

                <div className="cd-price-total-row">
                  <div>
                    <strong className="cd-total-label">Total Payable</strong>
                    <span className="cd-total-sub">(Includes ₹{quote.securityDeposit} refundable deposit)</span>
                  </div>
                  <strong className="cd-grand-total">₹{quote.grandTotal}</strong>
                </div>
              </div>

              {/* Primary Action Button */}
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
            <strong style={{ fontSize: '20px', color: '#0F172A', fontWeight: 800 }}>₹{quote.grandTotal}</strong>
            <span style={{ fontSize: '12px', color: '#64748B' }}>({hours} hrs)</span>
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
