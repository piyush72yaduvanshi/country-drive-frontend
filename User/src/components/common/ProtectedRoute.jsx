import React from 'react';
import PageLoader from './PageLoader';
import { useAuth } from '../../context/AuthContext';
import { Lock, ShieldAlert, ArrowRight, Mail } from 'lucide-react';

export default function ProtectedRoute({ children, requiredRole = 'CUSTOMER' }) {
  const { isAuthenticated, isPendingVerification, user, loading, openAuthModal } = useAuth();

  if (loading) {
    return <PageLoader message="Checking your session..." inline />;
  }

  // Case 1: Completely unauthenticated (no user or token)
  if (!user) {
    return (
      <div style={{
        minHeight: '70vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '100px 20px 60px',
      }}>
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '24px',
          padding: '48px 32px',
          maxWidth: '520px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.07)',
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'rgba(255, 122, 0, 0.12)',
            color: '#FF7A00',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
          }}>
            <Lock size={32} />
          </div>

          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', marginBottom: '8px' }}>
            Authentication Required
          </h2>
          <p style={{ color: '#64748B', fontSize: '14px', lineHeight: 1.6, marginBottom: '28px' }}>
            You need to be signed in to access this page, manage reservations, verify driving documents, and start trips.
          </p>

          <button
            type="button"
            className="btn-app"
            onClick={() => openAuthModal('login')}
            style={{ width: '100%', justifyContent: 'center', fontSize: '15px', padding: '14px' }}
          >
            <span>Sign In or Register</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    );
  }

  // Case 2: Logged in but email is not verified (OTP bypass prevention)
  if (isPendingVerification || !user.emailVerifiedAt) {
    return (
      <div style={{
        minHeight: '70vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '100px 20px 60px',
      }}>
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #FED7AA',
          borderRadius: '24px',
          padding: '48px 32px',
          maxWidth: '540px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 20px 40px -15px rgba(255, 122, 0, 0.1)',
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: '#FFEDD5',
            color: '#EA580C',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
          }}>
            <ShieldAlert size={32} />
          </div>

          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', marginBottom: '8px' }}>
            Email Verification Required
          </h2>
          <p style={{ color: '#64748B', fontSize: '14px', lineHeight: 1.6, marginBottom: '16px' }}>
            Your account ({user.email || 'registered email'}) has not completed OTP verification.
            Verify your email to access your rentals and account.
          </p>

          <div style={{
            background: '#FFF7ED',
            border: '1px solid #FFEDD5',
            borderRadius: '12px',
            padding: '12px 16px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            textAlign: 'left',
          }}>
            <Mail size={24} color="#EA580C" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '13px', color: '#9A3412', fontWeight: 500 }}>
              A 6-digit OTP code will be sent to <strong>{user.email}</strong> to activate your verified customer status.
            </span>
          </div>

          <button
            type="button"
            className="btn-app"
            onClick={() => openAuthModal('verify-otp')}
            style={{ width: '100%', justifyContent: 'center', fontSize: '15px', padding: '14px' }}
          >
            <span>Verify Email with OTP</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    );
  }

  // Case 3: Fully authenticated and email-verified
  return children;
}
