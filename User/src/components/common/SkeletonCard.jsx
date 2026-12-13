import React from 'react';

/**
 * Reusable skeleton shimmer style injected once via a style tag.
 * Uses CSS animation - no external dependency needed.
 */
const SKELETON_STYLE = `
@keyframes cd-shimmer {
  0%   { background-position: -600px 0; }
  100% { background-position: 600px 0; }
}
.cd-skeleton {
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 600px 100%;
  animation: cd-shimmer 1.4s infinite linear;
  border-radius: 8px;
}
`;

function injectStyle() {
  if (typeof document !== 'undefined' && !document.getElementById('cd-skeleton-style')) {
    const el = document.createElement('style');
    el.id = 'cd-skeleton-style';
    el.textContent = SKELETON_STYLE;
    document.head.appendChild(el);
  }
}
injectStyle();

/* ─── Vehicle Card Skeleton ─────────────────────────────────────────────── */
export function VehicleCardSkeleton() {
  return (
    <article className="vehicle-card-v2" aria-hidden="true" style={{ overflow: 'hidden' }}>
      {/* Badge row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div className="cd-skeleton" style={{ width: '60px', height: '22px', borderRadius: '12px' }} />
        <div className="cd-skeleton" style={{ width: '70px', height: '22px', borderRadius: '12px' }} />
      </div>

      {/* Image */}
      <div className="cd-skeleton" style={{ width: '100%', height: '160px', borderRadius: '12px', marginBottom: '14px' }} />

      {/* Type + Price */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <div className="cd-skeleton" style={{ width: '60px', height: '18px' }} />
        <div className="cd-skeleton" style={{ width: '80px', height: '18px' }} />
      </div>

      {/* Title */}
      <div className="cd-skeleton" style={{ width: '75%', height: '22px', marginBottom: '12px' }} />

      {/* Specs row */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <div className="cd-skeleton" style={{ width: '70px', height: '28px', borderRadius: '8px' }} />
        <div className="cd-skeleton" style={{ width: '80px', height: '28px', borderRadius: '8px' }} />
        <div className="cd-skeleton" style={{ width: '65px', height: '28px', borderRadius: '8px' }} />
      </div>

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <div className="cd-skeleton" style={{ flex: 1, height: '38px', borderRadius: '10px' }} />
        <div className="cd-skeleton" style={{ flex: 1, height: '38px', borderRadius: '10px' }} />
      </div>
    </article>
  );
}

/* ─── Booking List Row Skeleton ─────────────────────────────────────────── */
export function BookingRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      style={{
        background: '#FFF',
        border: '1px solid #E2E8F0',
        borderRadius: '16px',
        padding: '20px',
        display: 'flex',
        gap: '16px',
        alignItems: 'center',
      }}
    >
      {/* Image */}
      <div className="cd-skeleton" style={{ width: 'clamp(56px, 17vw, 100px)', height: '70px', borderRadius: '10px', flexShrink: 0 }} />

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div className="cd-skeleton" style={{ width: 'min(120px, 100%)', height: '14px', borderRadius: '6px' }} />
        <div className="cd-skeleton" style={{ width: '60%', height: '20px', borderRadius: '6px' }} />
        <div className="cd-skeleton" style={{ width: '80%', height: '14px', borderRadius: '6px' }} />
        <div className="cd-skeleton" style={{ width: '40%', height: '14px', borderRadius: '6px' }} />
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
        <div className="cd-skeleton" style={{ width: 'clamp(58px, 17vw, 100px)', height: '36px', borderRadius: '10px' }} />
        <div className="cd-skeleton" style={{ width: 'clamp(58px, 17vw, 100px)', height: '36px', borderRadius: '10px' }} />
      </div>
    </div>
  );
}

/* ─── Vehicle Detail Hero Skeleton ──────────────────────────────────────── */
export function VehicleDetailSkeleton() {
  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px 16px' }} aria-hidden="true">
      {/* Back link */}
      <div className="cd-skeleton" style={{ width: '120px', height: '18px', marginBottom: '24px' }} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '32px' }}>
        <div>
          {/* Hero image */}
          <div className="cd-skeleton" style={{ width: '100%', height: '340px', borderRadius: '20px', marginBottom: '24px' }} />

          {/* Thumbnails */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '28px' }}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="cd-skeleton" style={{ width: '80px', height: '60px', borderRadius: '10px' }} />
            ))}
          </div>

          {/* Title */}
          <div className="cd-skeleton" style={{ width: '55%', height: '36px', marginBottom: '12px' }} />
          <div className="cd-skeleton" style={{ width: '80%', height: '18px', marginBottom: '24px' }} />

          {/* Specs */}
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '24px' }}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="cd-skeleton" style={{ width: '100px', height: '40px', borderRadius: '10px' }} />
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div>
          <div className="cd-skeleton" style={{ width: '100%', height: '360px', borderRadius: '20px' }} />
        </div>
      </div>
    </div>
  );
}

/* ─── Generic line skeletons for any list ────────────────────────────────── */
export function TextLineSkeleton({ width = '100%', height = '16px', style = {} }) {
  return <div className="cd-skeleton" style={{ width, height, borderRadius: '6px', ...style }} />;
}
