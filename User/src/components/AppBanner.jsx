import React from 'react';
import { AppStoreButton, GalaxyStoreButton, GooglePlayButton } from './base/app-store-buttons.jsx';

export default function AppBanner({ onOpenAppModal }) {
  return (
    <section className="cd-app-banner" id="app" aria-label="Country Drive app">
      <div className="cd-app-banner-content">
        <span className="cd-app-banner-tag">COUNTRY DRIVE APP</span>
        <h2 className="cd-app-banner-title">Your next ride,<br />one tap away.</h2>
        <p className="cd-app-banner-desc">Find and book your ride with ease.</p>
        <div className="app-store-buttons">
          <GooglePlayButton size="md" onClick={onOpenAppModal} />
          <AppStoreButton size="md" onClick={onOpenAppModal} />
          <GalaxyStoreButton size="md" onClick={onOpenAppModal} />
        </div>
      </div>
      <div className="cd-app-banner-art" aria-hidden="true">
        <img src="/uploads/Banners/App.png" alt="" loading="lazy" />
      </div>
    </section>
  );
}
