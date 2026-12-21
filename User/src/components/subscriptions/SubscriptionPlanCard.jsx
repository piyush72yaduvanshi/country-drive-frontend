import React from 'react';
import { ArrowRight, Check } from 'lucide-react';

function getFeatures(plan) {
  if (Array.isArray(plan.features) && plan.features.length > 0) return plan.features;
  if (Array.isArray(plan.benefits) && plan.benefits.length > 0) return plan.benefits.map((benefit) => benefit.description).filter(Boolean);
  return [`${Number(plan.includedHours) || 0} rental hours included`, `${Number(plan.includedKm) || 0} km included`, `${plan.maxBookings || 'Flexible'} booking limit`].filter((feature) => !feature.startsWith('0 '));
}

export default function SubscriptionPlanCard({ plan, processing, onSubscribe }) {
  const isRecommended = plan.isPopular || plan.name?.toLowerCase().includes('gold');
  const interval = plan.billingInterval?.toLowerCase() || `${plan.durationDays || 30} days`;
  return (
    <article className={`subscription-plan-card${isRecommended ? ' is-recommended' : ''}`}>
      <div className="subscription-plan-topline"><span>{isRecommended ? 'Recommended for regular drivers' : 'Membership plan'}</span><span>{interval}</span></div>
      <h3>{plan.name}</h3>
      <p className="subscription-plan-description">{plan.description || 'A membership plan for repeat CountryDrive rentals.'}</p>
      <div className="subscription-plan-price"><strong>₹{Number(plan.price).toLocaleString('en-IN')}</strong><span>/ {interval}</span></div>
      <ul className="subscription-plan-features">
        {getFeatures(plan).map((feature, index) => <li key={`${feature}-${index}`}><span className="subscription-check"><Check size={14} /></span><span>{feature}</span></li>)}
      </ul>
      {(Number(plan.includedHours) > 0 || Number(plan.includedKm) > 0) && (
        <p className="cd-membership-note">Included rental hours and kilometres are currently unavailable for redemption.</p>
      )}
      <button type="button" onClick={() => onSubscribe(plan)} disabled={processing} className="subscription-plan-action"><span>{processing ? 'Opening payment…' : 'Choose this plan'}</span>{!processing && <ArrowRight size={17} />}</button>
    </article>
  );
}
