import React from 'react';
import ActiveSubscriptionBanner from '../components/subscriptions/ActiveSubscriptionBanner';
import SubscriptionPlans from '../components/subscriptions/SubscriptionPlans';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSubscriptions } from '../hooks/useSubscriptions';

export default function SubscriptionsPage() {
  const { isAuthenticated, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const subscriptions = useSubscriptions({ isAuthenticated, openAuthModal, showToast });

  return (
    <div className="subscriptions-page">
      <section className="subscriptions-content section-inner">
        <header className="info-page-header cd-info-hero">
          <div className="cd-info-copy">
            <h1 className="info-page-display-title">Membership Plans</h1>
            <p>Compare prices, included rental hours, and savings on eligible trips.</p>
          </div>
          <img className="cd-info-art" src="/countrydrive-art/membership.webp" alt="" decoding="async" />
        </header>
        <ActiveSubscriptionBanner subscription={subscriptions.mySubscription} cancelling={subscriptions.cancelling} onCancel={subscriptions.cancel} />
        <SubscriptionPlans plans={subscriptions.plans} loading={subscriptions.loading} error={subscriptions.plansError} subscribingId={subscriptions.subscribingId} onSubscribe={subscriptions.subscribe} />
      </section>
    </div>
  );
}
