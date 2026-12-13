import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Users, Fuel, Settings, ArrowRight, ChevronLeft, ChevronRight, Heart, MapPin } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import VehicleImage from './VehicleImage';
import { getVehicleImage, normalizeMediaUrl } from '../../services/vehicleService';

function VehicleCardGallery({ vehicle, hovered, detailUrl }) {
  const photos = [...new Set([
    getVehicleImage(vehicle),
    ...[vehicle.media, vehicle.allMedia, vehicle.images, vehicle.photos]
      .flatMap((items) => Array.isArray(items) ? items : [])
      .filter((item) => item && (typeof item === 'string' || (item.mediaType || item.type || 'IMAGE') === 'IMAGE'))
      .map((item) => typeof item === 'string' ? item : item.fileUrl || item.url || item.thumbnailUrl),
  ].filter(Boolean).map(normalizeMediaUrl).filter(Boolean))];
  const [index, setIndex] = useState(0);
  const touchStart = useRef(null);
  const swiped = useRef(false);
  const count = photos.length;
  const active = index % (count || 1);

  useEffect(() => {
    if (!hovered || count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setIndex((previous) => (previous + 1) % count), 2400);
    return () => window.clearInterval(timer);
  }, [hovered, count]);

  return (
    <div className="vehicle-card-gallery">
      <Link
        to={detailUrl}
        className="vehicle-card-image-box"
        onTouchStart={(event) => {
          swiped.current = false;
          const touch = event.touches[0];
          touchStart.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          touchStart.current = null;
          if (count < 2 || !start) return;
          const touch = event.changedTouches[0];
          const distance = touch.clientX - start.x;
          if (Math.abs(distance) < 30 || Math.abs(distance) <= Math.abs(touch.clientY - start.y)) return;
          swiped.current = true;
          setIndex((previous) => (previous + count + (distance < 0 ? 1 : -1)) % count);
        }}
        onClick={(event) => {
          if (swiped.current && event.detail > 0) event.preventDefault();
          swiped.current = false;
        }}
      >
        <VehicleImage
          key={photos[active]}
          vehicle={vehicle}
          src={photos[active]}
          alt={vehicle.name}
          className="vehicle-card-img"
          loading="lazy"
        />
      </Link>
      {count > 1 && (
        <>
          <div className="vehicle-card-photo-arrows">
            <button type="button" aria-label="Previous photo" onClick={() => setIndex((active + count - 1) % count)}>
              <ChevronLeft size={18} />
            </button>
            <button type="button" aria-label="Next photo" onClick={() => setIndex((active + 1) % count)}>
              <ChevronRight size={18} />
            </button>
          </div>
        <div className="vehicle-card-photo-dots" role="group" aria-label="Vehicle photos">
          {photos.map((photo, photoIndex) => (
            <button
              key={photo}
              type="button"
              aria-label={`Show photo ${photoIndex + 1} of ${count}`}
              aria-pressed={photoIndex === active}
              onClick={() => setIndex(photoIndex)}
            />
          ))}
        </div>
        </>
      )}
    </div>
  );
}

export default function VehicleCard({ vehicle, onBookNow, tripQuery = '' }) {
  const detailUrl = `/vehicles/${vehicle.id}${tripQuery}`;
  const { isInWishlist, toggleWishlist } = useWishlist();
  const isFavorite = isInWishlist(vehicle.id);
  const [hovered, setHovered] = useState(false);

  return (
    <article
      className="vehicle-card-v2"
      onPointerEnter={(event) => setHovered(event.pointerType === 'mouse')}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="vehicle-card-badge-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="vehicle-fuel-badge">{vehicle.fuel}</span>
          {vehicle.city && (
            <span style={{ fontSize: '0.72rem', background: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
              <MapPin size={11} /> {vehicle.city}
            </span>
          )}
          {vehicle.distanceKm && (
            <span style={{ fontSize: '0.72rem', background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
              {vehicle.distanceKm} km
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {vehicle.rating ? (
            <div className="vehicle-rating-pill">
              <Star size={13} fill="#FFB800" color="#FFB800" />
              <span>{vehicle.rating.toFixed(1)}</span>
              {vehicle.reviews > 0 && (
                <span className="reviews-count">({vehicle.reviews})</span>
              )}
            </div>
          ) : (
            <div className="vehicle-rating-pill" style={{ background: '#F8FAFC', color: '#94A3B8' }}>
              <Star size={13} fill="none" color="#CBD5E1" />
              <span style={{ fontSize: '0.72rem' }}>No reviews yet</span>
            </div>
          )}
          <button
            type="button"
            className="wishlist-toggle-btn"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(vehicle);
            }}
            title={isFavorite ? 'Remove from Saved' : 'Save to Wishlist'}
            aria-label="Wishlist"
            style={{
              background: isFavorite ? '#fee2e2' : '#ffffff',
              border: isFavorite ? '1px solid #fca5a5' : '1px solid #e2e8f0',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
              transition: 'all 0.2s ease',
            }}
          >
            <Heart size={16} fill={isFavorite ? '#ef4444' : 'none'} color={isFavorite ? '#ef4444' : '#64748b'} />
          </button>
        </div>
      </div>

      <VehicleCardGallery key={vehicle.id} vehicle={vehicle} hovered={hovered} detailUrl={detailUrl} />

      <div className="vehicle-card-content">
        <div className="vehicle-card-type-row">
          <span className="vehicle-type-label">{vehicle.type || vehicle.category}</span>
          <div className="vehicle-price-tag">
            <span className="price-symbol">₹</span>
            <span className="price-amount">{vehicle.price}</span>
            <span className="price-unit">/{vehicle.priceUnit || 'hour'}</span>
          </div>
        </div>

        <h3 className="vehicle-card-title">
          <Link to={detailUrl} className="hover-orange">
            {vehicle.name}
          </Link>
        </h3>

        <div className="vehicle-specs-row">
          <div className="vehicle-spec-chip" title="Seating Capacity">
            <Users size={14} />
            <span>{vehicle.seats ?? '—'} Seats</span>
          </div>
          <div className="vehicle-spec-chip" title="Transmission">
            <Settings size={14} />
            <span>{vehicle.transmission}</span>
          </div>
          <div className="vehicle-spec-chip" title="Fuel Type">
            <Fuel size={14} />
            <span>{vehicle.fuel}</span>
          </div>
        </div>

        <div className="vehicle-card-actions-row">
          <Link to={detailUrl} className="vehicle-view-details-btn">
            View Details
          </Link>
          <Link
            to={`/booking/${vehicle.id}${tripQuery}`}
            className="vehicle-book-btn"
            onClick={(e) => {
              if (onBookNow) {
                e.preventDefault();
                onBookNow(vehicle);
              }
            }}
          >
            <span>Book Now</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
