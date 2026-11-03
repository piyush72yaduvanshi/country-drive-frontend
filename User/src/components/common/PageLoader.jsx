import React from 'react';

/**
 * Full-screen page loader shown during route-level data fetching.
 * Uses the brand orange color consistent with the design system.
 */
export default function PageLoader({ message = 'Loading...' }) {
  return (
    <div
      role="status"
      aria-label={message}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(248, 250, 252, 0.92)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '20px',
      }}
    >
      {/* Spinner ring */}
      <div
        style={{
          width: '52px',
          height: '52px',
          borderRadius: '50%',
          border: '4px solid #E2E8F0',
          borderTopColor: '#FF7A00',
          animation: 'cd-spin 0.75s linear infinite',
        }}
      />
      <p
        style={{
          margin: 0,
          fontSize: '15px',
          fontWeight: 600,
          color: '#475569',
          letterSpacing: '0.01em',
        }}
      >
        {message}
      </p>

      <style>{`
        @keyframes cd-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

/**
 * Inline section loader - for loading states inside a card/section.
 */
export function InlineLoader({ message = 'Loading...' }) {
  return (
    <div
      role="status"
      aria-label={message}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        padding: '48px 20px',
        color: '#64748B',
      }}
    >
      <div
        style={{
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          border: '3px solid #E2E8F0',
          borderTopColor: '#FF7A00',
          animation: 'cd-spin 0.75s linear infinite',
          flexShrink: 0,
        }}
      />
      <span style={{ fontSize: '14px', fontWeight: 500 }}>{message}</span>
      <style>{`@keyframes cd-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
