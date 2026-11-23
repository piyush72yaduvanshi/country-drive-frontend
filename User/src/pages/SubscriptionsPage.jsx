import React from 'react';
import { Clock3, Route, ShieldCheck } from 'lucide-react';
import ActiveSubscriptionBanner from '../components/subscriptions/ActiveSubscriptionBanner';
import SubscriptionPlans from '../components/subscriptions/SubscriptionPlans';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSubscriptions } from '../hooks/useSubscriptions';

const benefits = [
  { icon: ShieldCheck, label: 'Lower deposit burden' },
  { icon: Clock3, label: 'Included rental hours' },
  { icon: Route, label: 'Savings on eligible trips' },
];

export default function SubscriptionsPage() {
  const { isAuthenticated, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const subscriptions = useSubscriptions({ isAuthenticated, openAuthModal, showToast });

  return (
    <main className="subscriptions-page">
      <section className="subscriptions-hero">
        <div className="section-inner subscriptions-hero-inner">
          <div className="subscriptions-hero-copy">
            <span className="subscriptions-kicker">CountryDrive memberships</span>
            <h1>Drive more often without paying the full trip cost every time</h1>
            <p>Choose a plan for included hours, eligible-trip discounts, and simpler repeat rentals.</p>
          </div>
          <aside className="membership-pass" aria-label="CountryDrive membership benefits">
            <div className="membership-pass-head"><span>Member pass</span><strong>CountryDrive Club</strong></div>
            <div className="membership-pass-route" aria-hidden="true"><span /><i /><span /></div>
            <ul>
              {benefits.map(({ icon: Icon, label }) => <li key={label}><Icon size={18} /><span>{label}</span></li>)}
            </ul>
            <small>Benefits depend on the selected plan</small>
          </aside>
        </div>
      </section>

      <section className="subscriptions-content section-inner">
        <ActiveSubscriptionBanner subscription={subscriptions.mySubscription} cancelling={subscriptions.cancelling} onCancel={subscriptions.cancel} />
        <div className="subscriptions-section-head">
          <div><span className="subscriptions-kicker">Choose your pass</span><h2>Plans for different driving routines</h2></div>
          <p>Compare what is included, then choose the plan that matches how often you rent.</p>
        </div>
        <SubscriptionPlans plans={subscriptions.plans} loading={subscriptions.loading} error={subscriptions.plansError} subscribingId={subscriptions.subscribingId} onSubscribe={subscriptions.subscribe} />
        <section className="subscriptions-note">
          <div><span className="subscriptions-kicker">Before you subscribe</span><h2>Plan benefits apply to eligible bookings</h2></div>
          <p>Review the included hours, distance, booking limits, and billing period shown on each plan before payment.</p>
        </section>
      </section>
    </main>
  );
}
