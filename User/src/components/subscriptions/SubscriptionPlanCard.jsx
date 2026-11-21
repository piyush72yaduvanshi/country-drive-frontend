import React from 'react';
import { Check } from 'lucide-react';

function getFeatures(plan) {
  if (Array.isArray(plan.features) && plan.features.length > 0) return plan.features;
  if (Array.isArray(plan.benefits) && plan.benefits.length > 0) return plan.benefits.map((benefit) => benefit.description).filter(Boolean);
  return [
    `${Number(plan.includedHours) || 0} Free Rental Hours Included`,
    `${Number(plan.includedKm) || 0} KM Included`,
    `${plan.maxBookings || 'Flexible'} Maximum Bookings`,
  ].filter((feature) => !feature.startsWith('0 '));
}

export default function SubscriptionPlanCard({ plan, processing, onSubscribe }) {
  const isPopular = plan.isPopular || plan.name?.toLowerCase().includes('gold');

  return (
    <div style={{ background: '#FFFFFF', borderRadius: '18px', border: isPopular ? '2px solid var(--orange-primary)' : '1px solid #E5E7EB', padding: '32px 24px', display: 'flex', flexDirection: 'column', position: 'relative', boxShadow: isPopular ? '0 12px 32px rgba(255, 122, 0, 0.12)' : '0 4px 16px rgba(0,0,0,0.04)' }}>
      {isPopular && <span style={{ position: 'absolute', top: '-13px', left: '50%', transform: 'translateX(-50%)', background: 'var(--orange-primary)', color: '#fff', padding: '4px 14px', borderRadius: '20px', fontSize: '11px', fontWeight: '800', letterSpacing: '0.05em', textTransform: 'uppercase' }}>MOST POPULAR</span>}
      <h3 style={{ fontSize: '20px', fontWeight: '800', margin: '0 0 8px 0', color: '#111827' }}>{plan.name}</h3>
      <p style={{ fontSize: '13px', color: '#6B7280', margin: '0 0 20px 0' }}>{plan.description || 'Choose a membership plan that fits your travel needs.'}</p>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '24px' }}>
        <span style={{ fontSize: '32px', fontWeight: '900', color: '#111827' }}>₹{plan.price}</span>
        <span style={{ fontSize: '14px', color: '#6B7280' }}>/ {plan.billingInterval?.toLowerCase() || `${plan.durationDays || 30} days`}</span>
      </div>
      <div style={{ borderTop: '1px solid #F3F4F6', paddingTop: '20px', marginBottom: '28px', flexGrow: 1 }}>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {getFeatures(plan).map((feature, index) => (
            <li key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13px', color: '#374151' }}>
              <div style={{ width: '18px', height: '18px', borderRadius: '50%', background: '#FFF8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '2px' }}><Check size={12} color="#FF7A00" /></div>
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>
      <button onClick={() => onSubscribe(plan)} disabled={processing} className="btn-app" style={{ width: '100%', justifyContent: 'center', background: isPopular ? 'var(--orange-primary)' : '#111827', border: 'none', borderRadius: '12px', padding: '13px', fontWeight: '700' }}>
        {processing ? 'Processing...' : 'Subscribe Now'}
      </button>
    </div>
  );
}
