import { Link } from 'react-router-dom';
import { Mail, ShieldCheck, LifeBuoy } from 'lucide-react';

export default function ContactPage() {
  return (
    <div className="contact-page">
      <div className="section-inner contact-container legal-contact-page">
        <div className="info-page-header">
          <span className="hero-eyebrow" style={{ color: 'var(--orange-primary)' }}>CONTACT &amp; PRIVACY REQUESTS</span>
          <h1 className="info-page-display-title">How can we help?</h1>
          <p>Use the support options available in your account. Verified public contact details will be added after owner confirmation.</p>
        </div>
        <div className="legal-contact-grid">
          <section className="legal-contact-card">
            <LifeBuoy aria-hidden="true" />
            <h2>Booking and account support</h2>
            <p>Sign in and use the support feature for a booking or account question. Do not send passwords or full payment credentials.</p>
            <Link to="/support">Open account support</Link>
          </section>
          <section className="legal-contact-card">
            <ShieldCheck aria-hidden="true" />
            <h2>Privacy and grievance requests</h2>
            <p>Contact details for the privacy or grievance officer are not confirmed yet. Please do not send sensitive documents to unverified addresses.</p>
            <p className="legal-owner-placeholder">[REQUIRES OWNER CONFIRMATION: legal entity, privacy/grievance officer, verified email and postal address, and complaint timelines.]</p>
          </section>
          <section className="legal-contact-card">
            <Mail aria-hidden="true" />
            <h2>Public contact details</h2>
            <p>Phone, email, postal address, service hours, and response commitments will be published here once verified by CountryDrive’s owner.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
