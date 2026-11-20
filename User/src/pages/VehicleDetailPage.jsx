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
  ChevronDown,
  ChevronUp,
  MessageSquare,
  AlertTriangle,
  UserCheck,
  Navigation,
  ExternalLink,
  Loader2,
  RefreshCw,
  Tag,
  Sparkles,
  HelpCircle,
  FileText,
  Send,
  X,
  CheckCircle2,
  Phone,
  CalendarCheck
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

  // Active section for in-page anchor navigation
  const [activeTab, setActiveTab] = useState('location');

  // Booking drawer edit toggle
  const [showEditDrawer, setShowEditDrawer] = useState(false);
  const [showPriceBreakdown, setShowPriceBreakdown] = useState(false);
  const [deliveryOptIn, setDeliveryOptIn] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [couponApplied, setCouponApplied] = useState(false);
  const [showAgreementModal, setShowAgreementModal] = useState(false);

  // AI Chatbot / Ride Q&A interactive state
  const [qaInput, setQaInput] = useState('');
  const [selectedQa, setSelectedQa] = useState(null);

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

  // Scroll to section helper
  const scrollToSection = (id) => {
    setActiveTab(id);
    const el = document.getElementById(id);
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
      <div className="detail-error-container" style={{ textAlign: 'center', padding: '120px 20px', minHeight: '60vh' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A', marginBottom: '8px' }}>Vehicle Not Found</h2>
        <p style={{ color: '#64748B', maxWidth: '420px', margin: '0 auto 20px' }}>The vehicle you are looking for does not exist or has been temporarily unlisted.</p>
        <Link to="/vehicles" className="btn-app" style={{ display: 'inline-flex', padding: '12px 24px' }}>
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

  const deliveryCharge = deliveryOptIn ? 499 : 0;
  const couponDiscount = couponApplied ? Math.min(Math.round(quote.baseRentalAmount * 0.2), 500) : 0;
  const adjustedGrandTotal = Math.max(0, quote.grandTotal + deliveryCharge - couponDiscount);

  const isAvailable = (!vehicle.status || vehicle.status === 'AVAILABLE') && vehicle.isAvailable !== false;

  const handleProceedToBooking = () => {
    if (!isAvailable) return;
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    navigate(`/booking/${vehicle.id}?hours=${hours}&city=${encodeURIComponent(vehicle.city || city)}&hub=${encodeURIComponent(pickupOption)}&start=${encodeURIComponent(startDateTime)}&delivery=${deliveryOptIn ? 'true' : 'false'}`);
  };

  // Image list for 4-tile Zoomcar strip
  const rawImages = vehicle.allMedia?.length > 0
    ? vehicle.allMedia.map((m) => m.fileUrl || m.url || m.thumbnailUrl).filter(Boolean)
    : [vehicle.image].filter(Boolean);

  // Guarantee at least 4 tiles for the horizontal photo strip
  const galleryPhotos = rawImages.length >= 4 
    ? rawImages.slice(0, 4) 
    : [
        ...rawImages,
        ...Array(Math.max(0, 4 - rawImages.length)).fill(rawImages[0] || vehicle.image)
      ];

  // Pick-up and Drop-off formatted dates for the 2-cell box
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

  // Interactive AI / Ride Q&A FAQs
  const faqItems = [
    {
      q: 'Is there a kilometre limit?',
      a: vehicle.includedKm 
        ? `This ride includes ${vehicle.includedKm} free km per 24 hours. Additional distance is charged at just ₹${vehicle.extraKmRate || 12}/km with zero hidden fees.`
        : 'Enjoy Unlimited Kilometres with this rental! Drive as much as you want without worrying about distance charges.'
    },
    {
      q: 'What documents do I need at pickup?',
      a: 'You only need an original valid Indian Driving License (or International Driving Permit for foreign nationals) and a government ID (Aadhaar or Passport). Fast verification takes under 2 minutes!'
    },
    {
      q: 'Where and when do I pick up the car?',
      a: `Pickup is available at ${vehicle.area || vehicle.pickupHub || 'our verified hub'}, ${vehicle.city || 'Bangalore'}. You can also opt for Doorstep Delivery at checkout for direct delivery to your address!`
    },
    {
      q: "What's the fuel policy?",
      a: 'We follow a simple like-to-like fuel policy: return the vehicle with the same fuel level as recorded at pickup. If returned with less, standard fuel charges apply.'
    },
    {
      q: 'Can I extend my booking during the trip?',
      a: 'Yes! You can easily extend your active booking directly from your CountryDrive user dashboard or mobile app, subject to vehicle availability.'
    },
    {
      q: 'How does the security deposit refund work?',
      a: `The refundable deposit of ₹${quote.securityDeposit} is credited back to your original bank account/UPI within 2-3 business days following vehicle return and safety inspection.`
    }
  ];

  const handleChipClick = (item) => {
    setSelectedQa(item);
  };

  const handleCustomQuestion = (e) => {
    e.preventDefault();
    if (!qaInput.trim()) return;
    
    // Find matching faq or generate friendly verified response
    const query = qaInput.toLowerCase();
    const match = faqItems.find(f => f.q.toLowerCase().includes(query) || query.includes(f.q.toLowerCase().slice(0, 10)));
    if (match) {
      setSelectedQa(match);
    } else {
      setSelectedQa({
        q: qaInput,
        a: `Regarding "${qaInput}": This ${vehicle.name} is verified for self-drive across ${vehicle.city || 'all interstate routes'}. Fastag is installed, comprehensive insurance is active, and 24/7 emergency roadside support is provided.`
      });
    }
    setQaInput('');
  };

  return (
    <div className="zoom-styled-detail-page">
      {/* Top Breadcrumb Navigation */}
      <div className="zoom-top-nav-bar">
        <div className="section-inner" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#64748B' }}>
            <Link to="/vehicles" style={{ color: '#0F172A', fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <ChevronLeft size={16} /> Vehicles
            </Link>
            <span>/</span>
            <span style={{ color: '#64748B' }}>{vehicle.city || 'Cars'}</span>
            <span>/</span>
            <strong style={{ color: '#0F172A' }}>{vehicle.name}</strong>
          </div>
          {distanceKm && (
            <div className="zoom-pill-badge zoom-pill-mint">
              <Navigation size={13} color="#059669" />
              <span>{distanceKm === '< 1' ? 'Near you (< 1 km)' : `${distanceKm} km away`}</span>
            </div>
          )}
        </div>
      </div>

      <div className="section-inner" style={{ padding: '0 20px 80px' }}>
        {/* ========================================================
            1. ZOOMCAR 4-TILE PHOTO GALLERY STRIP
            ======================================================== */}
        <div className="zoom-gallery-strip">
          <div className="zoom-gallery-grid">
            {galleryPhotos.map((imgUrl, idx) => (
              <div 
                key={idx} 
                className={`zoom-gallery-tile ${activeImage === imgUrl ? 'is-active' : ''}`}
                onClick={() => setActiveImage(imgUrl)}
              >
                <VehicleImage
                  vehicle={vehicle}
                  src={imgUrl}
                  alt={`${vehicle.name} view ${idx + 1}`}
                  className="zoom-gallery-img"
                />
                {idx === 0 && <span className="zoom-gallery-tag">Exterior</span>}
                {idx === 1 && <span className="zoom-gallery-tag">Side Angle</span>}
                {idx === 2 && <span className="zoom-gallery-tag">Cabin</span>}
                {idx === 3 && <span className="zoom-gallery-tag">Interior</span>}
              </div>
            ))}
          </div>
        </div>

        {/* ========================================================
            2. KEY SPECS BAR (4 horizontal squircle pill items)
            ======================================================== */}
        <div className="zoom-specs-bar">
          {/* Transmission */}
          <div className="zoom-spec-item">
            <div className="zoom-spec-icon-wrap">
              <Settings size={20} color="#059669" />
            </div>
            <div className="zoom-spec-text">
              <strong className="zoom-spec-title">{vehicle.transmission || 'Manual'}</strong>
              <span className="zoom-spec-subtitle">Transmission</span>
            </div>
          </div>

          {/* Capacity */}
          <div className="zoom-spec-item">
            <div className="zoom-spec-icon-wrap">
              <Users size={20} color="#059669" />
            </div>
            <div className="zoom-spec-text">
              <strong className="zoom-spec-title">{vehicle.seats ?? 5} Seats</strong>
              <span className="zoom-spec-subtitle">Capacity</span>
            </div>
          </div>

          {/* Fuel Type */}
          <div className="zoom-spec-item">
            <div className="zoom-spec-icon-wrap">
              <Fuel size={20} color="#059669" />
            </div>
            <div className="zoom-spec-text">
              <strong className="zoom-spec-title">{vehicle.fuel || 'Petrol'}</strong>
              <span className="zoom-spec-subtitle">Fuel type</span>
            </div>
          </div>

          {/* Body Type */}
          <div className="zoom-spec-item">
            <div className="zoom-spec-icon-wrap">
              <Car size={20} color="#059669" />
            </div>
            <div className="zoom-spec-text">
              <strong className="zoom-spec-title">{vehicle.type || 'Hatchback'}</strong>
              <span className="zoom-spec-subtitle">Body type</span>
            </div>
          </div>
        </div>

        {/* ========================================================
            3. IN-PAGE STICKY ANCHOR NAVIGATION ROW
            ======================================================== */}
        <div className="zoom-anchor-nav">
          <button
            type="button"
            className={`anchor-nav-btn ${activeTab === 'location' ? 'active' : ''}`}
            onClick={() => scrollToSection('location')}
          >
            Location
          </button>
          <button
            type="button"
            className={`anchor-nav-btn ${activeTab === 'qa-chatbot' ? 'active' : ''}`}
            onClick={() => scrollToSection('qa-chatbot')}
          >
            AI Chatbot
          </button>
          <button
            type="button"
            className={`anchor-nav-btn ${activeTab === 'host' ? 'active' : ''}`}
            onClick={() => scrollToSection('host')}
          >
            About Host
          </button>
          <button
            type="button"
            className={`anchor-nav-btn ${activeTab === 'reviews' ? 'active' : ''}`}
            onClick={() => scrollToSection('reviews')}
          >
            Reviews
          </button>
          <button
            type="button"
            className={`anchor-nav-btn ${activeTab === 'features' ? 'active' : ''}`}
            onClick={() => scrollToSection('features')}
          >
            Features
          </button>
          <button
            type="button"
            className={`anchor-nav-btn ${activeTab === 'cancellation' ? 'active' : ''}`}
            onClick={() => scrollToSection('cancellation')}
          >
            Cancellation
          </button>
          <button
            type="button"
            className={`anchor-nav-btn ${activeTab === 'inclusions' ? 'active' : ''}`}
            onClick={() => scrollToSection('inclusions')}
          >
            Inclusions/Exclusions
          </button>
          <button
            type="button"
            className={`anchor-nav-btn ${activeTab === 'faqs' ? 'active' : ''}`}
            onClick={() => scrollToSection('faqs')}
          >
            FAQs
          </button>
        </div>

        {/* ========================================================
            MAIN TWO-COLUMN LAYOUT (Left Content, Right Sticky Booking)
            ======================================================== */}
        <div className="zoom-main-grid">
          {/* ======================================================
              LEFT COLUMN: CAR DETAILS, LOCATION, Q&A, HOST, REVIEWS
              ====================================================== */}
          <div className="zoom-left-col">
            {/* CAR LOCATION SECTION */}
            <div id="location" className="zoom-section-card">
              <h2 className="zoom-card-title">Car Location</h2>
              <div className="zoom-location-box">
                <p className="zoom-location-address">
                  {vehicle.address || vehicle.area || vehicle.pickupHub || 'Main Transit Hub'},{' '}
                  {vehicle.landmark ? `Near ${vehicle.landmark}, ` : ''}
                  {vehicle.city || 'Bangalore'}, {vehicle.state || 'India'} {vehicle.postalCode || ''}
                </p>

                <div className="zoom-location-meta-row">
                  {distanceKm ? (
                    <div className="zoom-pill-badge zoom-pill-mint">
                      <Navigation size={13} color="#059669" />
                      <span>{distanceKm === '< 1' ? 'Less than 1 km away' : `${distanceKm} Kms Away`}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDetectDistance}
                      disabled={detectingLocation}
                      className="zoom-pill-badge zoom-pill-mint"
                      style={{ cursor: 'pointer', border: 'none' }}
                    >
                      {detectingLocation ? <Loader2 size={13} className="spin" /> : <Navigation size={13} />}
                      <span>{detectingLocation ? 'Locating...' : 'Detect Distance (GPS)'}</span>
                    </button>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    {vehicle.latitude != null && vehicle.longitude != null && (
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${vehicle.latitude},${vehicle.longitude}&travelmode=driving`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="zoom-link-action"
                      >
                        <ExternalLink size={14} /> Get Directions
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => detectFreshUserLocation(true)}
                      disabled={detectingLocation}
                      className="zoom-link-action"
                      style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      <RefreshCw size={13} className={detectingLocation ? 'spin' : ''} />
                      <span>{detectingLocation ? 'Updating...' : 'Refresh GPS'}</span>
                    </button>
                  </div>
                </div>

                {Number(distanceKm) > 15 && (
                  <div className="zoom-hub-alert">
                    <span>Are you already at or near this hub in {vehicle.city || 'city'}?</span>
                    <button
                      type="button"
                      onClick={handleSetNearHub}
                      className="zoom-btn-small-amber"
                    >
                      I'm at this Hub (&lt; 1 km)
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* AI CHATBOT / ASK ME ANYTHING SECTION */}
            <div id="qa-chatbot" className="zoom-section-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Sparkles size={20} color="#059669" />
                <h2 className="zoom-card-title" style={{ margin: 0 }}>Ask me anything about your ride</h2>
              </div>
              <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 16px 0' }}>
                Get instant verified answers about fuel, security deposit, driving rules, and handover.
              </p>

              {/* Input Form */}
              <form onSubmit={handleCustomQuestion} className="zoom-qa-input-box">
                <input
                  type="text"
                  placeholder="Type your question..."
                  value={qaInput}
                  onChange={(e) => setQaInput(e.target.value)}
                  className="zoom-qa-input"
                />
                <button type="submit" className="zoom-qa-submit-btn" title="Ask question">
                  <Send size={15} color="#FFFFFF" />
                </button>
              </form>

              {/* Pre-canned Prompt Chips */}
              <div className="zoom-faq-chips-grid">
                {faqItems.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`zoom-faq-chip ${selectedQa?.q === item.q ? 'active' : ''}`}
                    onClick={() => handleChipClick(item)}
                  >
                    <span>{item.q}</span>
                    <span className="chip-arrow">↗</span>
                  </button>
                ))}
              </div>

              {/* Instant Verified Answer Display */}
              {selectedQa && (
                <div className="zoom-faq-answer-box">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <CheckCircle2 size={16} color="#059669" />
                      <strong style={{ fontSize: '13px', color: '#0F172A' }}>{selectedQa.q}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedQa(null)}
                      style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '2px' }}
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <p style={{ margin: 0, fontSize: '13px', color: '#334155', lineHeight: 1.5 }}>
                    {selectedQa.a}
                  </p>
                </div>
              )}
            </div>

            {/* MEET YOUR HOST SECTION */}
            <div id="host" className="zoom-section-card">
              <h2 className="zoom-card-title">Meet your Host</h2>
              <div className="zoom-host-row">
                <div className="zoom-host-avatar">
                  {vehicle.owner?.name ? vehicle.owner.name.charAt(0).toUpperCase() : 'H'}
                </div>
                <div className="zoom-host-info">
                  <div className="zoom-host-name">
                    By {vehicle.owner?.name || `${vehicle.city || 'Verified'} Fleet Partner`}
                  </div>
                  <div className="zoom-host-stats">
                    <span>18 Trips</span>
                    <span className="dot">•</span>
                    <span>★ {reviewsData.averageRating ? Number(reviewsData.averageRating).toFixed(1) : '4.8'} Rating</span>
                    <span className="dot">•</span>
                    <span>{reviewsData.total || 12} Reviews</span>
                  </div>
                </div>
                <div className="zoom-pill-badge zoom-pill-mint" style={{ marginLeft: 'auto' }}>
                  <ShieldCheck size={14} color="#059669" />
                  <span>Verified Host</span>
                </div>
              </div>
            </div>

            {/* REVIEWS SECTION */}
            <div id="reviews" className="zoom-section-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <h2 className="zoom-card-title" style={{ margin: 0 }}>Reviews</h2>
                <div className="zoom-rating-badge">
                  <Star size={14} fill="#059669" color="#059669" />
                  <strong>{reviewsData.averageRating ? Number(reviewsData.averageRating).toFixed(1) : '4.8'}</strong>
                  <span style={{ color: '#64748B', fontSize: '12px' }}>({reviewsData.total || (reviewsData.reviews?.length || 12)})</span>
                </div>
              </div>

              {reviewsData.reviews && reviewsData.reviews.length > 0 ? (
                <div className="zoom-reviews-list">
                  {reviewsData.reviews.slice(0, 3).map((rev, idx) => (
                    <div key={rev.id || idx} className="zoom-review-card">
                      <div className="zoom-review-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                          {[...Array(5)].map((_, s) => (
                            <Star
                              key={s}
                              size={12}
                              fill={s < (rev.rating || 5) ? '#059669' : '#E2E8F0'}
                              color={s < (rev.rating || 5) ? '#059669' : '#CBD5E1'}
                            />
                          ))}
                        </div>
                        <span className="zoom-review-date">
                          {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : 'Verified Trip'}
                        </span>
                      </div>
                      <p className="zoom-review-text">
                        {rev.comment || 'Super smooth pickup and return. Vehicle was crystal clean and drove like a dream.'}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="zoom-review-card">
                  <div className="zoom-review-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                      {[...Array(5)].map((_, s) => (
                        <Star key={s} size={12} fill="#059669" color="#059669" />
                      ))}
                    </div>
                    <span className="zoom-review-date">Verified Trip</span>
                  </div>
                  <p className="zoom-review-text">
                    "Very responsive host, timely handover and transparent deposit return. 10/10 experience!"
                  </p>
                </div>
              )}
            </div>

            {/* FEATURES SECTION */}
            <div id="features" className="zoom-section-card">
              <h2 className="zoom-card-title">Features &amp; Included Perks</h2>
              <div className="zoom-features-grid">
                {(vehicle.features && vehicle.features.length > 0 ? vehicle.features : ['Air Conditioner', 'Power Steering', 'Bluetooth Audio', 'Airbags', 'Fastag Enabled']).map((f, i) => (
                  <div key={i} className="zoom-feature-item">
                    <Check size={16} color="#059669" />
                    <span>{f}</span>
                  </div>
                ))}
                <div className="zoom-feature-item">
                  <Check size={16} color="#059669" />
                  <span>Sanitized &amp; Clean Car Guarantee</span>
                </div>
                <div className="zoom-feature-item">
                  <Check size={16} color="#059669" />
                  <span>Digital Handover &amp; Bluetooth Key</span>
                </div>
                <div className="zoom-feature-item">
                  <Check size={16} color="#059669" />
                  <span>24/7 Roadside Assistance Coverage</span>
                </div>
              </div>
            </div>

            {/* CANCELLATION POLICY */}
            <div id="cancellation" className="zoom-section-card">
              <h2 className="zoom-card-title">Cancellation Policy</h2>
              <div className="zoom-policy-list">
                <div className="zoom-policy-row">
                  <div className="zoom-policy-badge-free">100% Free</div>
                  <div className="zoom-policy-text">
                    <strong>Cancel up to 2 hours before trip start</strong>
                    <span>Full refund credited instantly with zero cancellation charges.</span>
                  </div>
                </div>
                <div className="zoom-policy-row">
                  <div className="zoom-policy-badge-partial">Within 2 Hours</div>
                  <div className="zoom-policy-text">
                    <strong>Cancellation within 2 hours of booking start</strong>
                    <span>Nominal 1-hour rental fee retained; remainder refunded immediately.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* INCLUSIONS / EXCLUSIONS */}
            <div id="inclusions" className="zoom-section-card">
              <h2 className="zoom-card-title">Inclusions &amp; Exclusions</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div>
                  <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#059669', marginBottom: '8px' }}>
                    INCLUDED IN FARE
                  </h4>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#475569', lineHeight: 1.6 }}>
                    <li>{vehicle.includedKm ? `${vehicle.includedKm} free kms` : 'Unlimited Kilometres'}</li>
                    <li>Comprehensive Third-Party Insurance</li>
                    <li>24/7 Emergency Breakdown Assistance</li>
                    <li>All applicable state and GST taxes</li>
                  </ul>
                </div>
                <div>
                  <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#DC2626', marginBottom: '8px' }}>
                    EXCLUDED (CUSTOMER PAYS)
                  </h4>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#475569', lineHeight: 1.6 }}>
                    <li>Fuel (return at same fuel level)</li>
                    <li>Tolls &amp; FASTag highway tolls</li>
                    <li>Interstate border permit fees</li>
                    <li>Parking charges &amp; traffic challans</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* FAQS SECTION */}
            <div id="faqs" className="zoom-section-card">
              <h2 className="zoom-card-title">Frequently Asked Questions</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {faqItems.map((item, idx) => (
                  <div key={idx} className="zoom-faq-accordion-item">
                    <strong style={{ fontSize: '13.5px', color: '#0F172A', display: 'block', marginBottom: '4px' }}>
                      {item.q}
                    </strong>
                    <p style={{ margin: 0, fontSize: '12.5px', color: '#64748B', lineHeight: 1.5 }}>
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ======================================================
              RIGHT COLUMN: ZOOMCAR STICKY BOOKING CARD
              ====================================================== */}
          <div className="zoom-right-col">
            <div className="zoom-sticky-card">
              {/* Top Title & Rating Header */}
              <div className="zoom-card-head">
                <div>
                  <h3 className="zoom-car-heading">{vehicle.name}</h3>
                  <div className="zoom-car-subtext">
                    {vehicle.transmission || 'Manual'} • {vehicle.fuel || 'Petrol'} • {vehicle.seats ?? 5} Seats
                  </div>
                </div>
                <div className="zoom-rating-pill-green">
                  <Star size={12} fill="#059669" color="#059669" />
                  <span>{reviewsData.averageRating ? Number(reviewsData.averageRating).toFixed(1) : '4.8'}</span>
                  <span className="dot">•</span>
                  <span>{reviewsData.total || 18} trips</span>
                </div>
              </div>

              {/* 2-Cell Pick-up & Drop-off Container */}
              <div className="zoom-datetime-box">
                {/* Pick-up Cell */}
                <div className="zoom-datetime-cell" onClick={() => setShowEditDrawer(!showEditDrawer)}>
                  <div className="zoom-cell-top">
                    <span className="zoom-cell-label">PICK-UP</span>
                    <button type="button" className="zoom-cell-edit-btn" onClick={(e) => { e.stopPropagation(); setShowEditDrawer(!showEditDrawer); }}>
                      Edit
                    </button>
                  </div>
                  <div className="zoom-cell-date">{formatPickupDate(startDateObj)}</div>
                  <div className="zoom-cell-time">{formatPickupTime(startDateObj)} • {vehicle.city || 'Location'}</div>
                </div>

                {/* Drop-off Cell */}
                <div className="zoom-datetime-cell" onClick={() => setShowEditDrawer(!showEditDrawer)}>
                  <div className="zoom-cell-top">
                    <span className="zoom-cell-label">DROP-OFF</span>
                    <button type="button" className="zoom-cell-edit-btn" onClick={(e) => { e.stopPropagation(); setShowEditDrawer(!showEditDrawer); }}>
                      Edit
                    </button>
                  </div>
                  <div className="zoom-cell-date">{formatPickupDate(endDateObj)}</div>
                  <div className="zoom-cell-time">{formatPickupTime(endDateObj)} • {vehicle.city || 'Location'}</div>
                </div>
              </div>

              {/* Inline Edit Drawer for changing Hub, Duration, and Start Date */}
              {showEditDrawer && (
                <div className="zoom-edit-drawer">
                  <div className="zoom-drawer-header">
                    <span>Modify Schedule &amp; Pickup Hub</span>
                    <button type="button" onClick={() => setShowEditDrawer(false)} className="zoom-close-drawer-btn">
                      <X size={15} />
                    </button>
                  </div>

                  <div className="zoom-input-field">
                    <label>Pickup Location / Hub</label>
                    <select value={pickupOption} onChange={(e) => setPickupOption(e.target.value)}>
                      {pickupOptions.map((opt) => (
                        <option key={opt.id} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="zoom-input-field">
                    <label>Rental Duration</label>
                    <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
                      <option value={1}>1 Hour</option>
                      <option value={2}>2 Hours</option>
                      <option value={4}>4 Hours (Standard)</option>
                      <option value={8}>8 Hours (Full Day)</option>
                      <option value={12}>12 Hours</option>
                      <option value={24}>24 Hours (Full 1 Day)</option>
                      <option value={48}>48 Hours (Weekend Trip)</option>
                    </select>
                  </div>

                  <div className="zoom-input-field" style={{ position: 'relative', minHeight: '60px' }}>
                    <ModernDateTimePicker
                      value={startDateTime}
                      onChange={(val) => setStartDateTime(val)}
                      label="Trip Start Date & Time"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowEditDrawer(false)}
                    className="zoom-apply-schedule-btn"
                  >
                    Done Updating
                  </button>
                </div>
              )}

              {/* Pay anytime text & Full refund alert pill */}
              <div className="zoom-pay-subtext">Pay anytime before your trip start</div>
              <div className="zoom-refund-alert-pill">
                <span>You'll get a full refund within 2-3 days after booking completion, unless there's a damage or late return.</span>
              </div>

              {/* Car Delivery & Pickup toggle switch */}
              <div className="zoom-delivery-row">
                <div className="zoom-delivery-info">
                  <strong className="zoom-delivery-title">Car Delivery &amp; Pickup</strong>
                  <span className="zoom-delivery-sub">Starting from ₹499 to your doorstep</span>
                </div>
                <label className="zoom-switch">
                  <input
                    type="checkbox"
                    checked={deliveryOptIn}
                    onChange={(e) => setDeliveryOptIn(e.target.checked)}
                  />
                  <span className="zoom-slider"></span>
                </label>
              </div>

              {/* Instant Offer Row */}
              <div className="zoom-offer-row">
                <div className="zoom-offer-icon-box">
                  <Tag size={16} color="#DC2626" />
                </div>
                <div className="zoom-offer-text">
                  <strong>{couponApplied ? '20% CountryDrive Discount Applied' : 'Get 20% Instant Discount'}</strong>
                  <span>{couponApplied ? 'Saving ₹' + couponDiscount + ' on this trip' : 'Use code COUNTRY20 at checkout'}</span>
                </div>
                <button
                  type="button"
                  className={`zoom-offer-btn ${couponApplied ? 'applied' : ''}`}
                  onClick={() => setCouponApplied(!couponApplied)}
                >
                  {couponApplied ? 'Remove' : 'Apply'}
                </button>
              </div>

              {/* Lease Agreement Checkbox */}
              <div className="zoom-agreement-row">
                <input
                  type="checkbox"
                  id="leaseTermsCheckbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="zoom-checkbox"
                />
                <label htmlFor="leaseTermsCheckbox" className="zoom-agreement-label">
                  I hereby agree to the terms and conditions of the Lease Agreement with Host *
                </label>
              </div>
              <button
                type="button"
                onClick={() => setShowAgreementModal(true)}
                className="zoom-view-details-link"
                style={{ textAlign: 'left', marginLeft: '26px', marginTop: '-4px', marginBottom: '14px' }}
              >
                View Agreement Details
              </button>

              {/* Price Row with View Details Toggle */}
              <div className="zoom-price-summary-row">
                <div>
                  <div className="zoom-price-label">Total Price</div>
                  <div className="zoom-price-sublabel">
                    {vehicle.includedKm ? `Incl ${vehicle.includedKm} Kms` : 'Incl Unlimited Kms'}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="zoom-price-amount">₹{adjustedGrandTotal}</div>
                  <button
                    type="button"
                    onClick={() => setShowPriceBreakdown(!showPriceBreakdown)}
                    className="zoom-view-details-link"
                  >
                    {showPriceBreakdown ? 'Hide Details' : 'View Details'}
                  </button>
                </div>
              </div>

              {/* Price Breakdown Details Box */}
              {showPriceBreakdown && (
                <div className="zoom-price-breakdown-box">
                  <div className="zoom-breakdown-line">
                    <span>Base Fare ({quote.rentalHours} hrs × ₹{quote.hourlyRate})</span>
                    <span>₹{quote.baseRentalAmount}</span>
                  </div>
                  {deliveryOptIn && (
                    <div className="zoom-breakdown-line">
                      <span>Doorstep Delivery &amp; Pickup</span>
                      <span>₹499</span>
                    </div>
                  )}
                  {couponApplied && (
                    <div className="zoom-breakdown-line" style={{ color: '#059669', fontWeight: 600 }}>
                      <span>Instant Promo Discount</span>
                      <span>-₹{couponDiscount}</span>
                    </div>
                  )}
                  <div className="zoom-breakdown-line">
                    <span>Platform &amp; Facilitation Fee</span>
                    <span>₹{quote.platformFee}</span>
                  </div>
                  <div className="zoom-breakdown-line">
                    <span>GST (18%)</span>
                    <span>₹{quote.taxAmount}</span>
                  </div>
                  <div className="zoom-breakdown-line zoom-breakdown-deposit">
                    <span>
                      Refundable Security Deposit
                      <Info size={12} title="100% refunded in 2-3 business days" />
                    </span>
                    <span>₹{quote.securityDeposit}</span>
                  </div>
                </div>
              )}

              {/* Big High-Converting Booking Action Button */}
              {!isAvailable ? (
                <div style={{ marginTop: '14px' }}>
                  <button
                    type="button"
                    disabled
                    className="zoom-proceed-btn disabled"
                  >
                    Currently Booked • Unavailable
                  </button>
                  <p style={{ fontSize: '11.5px', color: '#DC2626', textAlign: 'center', marginTop: '6px' }}>
                    This vehicle is currently on a live trip. Browse other available models in {vehicle.city}.
                  </p>
                </div>
              ) : !isAuthenticated ? (
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="zoom-proceed-btn"
                >
                  LOGIN TO CONTINUE →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleProceedToBooking}
                  disabled={!agreedToTerms}
                  className={`zoom-proceed-btn ${!agreedToTerms ? 'disabled' : ''}`}
                >
                  PROCEED TO BOOK →
                </button>
              )}

              {/* Security & KYC Assurance Badge */}
              <div className="zoom-trust-footer">
                <ShieldCheck size={14} color="#059669" />
                <span>100% RC Verified • Self-Drive KYC Compliance Guaranteed</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          MOBILE STICKY BOTTOM RESERVATION BAR
          ======================================================== */}
      <div className="zoom-mobile-sticky-bar">
        <div>
          <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>Total Fare</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
            <strong style={{ fontSize: '20px', color: '#0F172A', fontWeight: 800 }}>₹{adjustedGrandTotal}</strong>
            <span style={{ fontSize: '11px', color: '#64748B' }}>({hours} hrs)</span>
          </div>
        </div>
        {!isAvailable ? (
          <button
            type="button"
            disabled
            className="zoom-mobile-btn disabled"
          >
            Unavailable
          </button>
        ) : !isAuthenticated ? (
          <button
            type="button"
            onClick={openAuthModal}
            className="zoom-mobile-btn"
          >
            Login to Book
          </button>
        ) : (
          <button
            type="button"
            onClick={handleProceedToBooking}
            disabled={!agreedToTerms}
            className="zoom-mobile-btn"
          >
            Proceed to Book →
          </button>
        )}
      </div>

      {/* Host Agreement Modal */}
      {showAgreementModal && (
        <div className="zoom-modal-overlay" onClick={() => setShowAgreementModal(false)}>
          <div className="zoom-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="zoom-modal-header">
              <h3>Vehicle Host &amp; Renter Agreement</h3>
              <button type="button" onClick={() => setShowAgreementModal(false)} className="zoom-modal-close">
                <X size={18} />
              </button>
            </div>
            <div className="zoom-modal-body">
              <p><strong>1. Authorized Driver:</strong> Only the verified customer with verified Driving License details recorded in CountryDrive is authorized to operate this vehicle.</p>
              <p><strong>2. Fuel Policy:</strong> The vehicle will be provided with adequate fuel. Renter must return the vehicle at the exact same fuel level as dispatched.</p>
              <p><strong>3. Speed Limit &amp; Safety:</strong> In compliance with Indian Motor Vehicle rules, vehicles are governed by state speed regulations (typically 80-100 km/h). Severe overspeeding may incur fines.</p>
              <p><strong>4. Security Deposit:</strong> The ₹{quote.securityDeposit} security deposit is held securely and refunded directly to your payment source within 2-3 business days following trip completion and toll reconciliation.</p>
              <p><strong>5. Cleanliness:</strong> Vehicles are handed over thoroughly sanitized and vacuumed. Renters are requested to maintain reasonable interior cleanliness.</p>
            </div>
            <div className="zoom-modal-footer">
              <button
                type="button"
                onClick={() => setShowAgreementModal(false)}
                className="zoom-btn-primary"
                style={{ width: '100%' }}
              >
                I Understand &amp; Agree
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
