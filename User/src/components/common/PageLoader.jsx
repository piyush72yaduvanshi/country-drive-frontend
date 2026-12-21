import React from 'react';
import './loading.css';

export default function PageLoader({ message = 'Loading...', variant = '', inline = false, overlay = false }) {
  return (
    <div className={`cd-loading-screen ${variant} ${inline ? 'inline' : ''} ${overlay ? 'overlay' : ''}`} role="status" aria-live="polite">
      <div className="cd-loading-logo" aria-hidden="true">
        <img src="/uploads/logo/Glossy Orange, White, and Teal Swoosh.png" alt="" width="112" height="56" />
      </div>
      <div className="cd-loading-brand">COUNTRY <span>DRIVE</span></div>
      <div className="cd-loading-track" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

export function InlineLoader({ message = 'Loading...' }) {
  return <PageLoader message={message} inline />;
}
