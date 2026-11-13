import React, { useRef } from 'react';
import { topPicks } from '../data/mockData';
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';
import VehicleImage from './vehicle/VehicleImage';

export default function TopPicks({ vehicles = [], onBookVehicle, onViewAll }) {
  const carouselRef = useRef(null);

  const scroll = (direction) => {
    if (carouselRef.current) {
      const scrollAmount = 320;
      carouselRef.current.scrollBy({
        left: direction === 'next' ? scrollAmount : -scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  const rawList = Array.isArray(vehicles) && vehicles.length > 0 ? vehicles : topPicks;
  const displayList = rawList.filter((v) => (!v.status || v.status === 'AVAILABLE') && v.isAvailable !== false);
  if (!displayList || displayList.length === 0) {
    return null;
  }

  return (
    <section className="top-picks-section" id="top-picks">
      <div className="top-picks-inner">
        <div className="top-picks-header">
          <div className="top-picks-heading-wrap">
            <span className="top-picks-eyebrow">POPULAR VEHICLES NEAR YOU</span>
            <h2 className="top-picks-title">Top Picks<br />For Your Next Ride</h2>
          </div>

          <div className="top-picks-controls">
            <button
              type="button"
              className="top-picks-link btn-view-all-custom"
              onClick={onViewAll}
            >
              View All Vehicles <span aria-hidden="true">→</span>
            </button>
            <div className="top-picks-nav" aria-label="Vehicle navigation">
              <button
                type="button"
                className="top-picks-btn top-picks-prev"
                aria-label="Previous vehicles"
                onClick={() => scroll('prev')}
              >
                <ArrowLeft size={16} />
              </button>
              <button
                type="button"
                className="top-picks-btn top-picks-next"
                aria-label="Next vehicles"
                onClick={() => scroll('next')}
              >
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="fleet-mobile-swipe-hint top-picks-mobile-hint">
          <span>Swipe left to explore top picks</span>
          <ChevronRight size={14} />
        </div>

        <div className="top-picks-carousel" ref={carouselRef} aria-label="Top picks vehicle carousel">
          <div className="top-picks-track">
            {displayList.map((vehicle) => {
              const priceText = typeof vehicle.price === 'number' ? `₹${vehicle.price}/hour` : vehicle.price;
              const specs = Array.isArray(vehicle.specs)
                ? vehicle.specs
                : [vehicle.transmission || '—', vehicle.fuel || '—', `${vehicle.seats ?? '—'} Seater`];

              return (
                <article className="top-picks-card" key={vehicle.id}>
                  <div className="top-picks-card-media">
                    {vehicle.badge && (
                      <span className={`top-picks-badge ${vehicle.badgeClass || ''}`}>
                        {vehicle.badge}
                      </span>
                    )}
                    <VehicleImage
                      vehicle={vehicle}
                      alt={vehicle.name}
                      loading="lazy"
                      className="top-picks-vehicle-image"
                    />
                  </div>
                  <div className="top-picks-card-body">
                    <h3 className="top-picks-card-name">{vehicle.name}</h3>
                    <div className="top-picks-price">{priceText}</div>
                    <ul className="top-picks-specs">
                      {specs.map((spec, i) => (
                        <li className="top-picks-spec" key={i}>
                          <span className="top-picks-spec-dot" aria-hidden="true"></span>
                          <span>{spec}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="top-picks-book-btn"
                      onClick={() => onBookVehicle(vehicle)}
                    >
                      Book Now <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
