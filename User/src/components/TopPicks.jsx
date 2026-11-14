import React, { useEffect, useRef, useState } from 'react';
import { topPicks } from '../data/mockData';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import VehicleImage from './vehicle/VehicleImage';

// Helper to filter out dummy/test vehicles from appearing on client-facing Top Picks
function isCleanVehicle(v) {
  if (!v || !v.name) return false;
  const name = v.name.trim();
  // Filter out short junk or test strings
  if (name.length < 3) return false;
  if (/^[0-9\s\-_]+$/.test(name)) return false; // purely numbers/symbols e.g. "365 756 564"
  if (/^(dcs|ed3s2e|xr3fec|zws|test|dummy|demo|temp|asdf)/i.test(name)) return false;
  if (/\b(dcs|xr3fec|ed3s2e|zws)\b/i.test(name)) return false;
  if (/^([a-z])\s+\1\s+\1$/i.test(name)) return false; // "g g g" or "s s s"
  // Check price sanity if numeric
  if (typeof v.price === 'number' && v.price > 0 && v.price < 49) return false;
  return true;
}

// Clean up badges (remove cryptic icons or test badges like "Ps")
function cleanBadge(badge) {
  if (!badge || typeof badge !== 'string') return null;
  const b = badge.trim();
  if (b.length <= 2 && b.toUpperCase() !== 'EV' && b.toUpperCase() !== '4X4') return null;
  if (/^(ps|test|temp|dummy|demo)$/i.test(b)) return null;
  return b;
}

export default function TopPicks({ vehicles = [], onBookVehicle, onViewAll }) {
  const carouselRef = useRef(null);
  const [autoPaused, setAutoPaused] = useState(false);

  const scroll = (direction) => {
    if (carouselRef.current) {
      const scrollAmount = carouselRef.current.clientWidth > 768 ? 300 : 280;
      carouselRef.current.scrollBy({
        left: direction === 'next' ? scrollAmount : -scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  // 1. Filter live vehicles to keep only clean, showroom-ready vehicles
  const cleanLiveVehicles = Array.isArray(vehicles)
    ? vehicles.filter((v) => (!v.status || v.status === 'AVAILABLE') && v.isAvailable !== false && isCleanVehicle(v))
    : [];

  // 2. Supplement with curated showroom topPicks so clients always see 4-5 high quality vehicles
  const seenNames = new Set(cleanLiveVehicles.map((v) => v.name.toLowerCase().trim()));
  const fallbackVehicles = topPicks.filter((p) => !seenNames.has(p.name.toLowerCase().trim()));
  const displayList = [...cleanLiveVehicles, ...fallbackVehicles].slice(0, 6);

  useEffect(() => {
    if (autoPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => {
      const carousel = carouselRef.current;
      if (!carousel || carousel.scrollWidth <= carousel.clientWidth + 8) return;
      const atEnd = carousel.scrollLeft + carousel.clientWidth >= carousel.scrollWidth - 12;
      if (atEnd) carousel.scrollTo({ left: 0, behavior: 'smooth' });
      else carousel.scrollBy({ left: Math.min(280, carousel.clientWidth * 0.75), behavior: 'smooth' });
    }, 3500);
    return () => window.clearInterval(timer);
  }, [autoPaused, displayList.length]);

  if (!displayList || displayList.length === 0) {
    return null;
  }

  return (
    <section className="top-picks-section" id="top-picks">
      <div className="top-picks-inner">
        <div className="top-picks-header">
          <div className="top-picks-heading-wrap">
            <span className="top-picks-eyebrow">POPULAR VEHICLES NEAR YOU</span>
            <h4 className="top-picks-title">Top Picks</h4>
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

        <div
          className="top-picks-carousel"
          ref={carouselRef}
          aria-label="Top picks vehicle carousel"
          onMouseEnter={() => setAutoPaused(true)}
          onMouseLeave={() => setAutoPaused(false)}
          onTouchStart={() => setAutoPaused(true)}
          onTouchEnd={() => setAutoPaused(false)}
          onFocusCapture={() => setAutoPaused(true)}
          onBlurCapture={() => setAutoPaused(false)}
        >
          <div className="top-picks-track">
            {displayList.map((vehicle) => {
              const priceText = typeof vehicle.price === 'number' ? `₹${vehicle.price}/hour` : vehicle.price;
              const specs = Array.isArray(vehicle.specs)
                ? vehicle.specs
                : [vehicle.transmission || '—', vehicle.fuel || '—', `${vehicle.seats ?? '—'} Seater`];
              const sanitizedBadge = cleanBadge(vehicle.badge);

              return (
                <article className="top-picks-card" key={vehicle.id}>
                  <div className="top-picks-card-media">
                    {sanitizedBadge && (
                      <span className={`top-picks-badge ${vehicle.badgeClass || ''}`}>
                        {sanitizedBadge}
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
