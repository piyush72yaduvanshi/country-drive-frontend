import React, { useRef } from 'react';
import { topPicks } from '../data/mockData';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import VehicleImage from './vehicle/VehicleImage';
import { useAutoCarousel } from '../hooks/useAutoCarousel';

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

export default function TopPicks({ vehicles = [], loading = false, onBookVehicle, onViewAll }) {
  const carouselRef = useRef(null);
  const autoCarouselHandlers = useAutoCarousel(carouselRef, { speed: loading ? 0 : 0.42 });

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

  if (!loading && (!displayList || displayList.length === 0)) {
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
              View All <span aria-hidden="true">→</span>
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
          {...autoCarouselHandlers}
        >
          <div className="top-picks-track" aria-busy={loading} aria-label={loading ? 'Loading top picks' : undefined}>
            {loading ? Array.from({ length: 4 }, (_, index) => (
              <article className="top-picks-card" key={index} aria-hidden="true">
                <div className="top-picks-card-media cd-skeleton" />
                <div className="top-picks-card-body">
                  <div className="cd-skeleton" style={{ width: '75%', height: 20 }} />
                  <div className="cd-skeleton" style={{ width: '45%', height: 22, marginTop: 12 }} />
                  <div className="cd-skeleton" style={{ width: '100%', height: 16, marginTop: 12 }} />
                  <div className="cd-skeleton" style={{ width: '100%', height: 38, marginTop: 12 }} />
                </div>
              </article>
            )) : displayList.map((vehicle) => {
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
