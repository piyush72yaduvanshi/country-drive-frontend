import React, { useEffect, useState } from 'react';
import { benefits } from '../data/mockData';
import { bannerService } from '../services/bannerService';
import { normalizeMediaUrl } from '../services/vehicleService';

function HeroBanner({ banner, onError }) {
  const [ready, setReady] = useState(false);
  const image = (
    <img
      className="cd-uploaded-hero-image"
      src={banner.imageUrl}
      alt={banner.title || 'CountryDrive banner'}
      fetchPriority="high"
      onLoad={() => setReady(true)}
      onError={onError}
    />
  );
  const targetUrl = banner.targetUrl;
  const hasLink = typeof targetUrl === 'string'
    && (/^https?:\/\//i.test(targetUrl) || /^\/(?!\/)/.test(targetUrl));

  return (
    <section className="cd-uploaded-hero" id="home" aria-busy={!ready}>
      <div className={`cd-uploaded-hero-frame ${ready ? 'is-ready' : 'cd-skeleton'}`}>
        {hasLink ? <a href={targetUrl}>{image}</a> : image}
      </div>
    </section>
  );
}


export default function Hero() {
  const [imageReady, setImageReady] = useState(false);
  const [banners, setBanners] = useState(null);
  const [bannerIndex, setBannerIndex] = useState(0);

  useEffect(() => {
    let active = true;
    bannerService.getBannersByPosition('HOME_HERO')
      .then((result) => {
        if (!active) return;
        const items = Array.isArray(result) ? result : [];
        setBanners(items.map(banner => ({
          ...banner,
          imageUrl: normalizeMediaUrl(banner.imageUrl),
        })).filter(banner => banner.imageUrl));
      })
      .catch(() => { if (active) setBanners([]); });
    return () => { active = false; };
  }, []);

  if (banners === null) {
    return (
      <section className="cd-uploaded-hero" id="home" role="status" aria-label="Loading homepage banner">
        <div className="cd-uploaded-hero-frame cd-skeleton" aria-hidden="true" />
      </section>
    );
  }

  const banner = banners[bannerIndex];
  if (banner) {
    return <HeroBanner key={banner.id || banner.imageUrl} banner={banner} onError={() => setBannerIndex(index => index + 1)} />;
  }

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
