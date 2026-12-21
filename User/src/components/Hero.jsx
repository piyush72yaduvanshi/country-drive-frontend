import React, { useState } from 'react';
import { benefits } from '../data/mockData';

export default function Hero() {
  const [imageReady, setImageReady] = useState(false);
  return (
    <section className="hero cd-market-hero" id="home">
      <div className="hero-content">
        <div className="cd-market-copy">
          <span className="hero-eyebrow">Hourly Vehicle Rentals</span>
          <h1 className="hero-title">Drive Your Journey,<br /><span>Your Way.</span></h1>
        </div>
        <img className={`cd-market-art ${imageReady ? "cd-loading-image" : "cd-skeleton"}`} onLoad={() => setImageReady(true)} onError={() => setImageReady(true)} src="/countrydrive-art/home.webp" alt="" width="950" height="660" fetchPriority="high" />
        
        <div className="hero-benefits">
          {benefits.map((b, index) => (
            <div className="benefit-item" key={index}>
              <div className="benefit-icon-wrap">
                <img src={b.icon} alt={b.title} className="benefit-icon" />
              </div>
              <div className="benefit-title">{b.title}</div>
              <div className="benefit-desc" style={{ whiteSpace: 'pre-line' }}>{b.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
