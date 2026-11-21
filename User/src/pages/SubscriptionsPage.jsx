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
    <div className="how-it-works-page">
      <div className="section-inner">
        <div className="info-page-header">
          <span className="hero-eyebrow" style={{ color: 'var(--orange-primary)' }}>MEMBERSHIP PRIVILEGES</span>
          <h1>CountryDrive Subscriptions</h1>
          <p>Unlock zero security deposits, included free hours, and exclusive discounts on every ride.</p>
        </div>

        <ActiveSubscriptionBanner
          subscription={subscriptions.mySubscription}
          cancelling={subscriptions.cancelling}
          onCancel={subscriptions.cancel}
        />
        <SubscriptionPlans
          plans={subscriptions.plans}
          loading={subscriptions.loading}
          error={subscriptions.plansError}
          subscribingId={subscriptions.subscribingId}
          onSubscribe={subscriptions.subscribe}
        />

        <div className="info-cta-box" style={{ marginTop: '20px' }}>
          <h2>Why Join the CountryDrive Club?</h2>
          <p>Never worry about blocked deposit funds again. Simply pick up any car or scooter, drive, and drop off.</p>
        </div>
      </div>
    </div>
  );
}
