import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart } from 'lucide-react';

export default function EmptyWishlist() {
  return (
    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '24px', padding: '60px 24px', textAlign: 'center', maxWidth: '540px', margin: '40px auto', boxShadow: '0 8px 30px rgba(0,0,0,0.04)' }}>
      <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
        <Heart size={36} />
      </div>
      <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>Your Wishlist is Empty</h2>
      <p style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.5, marginBottom: '24px' }}>
        Browse our diverse fleet of sanitized cars, SUVs, and bikes. Tap the heart icon on any vehicle card to save it here for later booking.
      </p>
      <Link to="/vehicles" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'var(--cd-action-orange)', color: '#ffffff', padding: '12px 28px', borderRadius: '12px', fontWeight: 700, textDecoration: 'none', boxShadow: '0 4px 14px rgba(255, 122, 0, 0.35)' }}>
        <span>Browse All Vehicles</span>
        <ArrowRight size={18} />
      </Link>
    </div>
  );
}
