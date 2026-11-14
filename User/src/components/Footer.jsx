import React from 'react';
import { Link } from 'react-router-dom';
import { LOGO_PATH } from '../data/mockData';
import { userLegalLinks } from '../data/legalPolicies';

function InstagramIcon({ size = 18, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
    </svg>
  );
}

function FacebookIcon({ size = 18, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
    </svg>
  );
}

const platformLinks = [
  { label: 'Home', to: '/' },
  { label: 'Browse vehicles', to: '/vehicles' },
  { label: 'How it works', to: '/how-it-works' },
  { label: 'Become a Host', href: 'http://localhost:5175/host' },
];

const supportLinks = [
  { label: 'Help Center / FAQs', to: '/faqs' },
  { label: 'Booking help', to: '/legal/booking-rental' },
  { label: 'Contact and privacy requests', to: '/legal/contact' },
];
const currentYear = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer legal-footer">
      <div className="footer-inner">
        <div className="footer-main">
          <div className="footer-brand">
            <Link to="/" className="footer-logo" aria-label="Country Drive home">
              <img src={LOGO_PATH} alt="Country Drive" className="footer-logo-img" />
            </Link>
            <p className="footer-tagline">Rent Vehicles. Drive Freedom.</p>
            <div className="footer-social" aria-label="CountryDrive social media">
              <a className="footer-social-link" href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram">
                <InstagramIcon />
              </a>
              <a className="footer-social-link" href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">
                <FacebookIcon />
              </a>
            </div>
          </div>
          <FooterColumn title="Platform" links={platformLinks} />
          <FooterColumn title="Legal" links={userLegalLinks.map((item) => ({ label: item.label, to: `/legal/${item.slug}` }))} />
          <FooterColumn title="Support" links={supportLinks} />
        </div>
        <div className="footer-bottom">
          <p>© {currentYear} CountryDrive</p>
          <button type="button" className="footer-cookie-settings" onClick={() => window.dispatchEvent(new Event('countrydrive:open-cookie-settings'))}>Cookie settings</button>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }) {
  return (
    <div className="footer-column">
      <h2 className="footer-heading">{title}</h2>
      <ul className="footer-links">
        {links.map((link) => (
          <li key={link.to || link.href}>
            {link.href ? (
              <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
            ) : (
              <Link to={link.to}>{link.label}</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
