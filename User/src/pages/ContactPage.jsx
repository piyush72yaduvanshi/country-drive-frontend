import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function ContactPage() {
  return (
    <div className="contact-page">
      <div className="section-inner contact-container legal-contact-page">
        <header className="info-page-header cd-info-hero">
          <div className="cd-info-copy">
            <span className="hero-eyebrow">CONTACT &amp; PRIVACY REQUESTS</span>
            <h1 className="info-page-display-title">How can we help?</h1>
            <p>Get help with your bookings or CountryDrive account through account support.</p>
            <Link className="contact-support-action" to="/support">
              Open account support <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <img className="cd-info-art" src="/countrydrive-art/contact.webp" alt="" decoding="async" />
        </header>
        <div className="legal-contact-grid">
          <section className="legal-contact-card">
            <img className="contact-card-icon" src="/countrydrive-art/contact-headset.webp" alt="" width="44" height="44" />
            <h2>Booking and account support</h2>
            <p>Sign in and use the support feature for a booking or account question. Do not send passwords or full payment credentials.</p>
          </section>
          <section className="legal-contact-card">
            <img className="contact-card-icon" src="/countrydrive-art/contact-privacy.webp" alt="" width="44" height="44" />
            <h2>Privacy and grievance requests</h2>
            <p>Contact details for the privacy or grievance officer are not confirmed yet. Please do not send sensitive documents to unverified addresses.</p>
          </section>
          <section className="legal-contact-card">
            <img className="contact-card-icon" src="/countrydrive-art/contact-location.webp" alt="" width="44" height="44" />
            <h2>Public contact details</h2>
            <p>Phone, email, postal address, service hours, and response commitments will be published here once verified by CountryDrive’s owner.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
