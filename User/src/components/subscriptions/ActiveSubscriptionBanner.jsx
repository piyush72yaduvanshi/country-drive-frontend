import React from 'react';
import { Clock3, ShieldCheck } from 'lucide-react';

export default function ActiveSubscriptionBanner({ subscription, cancelling, onCancel }) {
  if (!subscription) return null;
  const expiry = subscription.currentPeriodEnd || subscription.endsAt;
  return (
    <section className="active-subscription-card">
      <div className="active-subscription-status"><span /> Active membership</div>
      <div className="active-subscription-main">
        <div>
          <h2>{subscription.plan?.name || 'CountryDrive membership'}</h2>
          <div className="active-subscription-meta"><span><Clock3 size={16} />Valid until {expiry ? new Date(expiry).toLocaleDateString('en-IN') : 'cancelled'}</span><span><ShieldCheck size={16} />Plan benefits are active</span></div>
        </div>
        <button type="button" onClick={onCancel} disabled={cancelling} className="subscription-cancel-action">{cancelling ? 'Cancelling…' : 'Cancel membership'}</button>
      </div>
    </section>
  );
}
