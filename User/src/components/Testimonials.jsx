import React, { useRef } from 'react';
import { testimonials } from '../data/mockData';
import { ArrowLeft, ArrowRight, Star } from 'lucide-react';

export default function Testimonials() {
  const trackRef = useRef(null);

  const handleScroll = (direction) => {
    if (trackRef.current) {
      const card = trackRef.current.querySelector('.testimonial-card');
      const cardWidth = card ? card.offsetWidth + 16 : 320;
      trackRef.current.scrollBy({
        left: direction === 'next' ? cardWidth : -cardWidth,
        behavior: 'smooth'
      });
    }
  };

  return (
    <section className="testimonial-section" id="testimonials">
      <div className="section-inner">
        <div className="testimonial-layout">
          <div className="testimonial-intro">
            <img className="cd-rating-art" src="/countrydrive-art/stars.webp" alt="" loading="lazy" />
            <span className="testimonial-eyebrow">TESTIMONIALS</span>
            <h2 className="testimonial-heading">What Our<br />Customers Say</h2>
            <p className="testimonial-description">
              Real experiences from riders who love<br />Country Drive
            </p>
          </div>

          <div className="testimonial-carousel">
            <div className="testimonial-controls-bar">
              <span className="testimonial-swipe-hint">Customer Reviews</span>
              <div className="testimonial-controls" aria-label="Testimonial navigation">
                <button
                  type="button"
                  className="testimonial-nav testimonial-prev"
                  aria-label="Previous testimonials"
                  onClick={() => handleScroll('prev')}
                >
                  <ArrowLeft size={16} />
                </button>
                <button
                  type="button"
                  className="testimonial-nav testimonial-next"
                  aria-label="Next testimonials"
                  onClick={() => handleScroll('next')}
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>

            <div className="testimonial-track" ref={trackRef}>
              {testimonials.map((t) => (
                <article className="testimonial-card" key={t.id}>
                  <div className="testimonial-card-top">
                    <img
                      src={t.avatar}
                      alt={t.name}
                      className="testimonial-avatar"
                      loading="lazy"
                    />
                    <div className="testimonial-person">
                      <strong className="testimonial-name">{t.name}</strong>
                      <span className="testimonial-role">{t.location} • {t.role}</span>
                    </div>
                  </div>

                  <div className="testimonial-stars" role="img" aria-label="5 out of 5 stars">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={14} fill="#FFB800" color="#FFB800" />
                    ))}
                  </div>

                  <p className="testimonial-text">{t.text}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
