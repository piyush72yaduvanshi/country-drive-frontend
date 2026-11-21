import React from 'react';
import { AlertCircle } from 'lucide-react';
import SubscriptionPlanCard from './SubscriptionPlanCard';

export default function SubscriptionPlans({ plans, loading, error, subscribingId, onSubscribe }) {
  return (
    <>
      {error && <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '16px', marginBottom: '24px', borderRadius: '12px', background: '#FEF2F2', color: '#B91C1C' }}><AlertCircle size={18} /><span>{error}</span></div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '28px', marginBottom: '50px' }}>
        {loading ? (
          <p style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#6B7280', padding: '32px' }}>Loading membership plans...</p>
        ) : error ? (
          <p style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#6B7280', padding: '32px' }}>Membership plans could not be loaded.</p>
        ) : plans.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '36px 20px', borderRadius: '18px', background: '#F9FAFB', color: '#4B5563' }}>
            <AlertCircle size={28} color="#FF7A00" style={{ margin: '0 auto 10px' }} />
            <h2 style={{ margin: '0 0 6px', color: '#111827', fontSize: '18px' }}>No plans available right now</h2>
            <p style={{ margin: 0, fontSize: '14px' }}>Please check back soon for CountryDrive memberships.</p>
          </div>
        ) : plans.map((plan) => <SubscriptionPlanCard key={plan.id} plan={plan} processing={subscribingId === plan.id} onSubscribe={onSubscribe} />)}
      </div>
    </>
  );
}
