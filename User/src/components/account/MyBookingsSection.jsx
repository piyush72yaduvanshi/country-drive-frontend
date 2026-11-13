import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { bookingService } from '../../services/bookingService';
import { getVehicleImage, vehicleService } from '../../services/vehicleService';
import { BookingRowSkeleton } from '../common/SkeletonCard';
import VehicleImage from '../vehicle/VehicleImage';
import { useToast } from '../../context/ToastContext';
import {
  Car,
  Calendar,
  Clock,
  MapPin,
  RefreshCw,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  XCircle,
  FileText
} from 'lucide-react';

function BookingVehicleImage({ vehicle, alt }) {
  const [liveVehicle, setLiveVehicle] = useState(vehicle);

  useEffect(() => {
    setLiveVehicle(vehicle);
    const hasMedia =
      vehicle?.image ||
      vehicle?.coverImageUrl ||
      vehicle?.media?.length ||
      vehicle?.allMedia?.length;

    const vId = vehicle?.id;
    if (!hasMedia && vId) {
      vehicleService
        .getVehicleById(vId)
        .then((res) => {
          if (res?.vehicle) {
            setLiveVehicle((prev) => ({ ...prev, ...res.vehicle }));
          }
        })
        .catch(() => {});
    }
  }, [vehicle?.id, vehicle?.image]);

  const activeV = liveVehicle || vehicle;
  const imgSrc = activeV?.image || getVehicleImage(activeV) || activeV?.coverImageUrl;

  return (
    <VehicleImage
      vehicle={activeV}
      src={imgSrc}
      alt={alt}
      className="booking-card-thumb"
      loading="lazy"
    />
  );
}

