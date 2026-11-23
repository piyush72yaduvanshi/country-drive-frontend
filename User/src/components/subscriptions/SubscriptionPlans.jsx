import React from 'react';
import { AlertCircle } from 'lucide-react';
import SubscriptionPlanCard from './SubscriptionPlanCard';

export default function SubscriptionPlans({ plans, loading, error, subscribingId, onSubscribe }) {
  if (loading) return <div className="subscription-state" aria-live="polite">Loading membership plans…</div>;
  if (error) return <div className="subscription-state subscription-state-error" role="alert"><AlertCircle size={20} /><span>{error}</span></div>;
  if (plans.length === 0) {
    return <div className="subscription-state"><AlertCircle size={22} /><div><strong>No plans available right now</strong><span>Please check back soon for CountryDrive memberships.</span></div></div>;
  }
  return <div className="subscription-plans-grid">{plans.map((plan) => <SubscriptionPlanCard key={plan.id} plan={plan} processing={subscribingId === plan.id} onSubscribe={onSubscribe} />)}</div>;
}
