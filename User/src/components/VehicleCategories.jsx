import React, { useRef, useEffect } from 'react';
import { exploreCategories } from '../data/mockData';
import { ArrowLeft, ArrowRight, Zap } from 'lucide-react';

const CATEGORY_TAGS = {
  scooty: 'Easy City Ride',
  bike: 'Top Rated',
  car: 'Family & Trips',
  ev: 'Zero Emission',
  hybrid: 'Best Mileage',
  diesel: 'Long Trips'
};

export default function VehicleCategories({ onSelectCategory, onViewAll }) {
  const categoryScrollRef = useRef(null);
  const isInteractingRef = useRef(false);
  const resumeTimerRef = useRef(null);

  // Duplicated list enables a truly seamless, infinite continuous auto-scroll
  const duplicatedCategories = [...exploreCategories, ...exploreCategories];

  const scrollCategories = (direction) => {
    if (categoryScrollRef.current) {
      const scrollAmount = 260;
      categoryScrollRef.current.scrollBy({
        left: direction === 'next' ? scrollAmount : -scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  // Continuous smooth auto-motion: moves left to right (scrollLeft advancing seamlessly)
  useEffect(() => {
    const el = categoryScrollRef.current;
    if (!el) return;

    let animId;
    const speed = 0.65; // Buttery smooth 60fps auto-motion

    const handlePointerDown = () => {
      isInteractingRef.current = true;
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };

    const handlePointerUp = () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = setTimeout(() => {
        isInteractingRef.current = false;
      }, 2500);
    };

    el.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    el.addEventListener('mouseenter', handlePointerDown);
    el.addEventListener('mouseleave', handlePointerUp);

    const step = () => {
      if (!isInteractingRef.current && el) {
        el.scrollLeft += speed;
        // Seamless half-way reset
        if (el.scrollLeft >= el.scrollWidth / 2) {
          el.scrollLeft -= el.scrollWidth / 2;
        }
      }
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(animId);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
      el.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      el.removeEventListener('mouseenter', handlePointerDown);
      el.removeEventListener('mouseleave', handlePointerUp);
    };
  }, []);

  return (
    <section className="explore-section" id="vehicles">
      <div className="explore-inner">
        <div className="explore-header">
          <div className="explore-header-left">
            <span className="explore-eyebrow">
              <Zap size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 5 }} />
              Explore by Category
            </span>
            <h2 className="explore-title">
              Find the <span className="explore-title-accent">Perfect Vehicle <br /> For Every Journey</span>
              <svg className="explore-swoosh" viewBox="0 0 220 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path
                  d="M3 11.5 C 40 3.5, 80 3, 110 6 C 145 9.5, 180 10, 215 4"
                  stroke="#FF7A00"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            </h2>
          </div>
          <div className="explore-header-right">
            <p className="explore-desc">
              City commute, weekend trips, business travel<br />
              or just a drive to explore — we have the right<br />
              vehicle for every occasion.
            </p>
            <div className="explore-actions">
              <button
                type="button"
                className="explore-view-all btn-view-all-custom"
                onClick={onViewAll}
              >
                <span>View All</span>
                <ArrowRight size={16} />
              </button>
              <div className="explore-nav-buttons" aria-label="Category navigation">
                <button
                  type="button"
                  className="fleet-nav-btn"
                  aria-label="Previous categories"
                  onClick={() => scrollCategories('prev')}
                >
                  <ArrowLeft size={16} />
                </button>
                <button
                  type="button"
                  className="fleet-nav-btn"
                  aria-label="Next categories"
                  onClick={() => scrollCategories('next')}
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div
          className="explore-cards-grid motion-active-track"
          ref={categoryScrollRef}
          aria-label="Vehicle categories with live driving motion"
        >
          {duplicatedCategories.map((cat, idx) => {
            const tag = CATEGORY_TAGS[cat.categoryKey] || 'Self Drive';
            return (
              <div
                key={`${cat.categoryKey}-${idx}`}
                className="explore-card cursor-pointer"
                onClick={() => onSelectCategory(cat.categoryKey)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onSelectCategory(cat.categoryKey);
                }}
              >
                <div className="explore-card-top-tag">{tag}</div>
                <div className="explore-card-img-wrap">
                  {/* Asphalt road track with driving dash effect */}
                  <div className="card-road-track" aria-hidden="true">
                    <div className="card-road-line" />
                    <div className="road-dash-stream">
                      <span className="road-dash" />
                      <span className="road-dash" />
                      <span className="road-dash" />
                      <span className="road-dash" />
                    </div>
                  </div>

                  {/* Vehicle in live forward driving motion (left to right) */}
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="explore-card-img vehicle-motion-active"
                    loading="lazy"
                    decoding="async"
                  />

                  {/* Subtle speed dust / motion blur lines behind vehicle */}
                  <div className="card-speed-dust" aria-hidden="true">
                    <span className="speed-line line-1" />
                    <span className="speed-line line-2" />
                  </div>
                </div>

                <div className="explore-card-body">
                  <h3 className="explore-card-name">{cat.name}</h3>
                  <div className="explore-card-price">
                    <span>From ₹{cat.price}/hr</span>
                    <ArrowRight size={13} className="explore-card-arrow" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
