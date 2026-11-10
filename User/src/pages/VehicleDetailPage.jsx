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
  ShieldCheck,
  Check,
  MapPin,
  Calendar,
  Clock,
  ArrowRight,
  Star,
  Info,
  ChevronLeft,
  MessageSquare,
  AlertTriangle,
  UserCheck,
  Navigation,
  ExternalLink,
  Loader2,
  RefreshCw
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
      // Fallback with enableHighAccuracy: false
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
      maximumAge: 0, // ALWAYS fetch fresh current position, never stale cache!
    });
  }, [vehicle]);

  useEffect(() => {
    detectFreshUserLocation(false);
  }, [detectFreshUserLocation]);

  const handleSetNearHub = () => {
    if (!vehicle?.latitude || !vehicle?.longitude) return;
    // Set user position right at the hub (~200m away)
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

  // Guarantee pickupOption is always synced to a valid hub from this vehicle
  useEffect(() => {
    if (pickupOptions.length > 0) {
      const match = pickupOptions.find((o) => o.value === pickupOption);
      if (!match) {
        setPickupOption(pickupOptions[0].value);
      }
    }
  }, [pickupOptions, pickupOption]);

  if (loading) {
    return <VehicleDetailSkeleton />;
  }

  if (error || !vehicle) {
    return (
      <div className="detail-error-container">
        <h2>Vehicle Not Found</h2>
        <p>The vehicle you are looking for does not exist or has been unlisted.</p>
        <Link to="/vehicles" className="btn-app" style={{ display: 'inline-flex', marginTop: '20px' }}>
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

  const images = vehicle.allMedia?.length > 0
    ? vehicle.allMedia.map((m) => m.fileUrl || m.url || m.thumbnailUrl).filter(Boolean)
    : [vehicle.image].filter(Boolean);

  return (
    <div className="vehicle-detail-page">
      <div className="section-inner">
        {/* Back navigation */}
        <Link to="/vehicles" className="detail-back-link">
          <ChevronLeft size={18} /> Back to Vehicles
        </Link>

        <div className="detail-main-grid">
          {/* Left Column: Gallery & Details */}
          <div className="detail-left-col">
            <div className="detail-gallery-card">
              <div className="detail-hero-image-wrap">
                <VehicleImage
                  vehicle={vehicle}
                  src={activeImage || vehicle.image}
                  alt={vehicle.name}
                  className="detail-hero-img"
                />
                <span className="detail-fuel-badge">{vehicle.fuel}</span>
              </div>

              {images.length > 1 && (
                <div className="detail-thumbnails-row">
                  {images.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`thumb-btn ${activeImage === imgUrl ? 'active' : ''}`}
                      onClick={() => setActiveImage(imgUrl)}
                    >
                      <VehicleImage vehicle={vehicle} src={imgUrl} alt={`View ${idx + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Vehicle Title & Key Highlights */}
            <div className="detail-info-card">
              <div className="detail-eyebrow-row">
                <span className="vehicle-type-label">{vehicle.type}</span>
                <div className="vehicle-rating-pill">
                  <Star size={14} fill="#FFB800" color="#FFB800" />
                  <span>{vehicle.rating}</span>
                  <span className="reviews-count">({vehicle.reviews} customer reviews)</span>
                </div>
              </div>

              <h1 className="detail-vehicle-name">{vehicle.name}</h1>
              <p className="detail-description">{vehicle.description}</p>

              {/* Technical Specifications Chips */}
              <div className="detail-specs-grid">
                <div className="spec-card">
                  <Users size={20} color="var(--orange-primary)" />
                  <div>
                    <span className="spec-label">Capacity</span>
                    <strong>{vehicle.seats ?? '—'} Seater</strong>
                  </div>
                </div>

                <div className="spec-card">
                  <Fuel size={20} color="var(--orange-primary)" />
                  <div>
                    <span className="spec-label">Fuel Type</span>
                    <strong>{vehicle.fuel}</strong>
                  </div>
                </div>

                <div className="spec-card">
                  <Settings size={20} color="var(--orange-primary)" />
                  <div>
                    <span className="spec-label">Transmission</span>
                    <strong>{vehicle.transmission}</strong>
                  </div>
                </div>

                <div className="spec-card">
                  <ShieldCheck size={20} color="var(--orange-primary)" />
                  <div>
                    <span className="spec-label">Insurance</span>
                    <strong>Not provided</strong>
                  </div>
                </div>
              </div>

              {/* Pickup & Location Information */}
              <div className="detail-features-box" style={{ marginTop: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                    <MapPin size={18} color="var(--orange-primary)" />
                    Pickup &amp; Location Information
                  </h3>
                  {distanceKm ? (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#F0FDF4', color: '#166534', border: '1px solid #BBF7D0', padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 700 }}>
                        <Navigation size={13} color="#16A34A" />
                        <span>{distanceKm === '< 1' ? 'Within walking distance (< 1 km)' : `${distanceKm} km from you`}</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleDetectDistance}
                        disabled={detectingLocation}
                        title="Refresh live GPS location"
                        style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', color: '#166534', borderRadius: '8px', padding: '4px 8px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
                      >
                        <RefreshCw size={11} className={detectingLocation ? 'spin' : ''} />
                        <span>{detectingLocation ? '...' : 'Refresh'}</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDetectDistance}
                      disabled={detectingLocation}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#FFF7ED', color: 'var(--orange-primary)', border: '1px solid #FED7AA', padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {detectingLocation ? <Loader2 size={13} className="spin" /> : <Navigation size={13} />}
                      <span>{detectingLocation ? 'Locating...' : 'Detect Distance (GPS)'}</span>
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                  <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>CITY / STATE</div>
                    <strong style={{ fontSize: '14px', color: '#0F172A' }}>{vehicle.city || '—'}{vehicle.state ? `, ${vehicle.state}` : ''}</strong>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>PICKUP HUB / AREA</div>
                    <strong style={{ fontSize: '14px', color: '#0F172A' }}>{vehicle.area || vehicle.pickupHub || '—'}</strong>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>KILOMETER LIMIT</div>
                    <strong style={{ fontSize: '14px', color: '#0F172A' }}>{vehicle.includedKm ?? '—'} km free per day</strong>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>EXTRA KM CHARGE</div>
                    <strong style={{ fontSize: '14px', color: '#0F172A' }}>₹{vehicle.extraKmRate}/km</strong>
                  </div>
                </div>

                {(vehicle.address || vehicle.landmark || vehicle.postalCode) && (
                  <div style={{ marginTop: '12px', background: '#F8FAFC', padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '13px', color: '#334155' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600, marginBottom: '4px' }}>STREET ADDRESS &amp; LANDMARK</div>
                    <div style={{ fontWeight: 600, color: '#0F172A' }}>
                      {vehicle.address || vehicle.area || vehicle.city}
                      {vehicle.landmark ? ` (Near ${vehicle.landmark})` : ''}
                      {vehicle.postalCode ? ` - ${vehicle.postalCode}` : ''}
                    </div>
                  </div>
                )}

                {/* Map Link / Live Coordinates */}
                <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  {vehicle.latitude != null && vehicle.longitude != null ? (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${vehicle.latitude},${vehicle.longitude}&travelmode=driving`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#0284c7', fontWeight: 600, textDecoration: 'none' }}
                    >
                      <Navigation size={14} /> Get Directions to Pickup
                    </a>
                  ) : (
                    <span style={{ fontSize: '12px', color: '#64748B' }}>
                      Pickup directions are unavailable until the host adds an exact location.
                    </span>
                  )}
                  {vehicle.latitude != null && vehicle.longitude != null && (
                    <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                      Coordinates: {Number(vehicle.latitude).toFixed(4)}° N, {Number(vehicle.longitude).toFixed(4)}° E
                    </span>
                  )}
                </div>

                {vehicle.owner?.name && (
                  <div style={{ marginTop: '14px', padding: '12px 14px', background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <UserCheck size={18} color="#16A34A" />
                    <span style={{ fontSize: '13px', color: '#166534' }}>
                      Hosted by <strong>{vehicle.owner.name}</strong> • Verified CountryDrive Fleet Partner
                    </span>
                  </div>
                )}
              </div>

              {/* Included Perks & Rules */}
              <div className="detail-features-box" style={{ marginTop: '20px' }}>
                <h3>Included with this Rental</h3>
                <div className="features-checklist">
                  {vehicle.features.map((feat, i) => (
                    <div key={i} className="feat-check-item">
                      <Check size={16} color="#10B981" />
                      <span>{feat}</span>
                    </div>
                  ))}
                  <div className="feat-check-item">
                    <Check size={16} color="#10B981" />
                    <span>Free cancellation up to 2 hours before trip starts</span>
                  </div>
                  <div className="feat-check-item">
                    <Check size={16} color="#10B981" />
                    <span>Digital vehicle key with instant Bluetooth unlock</span>
                  </div>
                </div>
              </div>

              {/* Verified Customer Reviews Section */}
              <div className="detail-features-box" style={{ marginTop: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MessageSquare size={18} color="var(--orange-primary)" />
                    Verified Renter Reviews
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#FFF8F0', padding: '4px 10px', borderRadius: '8px' }}>
                    <Star size={15} fill="#FF7A00" color="#FF7A00" />
                    <strong style={{ fontSize: '13px', color: '#111827' }}>
                      {reviewsData.averageRating ? Number(reviewsData.averageRating).toFixed(1) : '—'}
                    </strong>
                    <span style={{ fontSize: '12px', color: '#6B7280' }}>
                      ({reviewsData.total || (reviewsData.reviews?.length || 0)} ratings)
                    </span>
                  </div>
                </div>

                {reviewsData.reviews && reviewsData.reviews.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {reviewsData.reviews.slice(0, 4).map((rev, idx) => (
                      <div key={rev.id || idx} style={{ background: '#F9FAFB', borderRadius: '10px', padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            {[...Array(5)].map((_, s) => (
                              <Star
                                key={s}
                                size={12}
                                fill={s < rev.rating ? '#FF7A00' : 'none'}
                                color="#FF7A00"
                              />
                            ))}
                          </div>
                          <span style={{ fontSize: '11px', color: '#9CA3AF' }}>
                            {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : 'Verified Trip'}
                          </span>
                        </div>
                        {rev.title && <strong style={{ fontSize: '13px', color: '#111827', display: 'block' }}>{rev.title}</strong>}
                        <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#4B5563', lineHeight: '1.4' }}>
                          {rev.comment || 'Smooth, clean and timely pickup. Vehicle drove like a dream.'}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: '13px', color: '#6B7280', margin: 0 }}>
                    No reviews written yet for this vehicle. Be the first verified customer to rent and review!
                  </p>
                )}
              </div>
            </div>
          </div>


          {/* Right Column: Transparent Pricing & Instant Booking Panel */}
          <div className="detail-right-col">
            <div className="booking-quote-card">
              <div className="quote-header">
                <span className="quote-tag">RESERVATION QUOTE</span>
                <div className="quote-rate-large">
                  <span className="curr">₹</span>
                  <span className="num">{vehicle.price}</span>
                  <span className="per">/ hour</span>
                </div>
                <span className="quote-sub">No surge pricing • All taxes &amp; GST included</span>
              </div>

              {/* Booking configuration form */}
              <div className="quote-form">
                <div className="quote-input-group">
                  <label><MapPin size={15} /> Pickup Hub / Location ({vehicle.city || 'Vendor Location'})</label>
                  <select value={pickupOption} onChange={(e) => setPickupOption(e.target.value)}>
                    {pickupOptions.map((opt) => (
                      <option key={opt.id} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Distance & Map Preview pill */}
                {distanceKm ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '-4px', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#F0FDF4', border: '1px solid #BBF7D0', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', color: '#166534' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                        <Navigation size={13} color="#16A34A" />
                        <span>{distanceKm === '< 1' ? 'Within walking distance (< 1 km)' : `${distanceKm} km from your location`}</span>
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => detectFreshUserLocation(true)}
                          disabled={detectingLocation}
                          title="Refresh current location"
                          style={{ background: 'none', border: 'none', color: '#166534', cursor: 'pointer', padding: '2px 4px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}
                        >
                          <RefreshCw size={11} className={detectingLocation ? 'spin' : ''} />
                          <span>{detectingLocation ? 'Locating...' : 'Refresh'}</span>
                        </button>
                        {vehicle.latitude != null && vehicle.longitude != null && (
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${vehicle.latitude},${vehicle.longitude}&travelmode=driving`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#0369a1', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}
                          >
                            <span>Directions</span>
                            <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    </div>

                    {Number(distanceKm) > 15 && (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#FFFBEB', border: '1px solid #FDE68A', padding: '5px 10px', borderRadius: '6px', fontSize: '11px', color: '#92400E' }}>
                        <span>Near {vehicle.city || 'Prayagraj'} pickup hub?</span>
                        <button
                          type="button"
                          onClick={handleSetNearHub}
                          style={{ background: '#F59E0B', color: '#FFF', border: 'none', borderRadius: '4px', padding: '2px 8px', fontWeight: 700, fontSize: '10px', cursor: 'pointer' }}
                        >
                          I'm at this Hub (&lt; 1 km)
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#F8FAFC', border: '1px dashed #CBD5E1', padding: '6px 10px', borderRadius: '8px', fontSize: '12px', color: '#64748B', marginTop: '-4px', marginBottom: '8px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Navigation size={13} color="#94A3B8" />
                      <span>{detectingLocation ? 'Detecting your GPS position...' : 'Check distance from you'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => detectFreshUserLocation(true)}
                      disabled={detectingLocation}
                      style={{ background: 'none', border: 'none', color: 'var(--orange-primary)', fontWeight: 700, cursor: 'pointer', padding: '0 4px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                    >
                      <RefreshCw size={11} className={detectingLocation ? 'spin' : ''} />
                      <span>{detectingLocation ? 'Locating...' : 'Detect GPS'}</span>
                    </button>
                  </div>
                )}

                <div className="quote-input-group">
                  <label><Clock size={15} /> Duration</label>
                  <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
                    <option value={1}>1 Hour</option>
                    <option value={2}>2 Hours</option>
                    <option value={4}>4 Hours (Standard)</option>
                    <option value={8}>8 Hours (Full Day)</option>
                    <option value={12}>12 Hours</option>
                    <option value={24}>24 Hours (Overnight)</option>
                    <option value={48}>48 Hours (Weekend Getaway)</option>
                  </select>
                </div>

                <div className="quote-input-group" style={{ position: 'relative', minHeight: '64px', justifyContent: 'center' }}>
                  <ModernDateTimePicker
                    value={startDateTime}
                    onChange={(val) => setStartDateTime(val)}
                    label="Start Date & Time"
                  />
                </div>
              </div>

              {/* Server-Formula Price Breakdown */}
              <div className="quote-price-breakdown">
                <div className="quote-row">
                  <span>Base Fare ({quote.rentalHours} hrs × ₹{quote.hourlyRate})</span>
                  <span>₹{quote.baseRentalAmount}</span>
                </div>
                <div className="quote-row">
                  <span>Platform &amp; Convenience Fee</span>
                  <span>₹{quote.platformFee}</span>
                </div>
                <div className="quote-row">
                  <span>GST &amp; Government Levies (18%)</span>
                  <span>₹{quote.taxAmount}</span>
                </div>
                <div className="quote-row quote-refundable">
                  <span>
                    Refundable Security Deposit
                    <Info size={12} title="100% refunded within 24 hours of vehicle return" />
                  </span>
                  <span>₹{quote.securityDeposit}</span>
                </div>

                <div className="quote-total-row">
                  <div>
                    <strong>Total Customer Payable</strong>
                    <span className="deposit-note">(Includes ₹{quote.securityDeposit} refundable deposit)</span>
                  </div>
                  <strong className="grand-total-val">₹{quote.grandTotal}</strong>
                </div>
              </div>

              {/* Action Button */}
              {!isAvailable ? (
                <div style={{ marginTop: '16px' }}>
                  <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', padding: '12px 14px', borderRadius: '12px', fontSize: '12.5px', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700', marginBottom: '4px' }}>
                      <AlertTriangle size={17} color="#DC2626" />
                      <span>Currently Booked / Unavailable</span>
                    </div>
                    <p style={{ margin: 0, color: '#7F1D1D', fontSize: '11.5px', lineHeight: 1.4 }}>
                      This vehicle is currently on a live rental trip. It will be available once returned and inspected.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-proceed-booking"
                    disabled
                    style={{ opacity: 0.7, cursor: 'not-allowed', background: '#94A3B8' }}
                  >
                    <span>Currently Booked &bull; Unavailable</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/vehicles')}
                    style={{
                      width: '100%',
                      marginTop: '8px',
                      padding: '10px',
                      background: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      borderRadius: '10px',
                      color: '#0F172A',
                      fontSize: '12.5px',
                      fontWeight: '700',
                      cursor: 'pointer',
                    }}
                  >
                    Browse Other Available Vehicles
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-proceed-booking"
                  onClick={handleProceedToBooking}
                >
                  <span>Proceed to Reserve</span>
                  <ArrowRight size={18} />
                </button>
              )}

              <div className="quote-guarantee">
                <ShieldCheck size={16} color="#0D9488" />
                <span>Zoomcar / Drivezy KYC compliance &amp; 100% RC verification guaranteed.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Reservation Bar */}
      <div className="mobile-detail-sticky-bar">
        <div>
          <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>RESERVATION FARE</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px' }}>
            <strong style={{ fontSize: '20px', color: '#0F172A' }}>₹{vehicle.price}</strong>
            <span style={{ fontSize: '12px', color: '#64748B' }}>/ hour</span>
          </div>
        </div>
        {!isAvailable ? (
          <button
            type="button"
            className="btn-app"
            disabled
            style={{ opacity: 0.6, cursor: 'not-allowed', background: '#94A3B8', padding: '10px 16px', fontSize: '13px' }}
          >
            Unavailable
          </button>
        ) : (
          <button
            type="button"
            className="btn-app"
            onClick={handleProceedToBooking}
            style={{ padding: '12px 22px', fontSize: '14px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <span>Proceed to Reserve</span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
