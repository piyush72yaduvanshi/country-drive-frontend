import React from 'react';
import { Clock3 } from 'lucide-react';
import { getMembershipStatus } from '../../services/subscriptionService';

export default function ActiveSubscriptionBanner({ subscription, cancelling, onCancel }) {
  if (!subscription) return null;
  const status = getMembershipStatus(subscription);
  const expiry = subscription.currentPeriodEnd || subscription.endsAt;
  const active = status === 'ACTIVE';
  const label = active ? 'Active membership' : status === 'EXPIRED' ? 'Membership expired' : status === 'PENDING' ? 'Payment pending' : 'Previous membership';

  return (
    <section className="active-subscription-card">
      <div className={`active-subscription-status ${active ? '' : 'inactive'}`}><span />{label}</div>
      <div className="active-subscription-main">
        <div>
          <h2>{subscription.plan?.name || 'CountryDrive membership'}</h2>
          <div className="active-subscription-meta">
            {expiry && <span><Clock3 size={16} />{status === 'EXPIRED' ? 'Ended' : 'Valid until'} {new Date(expiry).toLocaleDateString('en-IN')}</span>}
            {status === 'EXPIRED' && <span>Browse plans below to renew.</span>}
          </div>
        </div>
        {active && <button type="button" onClick={onCancel} disabled={cancelling} className="subscription-cancel-action">{cancelling ? 'Cancelling...' : 'Cancel membership'}</button>}
      </div>
    </section>
  );
}
