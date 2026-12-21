import React, { useRef } from 'react';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import VehicleCard from '../vehicle/VehicleCard';
import { VehicleCardSkeleton } from '../common/SkeletonCard';

export default function AvailableFleetSection({
  vehicles,
  featuredVehicles,
  loading,
  selectedCategory,
  onBookVehicle,
  onViewAll,
}) {
  const carouselRef = useRef(null);

  const scrollFleet = (direction) => {
    const carousel = carouselRef.current;
    const card = carousel?.firstElementChild;
    if (!card) return;
    const gap = parseFloat(getComputedStyle(carousel).columnGap) || 0;
    const step = card.getBoundingClientRect().width + gap;
    carousel.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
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
              Verified Rentals Near You
            </span>
            <h2 className="catalog-title">{title}</h2>
            <p className="catalog-subtitle">
              All vehicles sanitized, GPS-enabled &amp; fully insured with transparent hourly pricing.
            </p>
          </div>

          <div className="catalog-controls">
            <button type="button" className="explore-view-all btn-view-all-custom" onClick={onViewAll}>
              <span>{loading ? 'View All' : `View All (${vehicles.length})`}</span>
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
          <div className="vehicles-grid" role="status" aria-label="Loading available vehicles" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => <VehicleCardSkeleton key={index} />)}
          </div>
        ) : (
          <div className="vehicles-grid" ref={carouselRef} role="region" aria-label="Featured vehicles" tabIndex={0}>
            {featuredVehicles.map((vehicle) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} onBookNow={onBookVehicle} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
