import React, { useRef } from 'react';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import VehicleCard from '../vehicle/VehicleCard';
import { useAutoCarousel } from '../../hooks/useAutoCarousel';

const CAROUSEL_SCROLL_DISTANCE = 320;

export default function AvailableFleetSection({
  vehicles,
  featuredVehicles,
  loading,
  selectedCategory,
  onBookVehicle,
  onViewAll,
}) {
  const carouselRef = useRef(null);
  const autoCarouselHandlers = useAutoCarousel(carouselRef, { speed: 0.38 });

  const scrollFleet = (direction) => {
    carouselRef.current?.scrollBy({
      left: direction === 'next' ? CAROUSEL_SCROLL_DISTANCE : -CAROUSEL_SCROLL_DISTANCE,
      behavior: 'smooth',
    });
  };

  const title = selectedCategory === 'all'
    ? 'Featured Vehicles Ready to Drive'
    : `${selectedCategory.toUpperCase()} Rentals`;

  return (
    <section className="catalog-section" id="fleet-preview">
      <div className="section-inner">
        <div className="catalog-header">
          <div className="catalog-header-text">
            <span className="catalog-eyebrow">
              <Sparkles size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '6px' }} />
              Verified Rentals Near You
            </span>
            <h2 className="catalog-title">{title}</h2>
            <p className="catalog-subtitle">
              All vehicles sanitized, GPS-enabled &amp; fully insured with transparent hourly pricing.
            </p>
          </div>

          <div className="catalog-controls">
            <button type="button" className="explore-view-all btn-view-all-custom" onClick={onViewAll}>
              <span>View All ({vehicles.length})</span>
              <ArrowRight size={16} />
            </button>
            <div className="fleet-nav-buttons" aria-label="Fleet navigation">
              <button type="button" className="fleet-nav-btn fleet-prev-btn" aria-label="Previous vehicle" onClick={() => scrollFleet('prev')}>
                <ArrowLeft size={16} />
              </button>
              <button type="button" className="fleet-nav-btn fleet-next-btn" aria-label="Next vehicle" onClick={() => scrollFleet('next')}>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading-state-box">
            <div className="spinner" />
            <p>Loading available fleet...</p>
          </div>
        ) : (
          <div className="vehicles-grid" ref={carouselRef} {...autoCarouselHandlers}>
            {featuredVehicles.map((vehicle) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} onBookNow={onBookVehicle} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
