import React from 'react';
import { Apple, Play, Smartphone } from 'lucide-react';

function StoreButton({ label, sublabel, size = 'md', icon: Icon, onClick }) {
  return (
    <button type="button" className={`store-badge store-badge-${size}`} onClick={onClick} aria-label={`${sublabel} ${label}`}>
      <Icon className="store-badge-icon" aria-hidden="true" />
      <span className="store-badge-copy">
        <span className="store-badge-sublabel">{sublabel}</span>
        <strong>{label}</strong>
      </span>
    </button>
  );
}

export function GooglePlayButton(props) {
  return <StoreButton {...props} label="Google Play" sublabel="GET IT ON" icon={Play} />;
}

export function AppStoreButton(props) {
  return <StoreButton {...props} label="App Store" sublabel="Download on the" icon={Apple} />;
}

export function GalaxyStoreButton(props) {
  return <StoreButton {...props} label="Galaxy Store" sublabel="AVAILABLE ON" icon={Smartphone} />;
}
