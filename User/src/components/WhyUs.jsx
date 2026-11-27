import React, { useRef } from 'react';
import { whyFeatures } from '../data/mockData';
import { Car, ShieldCheck, IndianRupee, CalendarCheck2, Headphones } from 'lucide-react';
import { useAutoCarousel } from '../hooks/useAutoCarousel';

const FEATURE_META = [
  { icon: Car, colorClass: 'wc-icon-car' },
  { icon: ShieldCheck, colorClass: 'wc-icon-shield' },
  { icon: IndianRupee, colorClass: 'wc-icon-price' },
  { icon: CalendarCheck2, colorClass: 'wc-icon-calendar' },
  { icon: Headphones, colorClass: 'wc-icon-support' },
];

export default function WhyUs() {
  const featuresRef = useRef(null);
  const autoCarouselHandlers = useAutoCarousel(featuresRef, { speed: 0.24 });

  return (
    <section className="wc-section" id="why-us">
      <div className="wc-inner">
        <div className="wc-left">
          <h2 className="wc-title">Why Choose <br />Country Drive?</h2>
          <span className="wc-underline" aria-hidden="true"></span>
        </div>
        <div className="wc-right">
          <div className="wc-features" ref={featuresRef} {...autoCarouselHandlers}>
            {whyFeatures.map((f, index) => {
              const meta = FEATURE_META[index] || {};
              const IconComponent = meta.icon;
              return (
                <div className="wc-feature" key={index}>
                  <div className={`wc-feature-icon-wrap ${meta.colorClass || ''}`}>
                    {IconComponent ? (
                      <IconComponent size={24} strokeWidth={1.8} className="wc-feature-svg" />
                    ) : (
                      <img
                        src={f.icon}
                        alt={f.title}
                        className="wc-feature-icon"
                        loading="lazy"
                        decoding="async"
                        width="44"
                        height="44"
                      />
                    )}
                  </div>
                  <h3 className="wc-feature-title">{f.title}</h3>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
