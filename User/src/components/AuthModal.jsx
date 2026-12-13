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
  const [email, setEmail] = useState('');
  const [visiblePasswordMode, setVisiblePasswordMode] = useState(null);
  const showPassword = visiblePasswordMode === mode;

  useEffect(() => {
    setVisiblePasswordMode(null);
  }, [mode]);
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [debugOtp, setDebugOtp] = useState(null);
  const [resendTimer, setResendTimer] = useState(0);

  // Sync mode if authModalMode or isPendingVerification changes
  useEffect(() => {
    const valid = sanitizeMode(authModalMode);
    setMode(valid);
    if ((valid === 'verify-otp' || isPendingVerification) && user?.phone) {
      setPhone(user.phone.replace('+91', ''));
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

  const handleSendOtp = async (phoneToVerify) => {
    try {
      setSubmitting(true);
      const res = await authService.sendOtp(phoneToVerify);
      if (res?.debugOtp) {
        setDebugOtp(res.debugOtp);
      }
      setResendTimer(60);
      showToast(`Verification OTP sent to ${phoneToVerify}`, 'info');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to dispatch verification OTP');
      showToast(err.message || 'Failed to send OTP', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0) return;
    const fullPhone = getCleanedPhone();
    if (!fullPhone) {
      setErrorMessage('Please enter a valid 10-digit mobile number');
      return;
    }
    await handleSendOtp(fullPhone);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const identifier = loginIdentifier.trim();
    const emailLogin = mode === 'login' && /[^\d+()\s-]/.test(identifier);
    if (emailLogin && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
      setErrorMessage('Please enter a valid email address');
      return;
    }
    const fullPhone = emailLogin ? null : getCleanedPhone(mode === 'login' ? identifier : phone);
    if (!emailLogin && !fullPhone) {
      setErrorMessage(mode === 'login' ? 'Enter a valid email address or mobile number' : 'Please enter a valid 10-digit mobile number');
      return;
    }

    try {
      setSubmitting(true);

      if (mode === 'login') {
        const loginRes = await login(emailLogin ? { email: identifier, password } : { phone: fullPhone, password });
        const loggedInUser = loginRes.user || loginRes;

        // Strict verification enforcement: Check if user requires OTP verification
        if (!loggedInUser.isPhoneVerified) {
          const verificationPhone = loggedInUser.phone || fullPhone;
          if (!verificationPhone) {
            setErrorMessage('A mobile number is required to verify this account.');
            return;
          }
          setPhone(verificationPhone.replace(/^\+91/, ''));
          showToast('Account phone number is not yet verified. Please enter the OTP to activate your account.', 'warning');
          setMode('verify-otp');
          await handleSendOtp(verificationPhone);
          return;
        }

        showToast('Welcome back to Country Drive!', 'success');
        onClose();
      } else if (mode === 'register') {
        // Register customer account in backend
        await register({ phone: fullPhone, email: email.trim(), password, name, role: 'CUSTOMER' });
        
        // Immediately trigger OTP generation and enforce verification before session activation
        setMode('verify-otp');
        await handleSendOtp(fullPhone);
        showToast('Account created! Please enter the 6-digit OTP sent to your phone to activate.', 'info');
      } else if (mode === 'verify-otp') {
        // Verify phone number using 6-digit OTP
        if (!otp || otp.length !== 6) {
          setErrorMessage('Please enter the complete 6-digit verification code');
          return;
        }

        const verifyRes = await authService.verifyOtp(fullPhone, otp);
        await refreshUser();
        showToast(verifyRes.message || 'Mobile number verified successfully! Welcome aboard.', 'success');
        onClose();
      } else if (mode === 'forgot') {
        if (!resendTimer) {
          const res = await authService.forgotPassword(fullPhone);
          if (res?.debugOtp) setDebugOtp(res.debugOtp);
          setResendTimer(60);
          showToast(`6-digit Password Reset OTP sent to ${fullPhone}`, 'info');
        } else {
          if (!otp || otp.length !== 6) {
            setErrorMessage('Please enter the complete 6-digit OTP code');
            return;
          }
          await authService.resetPassword({
            phone: fullPhone,
            otp,
            newPassword: password,
          });
          showToast('Password reset successfully! You can now log in.', 'success');
          setMode('login');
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
              ? 'Verify Your Mobile Number'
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
              ? 'Enter the 6-digit OTP sent to your phone for account verification'
              : mode === 'forgot'
              ? 'Enter your phone number to receive a one-time reset code'
              : 'Access your active rentals, reservations & digital vehicle keys'}
          </p>
        </div>

        {errorMessage && (
          <div className="auth-error-banner">
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{errorMessage}</span>
          </div>
        )}

        {debugOtp && (
          <div style={{
            background: '#EFF6FF',
            border: '1px solid #BFDBFE',
            color: '#1D4ED8',
            borderRadius: '8px',
            padding: '8px 12px',
            fontSize: '12px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <span><strong>Verification Code:</strong> {debugOtp}</span>
            <button
              type="button"
              onClick={() => setOtp(debugOtp)}
              style={{
                background: '#DBEAFE',
                border: 'none',
                color: '#1E40AF',
                padding: '4px 8px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '11px',
                fontWeight: 600,
              }}
            >
              Auto-Fill
            </button>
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
              <label htmlFor="auth-login-identifier">Email or mobile number</label>
              <div className="phone-input-wrap">
                <input id="auth-login-identifier" autoComplete="username" autoCapitalize="none" value={loginIdentifier} onChange={(e) => setLoginIdentifier(e.target.value)} required />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div className="auth-input-group">
              <label htmlFor="auth-register-email">Email (optional)</label>
              <div className="phone-input-wrap">
                <input id="auth-register-email" type="email" autoComplete="email" maxLength={320} value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
          )}

          {(mode === 'register' || mode === 'forgot') && (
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
                    Verifying Phone
                  </span>
                  <strong style={{ fontSize: '15px', color: '#0F172A' }}>
                    {getCleanedPhone() || phone || 'Your Mobile Number'}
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
                    placeholder="123456"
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
                  Didn't receive the SMS code?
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

          {mode === 'forgot' && resendTimer > 0 && (
            <div className="auth-input-group">
              <label>
                <CheckCircle2 size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                6-Digit Verification OTP
              </label>
              <div className="phone-input-wrap">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  required
                />
              </div>
            </div>
          )}

          {((mode === 'login' || mode === 'register') || (mode === 'forgot' && resendTimer > 0)) && (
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
                ? (!resendTimer ? 'Send Reset OTP' : 'Reset Password & Continue')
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
                onClick={() => { setMode('forgot'); setErrorMessage(''); }}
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
