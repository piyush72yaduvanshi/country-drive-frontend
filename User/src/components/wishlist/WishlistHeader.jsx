import React from 'react';
import { Heart, Trash2 } from 'lucide-react';

export default function WishlistHeader({ count, onClear }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px', marginBottom: '32px' }}>
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#fee2e2', color: '#dc2626', padding: '6px 14px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 600, marginBottom: '12px' }}>
          <Heart size={16} fill="#dc2626" />
          <span>Saved Collection</span>
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>My Shortlisted Fleet</h1>
        <p style={{ color: '#64748b', fontSize: '1rem', margin: 0 }}>
          Quickly compare and book vehicles you have saved for your upcoming journeys.
        </p>
      </div>

      {count > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600 }}>
            {count} {count === 1 ? 'vehicle' : 'vehicles'} saved
          </span>
          <button type="button" onClick={onClear} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', color: '#64748b', padding: '8px 16px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Trash2 size={14} />
            <span>Clear All</span>
          </button>
        </div>
      )}
    </div>
  );
}
