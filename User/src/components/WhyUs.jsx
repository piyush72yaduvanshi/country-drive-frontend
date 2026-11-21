import React from 'react';
import { whyFeatures } from '../data/mockData';
import { Car, ShieldCheck, IndianRupee, CalendarCheck2, Headphones } from 'lucide-react';

const FEATURE_META = [
  { icon: Car, colorClass: 'wc-icon-car' },
  { icon: ShieldCheck, colorClass: 'wc-icon-shield' },
  { icon: IndianRupee, colorClass: 'wc-icon-price' },
  { icon: CalendarCheck2, colorClass: 'wc-icon-calendar' },
  { icon: Headphones, colorClass: 'wc-icon-support' },
];

export default function WhyUs() {
  return (
    <section className="wc-section" id="why-us">
      <div className="wc-inner">
        <div className="wc-left">
          <h2 className="wc-title">Why Choose <br />Country Drive?</h2>
          <span className="wc-underline" aria-hidden="true"></span>
          <p className="wc-desc">
            A smarter, simpler and more affordable<br />
            way to rent vehicles.
          </p>
        </div>
        <div className="wc-right">
          <div className="wc-features">
            {whyFeatures.map((f, index) => {
              const meta = FEATURE_META[index] || {};
              const IconComponent = meta.icon;
              return (
                <div className="wc-feature" key={index}>
                  <div className={`wc-feature-icon-wrap ${meta.colorClass || ''}`}>
                    {IconComponent ? (
                      <IconComponent size={26} strokeWidth={2.2} className="wc-feature-svg" />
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
                  <p className="wc-feature-desc" style={{ whiteSpace: 'pre-line' }}>
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
