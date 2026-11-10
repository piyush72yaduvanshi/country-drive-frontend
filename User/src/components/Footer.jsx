import React from 'react';
import { Link } from 'react-router-dom';
import { LOGO_PATH } from '../data/mockData';
import { userLegalLinks } from '../data/legalPolicies';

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
