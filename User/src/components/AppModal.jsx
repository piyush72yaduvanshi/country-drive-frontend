import React, { useState } from 'react';
import { X, Smartphone, Bell, CheckCircle2, Apple, PlayCircle, ShieldCheck, Zap, Navigation } from 'lucide-react';
import { LOGO_PATH, SITE_NAME } from '../data/mockData';
import { useToast } from '../context/ToastContext';

export default function AppModal({ onClose }) {
  const { showToast } = useToast();
  const [contact, setContact] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleNotifyMe = (e) => {
    e.preventDefault();
    if (!contact.trim()) {
      showToast('Please enter your mobile number or email address', 'error');
      return;
    }

    try {
      const existing = JSON.parse(localStorage.getItem('app_launch_subscribers') || '[]');
      if (!existing.includes(contact.trim())) {
        existing.push(contact.trim());
        localStorage.setItem('app_launch_subscribers', JSON.stringify(existing));
      }
    } catch {
      // fallback
    }

    setSubmitted(true);
    showToast('🎉 You are on the VIP early access list! We will notify you the instant the app goes live.', 'success');
  };

  const handleStoreClick = (platform) => {
    showToast(`🚀 Country Drive on ${platform} is coming soon! Stay tuned.`, 'info');
  };

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="modal-container cd-app-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '560px',
          padding: '0',
          overflow: 'hidden',
          borderRadius: '24px',
          boxShadow: '0 25px 60px -15px rgba(0,0,0,0.3)',
          background: '#ffffff',
          position: 'relative',
        }}
      >
        {/* Top Gradient Banner Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
            padding: '28px 24px 24px',
            position: 'relative',
            color: '#ffffff',
            textAlign: 'center',
          }}
        >
          <button
            onClick={onClose}
            aria-label="Close dialog"
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.1)',
              border: 'none',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            <X size={18} />
          </button>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255, 122, 0, 0.2)', border: '1px solid rgba(255, 122, 0, 0.4)', borderRadius: '999px', padding: '4px 12px', marginBottom: '12px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#FF7A00', display: 'inline-block' }}></span>
            <span style={{ fontSize: '11px', fontWeight: '700', color: '#FFA048', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
              Coming Soon • Android &amp; iOS
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '8px' }}>
            <img src={LOGO_PATH} alt={SITE_NAME} style={{ width: '32px', height: '32px', objectFit: 'contain' }} />
            <h2 style={{ fontSize: '22px', fontWeight: '800', margin: 0, color: '#FFFFFF', letterSpacing: '-0.3px' }}>
              Country <span style={{ color: '#FF7A00' }}>Drive App</span>
            </h2>
          </div>

          <p style={{ margin: '0 auto', fontSize: '13px', color: '#94A3B8', maxWidth: '420px', lineHeight: '1.5' }}>
            Experience seamless self-drive car rentals on the go. Faster bookings, keyless unlock, and live GPS trip tracking right from your pocket.
          </p>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '24px' }}>
          {/* Feature Highlights Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '20px' }}>
            <div style={{ background: '#F8FAFC', borderRadius: '14px', padding: '12px 10px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
              <Zap size={20} color="#FF7A00" style={{ margin: '0 auto 6px' }} />
              <strong style={{ display: 'block', fontSize: '11px', color: '#0F172A', fontWeight: '700' }}>1-Tap Booking</strong>
              <span style={{ fontSize: '10px', color: '#64748B' }}>Reserve in seconds</span>
            </div>
            <div style={{ background: '#F8FAFC', borderRadius: '14px', padding: '12px 10px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
              <Navigation size={20} color="#FF7A00" style={{ margin: '0 auto 6px' }} />
              <strong style={{ display: 'block', fontSize: '11px', color: '#0F172A', fontWeight: '700' }}>Live Tracking</strong>
              <span style={{ fontSize: '10px', color: '#64748B' }}>Real-time GPS trip log</span>
            </div>
            <div style={{ background: '#F8FAFC', borderRadius: '14px', padding: '12px 10px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
              <ShieldCheck size={20} color="#FF7A00" style={{ margin: '0 auto 6px' }} />
              <strong style={{ display: 'block', fontSize: '11px', color: '#0F172A', fontWeight: '700' }}>Instant KYC</strong>
              <span style={{ fontSize: '10px', color: '#64748B' }}>Paperless approval</span>
            </div>
          </div>

          {/* Store Buttons */}
          <div style={{ marginBottom: '20px' }}>
            <span style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px', textAlign: 'center' }}>
              Download Platforms
            </span>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                type="button"
                onClick={() => handleStoreClick('Google Play Store')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  background: '#0F172A',
                  color: '#ffffff',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <PlayCircle size={24} color="#00D26A" style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: 'block', fontSize: '9px', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.4px' }}>GET IT ON</span>
                  <strong style={{ display: 'block', fontSize: '12px', color: '#FFFFFF', fontWeight: '700' }}>Google Play</strong>
                </div>
                <span style={{ fontSize: '9px', background: 'rgba(255, 122, 0, 0.25)', color: '#FFA048', border: '1px solid rgba(255, 122, 0, 0.4)', padding: '2px 6px', borderRadius: '6px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                  Soon
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleStoreClick('Apple App Store')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  background: '#0F172A',
                  color: '#ffffff',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <Apple size={24} color="#FFFFFF" style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: 'block', fontSize: '9px', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.4px' }}>DOWNLOAD ON</span>
                  <strong style={{ display: 'block', fontSize: '12px', color: '#FFFFFF', fontWeight: '700' }}>App Store</strong>
                </div>
                <span style={{ fontSize: '9px', background: 'rgba(255, 122, 0, 0.25)', color: '#FFA048', border: '1px solid rgba(255, 122, 0, 0.4)', padding: '2px 6px', borderRadius: '6px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                  Soon
                </span>
              </button>
            </div>
          </div>

          {/* Early Access Notification Signup */}
          <div style={{ background: '#FFF7ED', border: '1px solid #FFEDD5', borderRadius: '16px', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <Bell size={16} color="#FF7A00" />
              <strong style={{ fontSize: '13px', color: '#9A3412', fontWeight: '700' }}>Get Notified When App Launches</strong>
            </div>
            <p style={{ margin: '0 0 12px 0', fontSize: '11.5px', color: '#7C2D12', lineHeight: '1.4' }}>
              Be among the first to get exclusive early-bird discounts and launch offers.
            </p>

            {submitted ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#16A34A', fontSize: '12px', fontWeight: '600' }}>
                <CheckCircle2 size={16} />
                <span>You're on the early access list! We'll alert you at launch.</span>
              </div>
            ) : (
              <form onSubmit={handleNotifyMe} style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  placeholder="Mobile number or email..."
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '10px',
                    border: '1px solid #FED7AA',
                    background: '#FFFFFF',
                    fontSize: '12px',
                    color: '#1E293B',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'var(--cd-action-orange)',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 2px 6px rgba(255, 122, 0, 0.3)',
                  }}
                >
                  Notify Me
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