export default function MyBookingsSection() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const { showToast } = useToast();
  const navigate = useNavigate();

  const fetchBookings = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);

      const data = await bookingService.getBookings();
      const list = Array.isArray(data) ? data : (data?.bookings || []);
      setBookings(list);

      if (isManualRefresh) {
        showToast('Bookings updated', 'success');
      }
    } catch (err) {
      console.warn('Failed to fetch bookings:', err);
      showToast('Unable to load bookings. Please try again.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  // Filter definitions and counts from real booking data
  const filterCounts = useMemo(() => {
    let activeCount = 0;
    let completedCount = 0;
    let cancelledCount = 0;

    bookings.forEach((b) => {
      const st = (b.status || '').toUpperCase();
      if (['CONFIRMED', 'ACTIVE', 'ACTIVE_RENTAL', 'UPCOMING', 'PAYMENT_PENDING'].includes(st)) {
        activeCount++;
      } else if (['COMPLETED', 'RETURNED'].includes(st)) {
        completedCount++;
      } else if (['CANCELLED', 'REJECTED', 'EXPIRED'].includes(st)) {
        cancelledCount++;
      }
    });

    return {
      all: bookings.length,
      active: activeCount,
      completed: completedCount,
      cancelled: cancelledCount,
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const st = (b.status || '').toUpperCase();
      if (activeFilter === 'active') {
        return ['CONFIRMED', 'ACTIVE', 'ACTIVE_RENTAL', 'UPCOMING', 'PAYMENT_PENDING'].includes(st);
      }
      if (activeFilter === 'completed') {
        return ['COMPLETED', 'RETURNED'].includes(st);
      }
      if (activeFilter === 'cancelled') {
        return ['CANCELLED', 'REJECTED', 'EXPIRED'].includes(st);
      }
      return true;
    });
  }, [bookings, activeFilter]);

  const getStatusBadge = (status) => {
    const st = (status || 'PENDING').toUpperCase();
    if (['CONFIRMED', 'ACTIVE', 'ACTIVE_RENTAL'].includes(st)) {
      return {
        label: st === 'CONFIRMED' ? 'Confirmed' : 'Active Rental',
        className: 'status-active',
      };
    }
    if (st === 'PAYMENT_PENDING') {
      return {
        label: 'Payment Pending',
        className: 'status-pending',
      };
    }
    if (['COMPLETED', 'RETURNED'].includes(st)) {
      return {
        label: 'Completed',
        className: 'status-completed',
      };
    }
    return {
      label: st.charAt(0) + st.slice(1).toLowerCase(),
      className: 'status-cancelled',
    };
  };

  return (
    <div className="account-content-card">
      {/* Page Header */}
      <div className="account-section-header">
        <div>
          <h2 className="account-section-title">My Bookings</h2>
          <p className="account-section-subtitle">
            Manage your reservations and rental trips.
          </p>
        </div>

        <div className="account-header-actions">
          <button
            type="button"
            onClick={() => fetchBookings(true)}
            disabled={refreshing || loading}
            className="account-refresh-btn"
            title="Refresh bookings"
          >
            <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
            <span>Refresh</span>
          </button>

          <Link to="/vehicles" className="account-primary-btn">
            <span>Book a Ride</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="account-filter-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === 'all'}
          onClick={() => setActiveFilter('all')}
          className={`account-filter-tab ${activeFilter === 'all' ? 'active' : ''}`}
        >
          <span>All</span>
          <span className="filter-tab-count">{filterCounts.all}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === 'active'}
          onClick={() => setActiveFilter('active')}
          className={`account-filter-tab ${activeFilter === 'active' ? 'active' : ''}`}
        >
          <span>Active &amp; Upcoming</span>
          <span className="filter-tab-count">{filterCounts.active}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === 'completed'}
          onClick={() => setActiveFilter('completed')}
          className={`account-filter-tab ${activeFilter === 'completed' ? 'active' : ''}`}
        >
          <span>Completed</span>
          <span className="filter-tab-count">{filterCounts.completed}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === 'cancelled'}
          onClick={() => setActiveFilter('cancelled')}
          className={`account-filter-tab ${activeFilter === 'cancelled' ? 'active' : ''}`}
        >
          <span>Cancelled</span>
          <span className="filter-tab-count">{filterCounts.cancelled}</span>
        </button>
      </div>

      {/* Booking List Content */}
      {loading ? (
        <div className="account-bookings-stack">
          {Array.from({ length: 3 }).map((_, i) => (
            <BookingRowSkeleton key={i} />
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="account-empty-state">
          <div className="empty-icon-wrap">
            <Car size={36} color="#94A3B8" />
          </div>
          <h3 className="empty-title">
            No {activeFilter !== 'all' ? activeFilter : ''} bookings found
          </h3>
          <p className="empty-description">
            {activeFilter === 'all'
              ? 'You have not reserved any vehicles yet. Choose from our verified fleet of cars, SUVs, and bikes.'
              : `You have no ${activeFilter} reservations at this time.`}
          </p>
          <Link to="/vehicles" className="account-primary-btn" style={{ margin: '16px auto 0' }}>
            <span>Explore Vehicles</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="account-bookings-stack">
          {filteredBookings.map((b) => {
            const vehicle = b.vehicle || {};
            const vehicleName = vehicle.variant
              ? `${vehicle.make || ''} ${vehicle.model || ''} ${vehicle.variant}`.trim()
              : vehicle.make
              ? `${vehicle.make} ${vehicle.model || ''}`.trim()
              : vehicle.name || 'Reserved Fleet Vehicle';

            const badge = getStatusBadge(b.status);
            const bookingRef = b.bookingNumber || (b.id ? b.id.slice(0, 8).toUpperCase() : 'CD-TRIP');
            const hubMatch = typeof vehicle.description === 'string'
              ? vehicle.description.match(/\[Pickup Hub:\s*([^|\]]+)/i)
              : null;
            const pickupLocation = b.pickupLocation?.name
              ? b.pickupLocation.name
              : b.pickupLocation?.area && b.pickupLocation?.city
              ? `${b.pickupLocation.area}, ${b.pickupLocation.city}`
              : hubMatch && hubMatch[1]?.trim()
              ? (vehicle.city && !hubMatch[1].toLowerCase().includes(vehicle.city.toLowerCase()) ? `${hubMatch[1].trim()}, ${vehicle.city}` : hubMatch[1].trim())
              : vehicle.area
              ? `${vehicle.area}, ${vehicle.city || 'Hub'}`
              : vehicle.city
              ? `${vehicle.city}${vehicle.state ? `, ${vehicle.state}` : ' Central Hub'}`
              : 'Station Hub';

            const startDate = b.startAt
              ? new Date(b.startAt).toLocaleDateString('en-IN', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : 'Date set by booking';

            const startTime = b.startAt
              ? new Date(b.startAt).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';

            const endTime = b.endAt
              ? new Date(b.endAt).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';

            const isTripActive = ['ACTIVE', 'CONFIRMED', 'ACTIVE_RENTAL'].includes(
              (b.status || '').toUpperCase()
            );

            return (
              <article className="account-booking-card" key={b.id}>
                {/* Left/Main Column: Image & Details */}
                <div className="booking-card-main">
                  <div className="booking-card-thumb-wrap">
                    <BookingVehicleImage vehicle={vehicle} alt={vehicleName} />
                  </div>

                  <div className="booking-card-details">
                    <div className="booking-card-meta-row">
                      <span className="booking-ref-badge">#{bookingRef}</span>
                      <span className={`booking-status-badge ${badge.className}`}>
                        {badge.label}
                      </span>
                    </div>

                    <h3 className="booking-vehicle-title">{vehicleName}</h3>

                    <div className="booking-meta-chips">
                      <span className="booking-chip">
                        <Calendar size={13} />
                        <span>{startDate}</span>
                      </span>

                      {startTime && (
                        <span className="booking-chip">
                          <Clock size={13} />
                          <span>
                            {startTime} {endTime ? `→ ${endTime}` : ''}
                          </span>
                        </span>
                      )}

                      <span className="booking-chip">
                        <MapPin size={13} />
                        <span>{pickupLocation}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Pricing & Actions */}
                <div className="booking-card-side">
                  <div className="booking-price-summary">
                    <span className="booking-price-label">Total Paid</span>
                    <strong className="booking-price-val">
                      ₹{((Number(b.totalAmount) || 0) + (Number(b.securityDepositAmount) || 0)).toLocaleString('en-IN')}
                    </strong>
                    <div className="booking-deposit-label" style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '2px' }}>
                      {(Number(b.discountAmount) > 0 || Number(b.pricingSnapshot?.couponDiscount) > 0) && (
                        <span style={{ color: '#059669', fontWeight: 600 }}>
                          Offer: -₹{Number(b.discountAmount || b.pricingSnapshot?.couponDiscount || 0).toLocaleString('en-IN')}
                        </span>
                      )}
                      {b.securityDepositAmount ? (
                        <span>
                          Includes ₹{Number(b.securityDepositAmount).toLocaleString('en-IN')} deposit
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="booking-card-actions">
                    <Link
                      to={`/my-bookings/${b.id}`}
                      className="account-btn-secondary"
                    >
                      <span>View Details</span>
                    </Link>

                    {isTripActive && (
                      <Link
                        to={`/active-rental/${b.id}`}
                        className="account-btn-primary-small"
                      >
                        <span>Trip Checklist</span>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
