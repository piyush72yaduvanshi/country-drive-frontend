import React from 'react';
import { Link } from 'react-router-dom';
import { LOGO_PATH } from '../data/mockData';

function InstagramIcon({ size = 17, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
    </svg>
  );
}

function FacebookIcon({ size = 17, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
    </svg>
  );
}

function TwitterIcon({ size = 16, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M4 4l11.733 16h4.267l-11.733 -16z"/>
      <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772"/>
    </svg>
  );
}

function LinkedinIcon({ size = 16, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>
      <rect width="4" height="12" x="2" y="9"/>
      <circle cx="4" cy="4" r="2"/>
    </svg>
  );
}

const platformLinks = [
  { label: 'Home', to: '/' },
  { label: 'Browse Vehicles', to: '/vehicles' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Become a Host', href: 'http://localhost:5175/host' },
];

const supportLinks = [
  { label: 'Help Center / FAQs', to: '/faqs' },
  { label: 'Booking & Trip Help', to: '/legal/booking-rental' },
  { label: 'Contact & Grievances', to: '/legal/contact' },
  { label: 'Safety Guidelines', to: '/legal/user-responsibilities' },
];

const legalGroupA = [
  { label: 'Terms & Conditions', to: '/legal/terms' },
  { label: 'Privacy Policy', to: '/legal/privacy' },
  { label: 'Refund & Cancellation', to: '/legal/refunds' },
  { label: 'Customer Terms', to: '/legal/customer-terms' },
];

const legalGroupB = [
  { label: 'Cookie Policy', to: '/legal/cookies' },
  { label: 'Payment & Security Deposit', to: '/legal/payment-deposit' },
  { label: 'Booking, Pickup & Return', to: '/legal/booking-rental' },
  { label: 'Claims & Disputes', to: '/legal/claims-disputes' },
];

const currentYear = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer cd-modern-footer">
      <div className="cd-footer-container">
        {/* Brand & Social Header */}
        <div className="cd-footer-top-brand">
          <div className="cd-footer-brand-info">
            <Link to="/" className="cd-footer-logo-link" aria-label="CountryDrive home">
              <img src={LOGO_PATH} alt="CountryDrive" className="cd-footer-logo-img" />
              <span className="cd-footer-brand-text">Country<span>Drive</span></span>
            </Link>
            <p className="cd-footer-tagline">Rent Vehicles. Drive Freedom.</p>
            <p className="cd-footer-sub-desc">
              India's premier verified car &amp; bike rental network. Zero surge pricing, 100% commercial RC assurance, and 24/7 roadside assistance.
            </p>
          </div>

          <div className="cd-footer-social-section">
            <span className="cd-footer-social-label">Connect with Us</span>
            <div className="cd-footer-social-row">
              <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" className="cd-footer-social-btn" title="Instagram" aria-label="Instagram">
                <InstagramIcon />
              </a>
              <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" className="cd-footer-social-btn" title="Facebook" aria-label="Facebook">
                <FacebookIcon />
              </a>
              <a href="https://twitter.com/" target="_blank" rel="noopener noreferrer" className="cd-footer-social-btn" title="Twitter" aria-label="Twitter">
                <TwitterIcon />
              </a>
              <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer" className="cd-footer-social-btn" title="LinkedIn" aria-label="LinkedIn">
                <LinkedinIcon />
              </a>
            </div>
          </div>
        </div>

        {/* Clean Balanced Links Grid */}
        <div className="cd-footer-grid">
          {/* Column 1: Platform */}
          <div className="cd-footer-col">
            <h3 className="cd-footer-col-title">Platform</h3>
            <ul className="cd-footer-link-list">
              {platformLinks.map((link) => (
                <li key={link.label}>
                  {link.href ? (
                    <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
                  ) : (
                    <Link to={link.to}>{link.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Support */}
          <div className="cd-footer-col">
            <h3 className="cd-footer-col-title">Support</h3>
            <ul className="cd-footer-link-list">
              {supportLinks.map((link) => (
                <li key={link.label}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Legal & Policies */}
          <div className="cd-footer-col cd-footer-col-legal">
            <h3 className="cd-footer-col-title">Legal &amp; Policies</h3>
            <div className="cd-footer-legal-subgrid">
              <ul className="cd-footer-link-list">
                {legalGroupA.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
              <ul className="cd-footer-link-list">
                {legalGroupB.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Strip with Clearance for Mobile Nav */}
        <div className="cd-footer-bottom-strip">
          <div className="cd-footer-copyright">
            <span>© {currentYear} CountryDrive Technologies Pvt. Ltd. All rights reserved.</span>
          </div>

          <div className="cd-footer-bottom-links">
            <button
              type="button"
              className="cd-footer-cookie-btn"
              onClick={() => window.dispatchEvent(new Event('countrydrive:open-cookie-settings'))}
            >
              Cookie Settings
            </button>
            <span className="dot">•</span>
            <span className="cd-footer-made-india">Made with ❤️ for Indian Roads</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
