import React from 'react';

function PlayMark() {
  return <svg className="store-badge-icon" viewBox="0 0 32 32" aria-hidden="true"><path fill="#34A853" d="M5 3.8c-.6.4-1 1.1-1 2v20.4c0 .9.4 1.6 1 2l11.1-12.2z"/><path fill="#4285F4" d="m5 28.2 14.1-12.2-3-2.8z"/><path fill="#FBBC04" d="m5 3.8 11.1 12.2 3-2.8z"/><path fill="#EA4335" d="m16.1 16 3 2.8 7.1-4.1c1.4-.8 1.4-2.6 0-3.4l-7.1-4.1z"/></svg>;
}

function AppleMark() {
  return <svg className="store-badge-icon" viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><path d="M21.5 16.9c0-3 2.5-4.4 2.6-4.5a5.6 5.6 0 0 0-4.4-2.4c-1.9-.2-3.8 1.1-4.8 1.1s-2.5-1.1-4.1-1.1a6.1 6.1 0 0 0-5.1 3.1c-2.2 3.8-.6 9.4 1.5 12.4 1 1.4 2.2 3 3.8 2.9 1.5-.1 2.1-1 4-1s2.5 1 4.1 1 2.7-1.5 3.7-2.9a13 13 0 0 0 1.7-3.5 5.4 5.4 0 0 1-3-5.1ZM18.3 8.1a5.4 5.4 0 0 0 1.2-4 5.6 5.6 0 0 0-3.6 1.9 5.2 5.2 0 0 0-1.3 3.8 4.7 4.7 0 0 0 3.7-1.7Z"/></svg>;
}

function GalaxyMark() {
  return <svg className="store-badge-icon galaxy-mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2.5 29 10v12L16 29.5 3 22V10z" fill="none" stroke="currentColor" strokeWidth="2.4"/><path d="m11.2 10.5 10.1 5.4-10.1 5.5z" fill="currentColor"/></svg>;
}

function StoreButton({ label, sublabel, size = 'md', icon: Icon, href, className = '' }) {
  return (
    <a className={`store-badge store-badge-${size} ${className}`.trim()} href={href} target="_blank" rel="noreferrer" aria-label={`${sublabel} ${label}`}>
      <Icon className="store-badge-icon" aria-hidden="true" />
      <span className="store-badge-copy">
        <span className="store-badge-sublabel">{sublabel}</span>
        <strong>{label}</strong>
      </span>
    </a>
  );
}

export function GooglePlayButton({ href = 'https://play.google.com/store/search?q=Country%20Drive&c=apps', ...props }) {
  return <StoreButton {...props} href={href} label="Google Play" sublabel="GET IT ON" icon={PlayMark} />;
}

export function AppStoreButton({ href = 'https://apps.apple.com/in/search?term=Country%20Drive', ...props }) {
  return <StoreButton {...props} href={href} label="App Store" sublabel="Download on the" icon={AppleMark} />;
}

export function GalaxyStoreButton({ href = 'https://galaxystore.samsung.com/search?query=Country%20Drive', ...props }) {
  return <StoreButton {...props} href={href} label="Galaxy Store" sublabel="AVAILABLE ON" icon={GalaxyMark} />;
}
