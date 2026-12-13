import React, { useRef } from 'react';
import { whyFeatures } from '../data/mockData';
import { useAutoCarousel } from '../hooks/useAutoCarousel';

const FEATURE_META = [
  'car', 'shield', 'wallet', 'calendar', 'headset',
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
              const icon = FEATURE_META[index];
              return (
                <div className="wc-feature" key={index}>
                  <div className="wc-feature-icon-wrap">
                      <img
                        src={icon ? `/countrydrive-art/${icon}.webp` : f.icon}
                        alt=""
                        className="wc-feature-icon"
                        loading="lazy"
                        decoding="async"
                        width="44"
                        height="44"
                      />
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
