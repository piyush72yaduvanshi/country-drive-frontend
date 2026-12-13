import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="not-found-page">
      <div className="section-inner not-found-box">
        <img className="cd-confirmation-art" src="/illustrations/404-road-barrier.png" alt="" />
        <h1>404 — Road Not Found</h1>
        <p>The road you are trying to take doesn't exist or has moved. Let's get you back on track.</p>
        <Link to="/" className="btn-app" style={{ display: 'inline-flex', marginTop: '20px' }}>
          <span>Back to CountryDrive Home</span>
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
