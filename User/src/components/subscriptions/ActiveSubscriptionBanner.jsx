import React from 'react';
import { Clock, ShieldCheck, Sparkles } from 'lucide-react';

export default function ActiveSubscriptionBanner({ subscription, cancelling, onCancel }) {
  if (!subscription) return null;
  const expiry = subscription.currentPeriodEnd || subscription.endsAt;

  return (
    <div style={{ background: 'linear-gradient(135deg, #111827 0%, #1F2937 100%)', color: '#FFFFFF', borderRadius: '16px', padding: '24px 28px', marginBottom: '40px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '20px' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <Sparkles size={20} color="#FF7A00" />
          <span style={{ fontSize: '13px', fontWeight: '700', letterSpacing: '0.05em', color: '#FF7A00', textTransform: 'uppercase' }}>Active Member</span>
        </div>
        <h2 style={{ fontSize: '22px', fontWeight: '800', margin: '0 0 6px 0', color: '#fff' }}>{subscription.plan?.name || 'Active Membership'}</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '13px', color: '#D1D5DB' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Clock size={14} color="#FF7A00" />Expires: {expiry ? new Date(expiry).toLocaleDateString() : 'Active'}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><ShieldCheck size={14} color="#10B981" />Zero Security Deposit Active</span>
        </div>
      </div>
      <button onClick={onCancel} disabled={cancelling} style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#EF4444', padding: '10px 18px', borderRadius: '10px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
        {cancelling ? 'Cancelling...' : 'Cancel Membership'}
      </button>
    </div>
  );
}
