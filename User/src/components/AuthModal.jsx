import React, { useState, useEffect } from 'react';
import { X, Smartphone, ArrowRight, Lock, User, CheckCircle2, RotateCw, AlertTriangle, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { LOGO_PATH } from '../data/mockData';

export default function AuthModal({ onClose }) {
  const { login, register, refreshUser, authModalMode, isPendingVerification, user } = useAuth();
  const { showToast } = useToast();

  const sanitizeMode = (m) => {
    if (m === 'verify-otp' || isPendingVerification) return 'verify-otp';
    if (typeof m === 'string' && ['login', 'register', 'verify-otp', 'forgot'].includes(m)) {
      return m;
    }
    return 'login';
  };

  const [mode, setMode] = useState(() => sanitizeMode(authModalMode));

  const [phone, setPhone] = useState(() => {
    if (user?.phone) return user.phone.replace('+91', '');
    return '';
  });
  const [password, setPassword] = useState('');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [visiblePasswordMode, setVisiblePasswordMode] = useState(null);
  const showPassword = visiblePasswordMode === mode;

  useEffect(() => {
    setVisiblePasswordMode(null);
  }, [mode]);
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  // Sync mode if authModalMode or isPendingVerification changes
  useEffect(() => {
    const valid = sanitizeMode(authModalMode);
    setMode(valid);
    if (valid === 'verify-otp' && user?.email) {
      setEmail(user.email);
    }
  }, [authModalMode, isPendingVerification, user]);

  // Resend countdown timer effect
  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendTimer]);

  const getCleanedPhone = (value = phone) => {
    const raw = value.replace(/\D/g, '');
    if (raw.length < 10) return null;
    return raw.startsWith('91') && raw.length > 10
      ? `+${raw}`
      : `+91${raw.slice(-10)}`;
  };

  const handleSendOtp = async (targetEmail) => {
    setSubmitting(true);
    setErrorMessage('');
    try {
      const result = mode === 'forgot'
        ? await authService.forgotPassword(targetEmail)
        : await authService.sendEmailVerification(targetEmail);
      if (result?.deliveryMode === 'console') {
        throw new Error('Email delivery is unavailable. Please contact support.');
      }
      setResendTimer(60);
      setOtp('');
      if (mode === 'forgot') setResetOtpSent(true);
      showToast('Check your email for the verification code.', 'info');
    } catch {
      setErrorMessage('Could not send the email code. Please try again or contact support.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || submitting) return;
    await handleSendOtp(mode === 'verify-otp' ? user?.email || email : email.trim());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const identifier = loginIdentifier.trim();
    const targetEmail = mode === 'login' ? identifier : mode === 'verify-otp' ? user?.email || email : email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setErrorMessage('Please enter a valid email address');
      return;
    }
    const fullPhone = getCleanedPhone();
    if (mode === 'register' && !fullPhone) {
      setErrorMessage('Please enter a valid 10-digit mobile number');
      return;
    }

    try {
      setSubmitting(true);

      if (mode === 'login') {
        const loginRes = await login({ email: identifier.toLowerCase(), password });
        const loggedInUser = loginRes.user || loginRes;

        if (!loggedInUser.emailVerifiedAt) {
          setEmail(loggedInUser.email || targetEmail);
          setOtp('');
          setMode('verify-otp');
          setResendTimer(60);
          return;
        }

        showToast('Welcome back to Country Drive!', 'success');
        onClose();
      } else if (mode === 'register') {
        const result = await register({ phone: fullPhone, email: targetEmail, password, name, role: 'CUSTOMER' });
        const registeredEmail = result.user?.email || targetEmail;
        setEmail(registeredEmail);
        setMode('verify-otp');
        await handleSendOtp(registeredEmail);
      } else if (mode === 'verify-otp') {
        if (!/^\d{6}$/.test(otp)) {
          setErrorMessage('Please enter the complete 6-digit verification code');
          return;
        }
        await authService.verifyEmail(targetEmail, otp);
        const verifiedUser = await refreshUser();
        if (!verifiedUser?.emailVerifiedAt) throw new Error('Email verification is not complete.');
        showToast('Email verified successfully! Welcome aboard.', 'success');
        onClose();
      } else if (mode === 'forgot') {
        if (!resetOtpSent) {
          await handleSendOtp(targetEmail);
        } else {
          if (!otp || otp.length !== 6) {
            setErrorMessage('Please enter the complete 6-digit OTP code');
            return;
          }
          await authService.resetPassword({
            email: targetEmail,
            otp,
            newPassword: password,
          });
          showToast('Password reset successfully! You can now log in.', 'success');
          setMode('login');
          setResetOtpSent(false);
          setResendTimer(0);
          setPassword('');
          setOtp('');
        }
      }
    } catch (err) {
      setErrorMessage(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container auth-modal-container cd-auth-layout" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close dialog">
          <X size={20} />
        </button>

        <div className="cd-auth-visual" aria-hidden="true">
          <img className="cd-auth-art" src="/countrydrive-art/auth.webp" alt="" />
        </div>
        <div className="cd-auth-panel">
        <div className="auth-brand-head">
          <img src={LOGO_PATH} alt="Country Drive" className="auth-logo-img" />
          <h2 className="auth-title">
            {mode === 'login'
              ? 'Sign in to Country Drive'
              : mode === 'register'
              ? 'Create Your Account'
              : mode === 'verify-otp'
              ? 'Verify Your Email Address'
              : mode === 'forgot'
              ? 'Reset Your Password'
              : 'Sign in to Country Drive'}
          </h2>
          <p className="auth-subtitle">
            {mode === 'login'
              ? 'Access your active rentals, reservations & digital vehicle keys'
              : mode === 'register'
              ? 'Join thousands of riders enjoying self-drive freedom'
              : mode === 'verify-otp'
              ? 'Enter the 6-digit OTP sent to your email for account verification'
              : mode === 'forgot'
              ? 'Enter your email address to receive a one-time reset code'
              : 'Access your active rentals, reservations & digital vehicle keys'}
          </p>
        </div>

        {errorMessage && (
          <div className="auth-error-banner">
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{errorMessage}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="auth-input-group">
              <label>
                <User size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                Full Legal Name
              </label>
              <div className="phone-input-wrap">
                <input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          {mode === 'login' && (
            <div className="auth-input-group">
              <label htmlFor="auth-login-identifier">Email address</label>
              <div className="phone-input-wrap">
                <input id="auth-login-identifier" type="email" autoComplete="username" maxLength={320} value={loginIdentifier} onChange={(e) => setLoginIdentifier(e.target.value)} required />
              </div>
            </div>
          )}

          {(mode === 'register' || mode === 'forgot') && (
            <div className="auth-input-group">
              <label htmlFor="auth-register-email">Email address</label>
              <div className="phone-input-wrap">
                <input id="auth-register-email" type="email" required autoComplete="email" maxLength={320} value={email} readOnly={mode === 'forgot' && resetOtpSent} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div className="auth-input-group">
              <label>
                <Smartphone size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                Mobile Number
              </label>
              <div className="phone-input-wrap">
                <span className="country-code">+91</span>
                <input
                  type="tel"
                  maxLength={10}
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  required
                />
              </div>
            </div>
          )}

          {mode === 'verify-otp' && (
            <>
              <div style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '10px',
                padding: '12px 14px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <div>
                  <span style={{ fontSize: '11px', color: '#64748B', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Verifying Email
                  </span>
                  <strong style={{ fontSize: '15px', color: '#0F172A' }}>
                    {user?.email || email}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => { setMode('login'); setErrorMessage(''); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#FF7A00',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Change
                </button>
              </div>

              <div className="auth-input-group">
                <label>
                  <CheckCircle2 size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                  6-Digit OTP Verification Code
                </label>
                <div className="phone-input-wrap">
                  <input
                    type="text"
                    maxLength={6}
                    inputMode="numeric" autoComplete="one-time-code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    style={{ letterSpacing: '0.25em', fontSize: '18px', fontWeight: '700' }}
                    autoFocus
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', marginBottom: '14px' }}>
                <span style={{ fontSize: '12px', color: '#64748B' }}>
                  Didn't receive the email?
                </span>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendTimer > 0 || submitting}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: resendTimer > 0 ? '#94A3B8' : '#FF7A00',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: resendTimer > 0 ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <RotateCw size={12} className={resendTimer > 0 ? '' : 'spin-on-hover'} />
                  <span>{resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}</span>
                </button>
              </div>
            </>
          )}

          {mode === 'forgot' && resetOtpSent && (
            <div className="auth-input-group">
              <label>
                <CheckCircle2 size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                6-Digit Verification OTP
              </label>
              <div className="phone-input-wrap">
                <input
                  type="text"
                  maxLength={6}
                  inputMode="numeric" autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  required
                />
              </div>
            </div>
          )}

          {mode === 'forgot' && resetOtpSent && (
            <button type="button" className="auth-switch-link" onClick={handleResendOtp} disabled={submitting || resendTimer > 0}>
              {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend reset code'}
            </button>
          )}

          {((mode === 'login' || mode === 'register') || (mode === 'forgot' && resetOtpSent)) && (
            <div className="auth-input-group">
              <label>
                <Lock size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                {mode === 'forgot' ? 'New Password (min 8 characters)' : 'Password (min 8 characters)'}
              </label>
              <div className="phone-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setVisiblePasswordMode(showPassword ? null : mode)}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            </div>
          )}

          <button type="submit" className="auth-btn" disabled={submitting}>
            <span>
              {submitting
                ? 'Processing...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account & Send OTP'
                : mode === 'verify-otp'
                ? 'Verify & Complete Activation'
                : mode === 'forgot'
                ? (!resetOtpSent ? 'Send Reset OTP' : 'Reset Password & Continue')
                : 'Sign In'}
            </span>
            <ArrowRight size={18} />
          </button>

          {mode === 'login' && (
            <div style={{ textAlign: 'center', marginTop: '10px' }}>
              <button
                type="button"
                className="auth-switch-link"
                style={{ fontSize: '12px', color: '#6B7280' }}
                onClick={() => { setMode('forgot'); setEmail(loginIdentifier); setOtp(''); setResendTimer(0); setResetOtpSent(false); setErrorMessage(''); }}
              >
                Forgot your password?
              </button>
            </div>
          )}


          <div className="auth-switch-mode">
            {mode === 'login' ? (
              <span>
                Don't have an account yet?{' '}
                <button type="button" className="auth-switch-link" onClick={() => { setMode('register'); setErrorMessage(''); }}>
                  Register here
                </button>
              </span>
            ) : mode === 'register' ? (
              <span>
                Already have an account?{' '}
                <button type="button" className="auth-switch-link" onClick={() => { setMode('login'); setErrorMessage(''); }}>
                  Sign in
                </button>
              </span>
            ) : mode === 'verify-otp' ? (
              <span>
                Want to sign in with password?{' '}
                <button type="button" className="auth-switch-link" onClick={() => { setMode('login'); setErrorMessage(''); }}>
                  Back to Sign In
                </button>
              </span>
            ) : (
              <span>
                Remembered your password?{' '}
                <button type="button" className="auth-switch-link" onClick={() => { setMode('login'); setErrorMessage(''); }}>
                  Back to Sign In
                </button>
              </span>
            )}
          </div>

          <p className="auth-terms">
            By signing in or registering, you agree to Country Drive's Terms of Service, Privacy Policy &amp; Motor Vehicles Act Self-Drive Regulations.
          </p>
        </form>
        </div>
      </div>
    </div>
  );
}
