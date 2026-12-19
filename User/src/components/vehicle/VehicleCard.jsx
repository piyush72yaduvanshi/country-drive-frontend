import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, UserRound, Fuel, Zap, Settings, ArrowRight, ChevronLeft, ChevronRight, Heart, MapPin } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import VehicleImage from './VehicleImage';
import { getVehicleImage, normalizeMediaUrl } from '../../services/vehicleService';

function VehicleCardGallery({ vehicle, detailUrl }) {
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
  const FuelIcon = vehicle.fuel?.toUpperCase() === 'EV' ? Zap : Fuel;

  return (
    <article className="vehicle-card-v2 vehicle-card-listing">
      <div className="vehicle-card-badge-row">
        <div className="vehicle-card-meta">
          <span className="vehicle-fuel-badge"><FuelIcon size={14} />{vehicle.fuel}</span>
          {vehicle.city && (
            <span className="vehicle-city-badge">
              <MapPin size={11} /> {vehicle.city}
            </span>
          )}
          {vehicle.distanceKm && (
            <span className="vehicle-distance-badge">
              {vehicle.distanceKm} km
            </span>
          )}
        </div>
        <div className="vehicle-card-feedback">
          {vehicle.rating ? (
            <div className="vehicle-rating-pill">
              <Star size={13} fill="#FFB800" color="#FFB800" />
              <span>{vehicle.rating.toFixed(1)}</span>
              {vehicle.reviews > 0 && (
                <span className="reviews-count">({vehicle.reviews})</span>
              )}
            </div>
          ) : (
            <div className="vehicle-rating-pill vehicle-rating-empty">
              <Star size={13} />
              <span>No reviews</span>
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
            aria-label={isFavorite ? 'Remove from wishlist' : 'Save to wishlist'}
            aria-pressed={isFavorite}
          >
            <Heart size={16} fill={isFavorite ? '#ef4444' : 'none'} color={isFavorite ? '#ef4444' : '#64748b'} />
          </button>
        </div>
      </div>

      <VehicleCardGallery key={vehicle.id} vehicle={vehicle} detailUrl={detailUrl} />

      <div className="vehicle-card-content">
        <div className="vehicle-card-type-row">
          <div className="vehicle-card-identity">
            <span className="vehicle-type-label">{vehicle.type || vehicle.category}</span>
            <h3 className="vehicle-card-title">
              <Link to={detailUrl} className="hover-orange">{vehicle.name}</Link>
            </h3>
          </div>
          <div className="vehicle-price-tag">
            <span className="price-symbol">{'\u20B9'}</span>
            <span className="price-amount">{vehicle.price}</span>
            <span className="price-unit">/{vehicle.priceUnit || 'hour'}</span>
          </div>
        </div>

        <div className="vehicle-specs-row">
          <div className="vehicle-spec-chip" title="Seating Capacity">
            <UserRound size={17} />
            <span>{vehicle.seats ?? '—'} Seats</span>
          </div>
          <div className="vehicle-spec-chip" title="Transmission">
            <Settings size={17} />
            <span>{vehicle.transmission}</span>
          </div>
          <div className="vehicle-spec-chip" title="Fuel Type">
            <FuelIcon size={17} />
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
