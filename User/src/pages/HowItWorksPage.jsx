import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Camera,
  Check,
  KeyRound,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';

const steps = [
  { num: '01', title: 'Choose your vehicle', desc: 'Compare available scooties, bikes, cars, and EVs by location, price, and vehicle type.', note: 'Pick a vehicle and trip time', icon: Search },
  { num: '02', title: 'Complete verification', desc: 'Share your driving licence and a selfie so we can verify who will be driving.', note: 'Licence and selfie required', icon: ShieldCheck },
  { num: '03', title: 'Collect and drive', desc: 'Go to the pickup point in your booking details and follow the instructions to access your vehicle.', note: 'Pickup details stay in your booking', icon: KeyRound },
  { num: '04', title: 'Return the vehicle', desc: 'Bring it back to the listed return point and complete the photo checklist to close your trip.', note: 'Finish with a quick photo check', icon: Camera },
];

export default function HowItWorksPage() {
  return (
    <div className="how-it-works-page how-page-redesign">
      <section className="how-hero section-inner">
        <div className="how-hero-copy">
          <span className="how-kicker">From search to return</span>
          <h1>Your next drive, in four clear steps</h1>
          <p>Choose a vehicle near you, verify your details, collect the keys, and return it when the trip is done.</p>
          <div className="how-hero-actions">
            <Link to="/vehicles" className="how-primary-action">Browse vehicles <ArrowRight size={18} aria-hidden="true" /></Link>
            <a href="#rental-steps" className="how-secondary-action">See every step</a>
          </div>
        </div>

        <div className="trip-slip" aria-label="Example trip summary">
          <div className="trip-slip-head">
            <div><span>Trip outline</span><strong>City run</strong></div>
            <span className="trip-slip-status"><Check size={14} /> Ready</span>
          </div>
          <div className="trip-route">
            <div className="trip-stop"><span className="trip-route-mark" /><div><span>Pick up</span><strong>CountryDrive hub</strong></div></div>
            <div className="trip-stop"><span className="trip-route-mark trip-route-mark-end" /><div><span>Return</span><strong>Same listed hub</strong></div></div>
          </div>
          <div className="trip-slip-meta">
            <div><CalendarDays size={17} /><span>Choose your dates</span></div>
            <div><MapPin size={17} /><span>Pickup shown before payment</span></div>
          </div>
          <p className="trip-slip-footnote">Exact vehicle and location details appear in your booking</p>
        </div>
      </section>

      <section className="how-process section-inner" id="rental-steps">
        <div className="how-process-intro">
          <span className="how-kicker">The rental route</span>
          <h2>Know what happens before you book</h2>
          <p>Each stage gives you the details you need for the next one.</p>
        </div>
        <div className="how-step-list">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <article className="how-step" key={step.num}>
                <div className="how-step-rail" aria-hidden="true"><span className="how-step-dot"><Icon size={18} /></span></div>
                <span className="how-step-number">Step {step.num}</span>
                <div className="how-step-copy"><h3>{step.title}</h3><p>{step.desc}</p></div>
                <span className="how-step-note">{step.note}</span>
              </article>
            );
          })}
        </div>
      </section>

      <section className="how-final-cta section-inner">
        <div><span className="how-kicker">Start with the right ride</span><h2>See what is available for your trip</h2></div>
        <Link to="/vehicles" className="how-primary-action">Browse vehicles <ArrowRight size={18} aria-hidden="true" /></Link>
      </section>
    </div>
  );
}
