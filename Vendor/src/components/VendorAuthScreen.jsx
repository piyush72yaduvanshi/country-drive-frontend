import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { vendorApi } from '../lib/api';

const initialCountdown = 30;

function isValidPhone(phone) {
  return /^\+?[0-9]{10,15}$/.test(phone.replace(/[\s()-]/g, ''));
}

function getPasswordError(password) {
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (password.length > 128) return 'Password must be 128 characters or fewer.';
  if (!/[A-Z]/.test(password)) return 'Include at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Include at least one lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Include at least one number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Include at least one special character.';
  return '';
}

export default function VendorAuthScreen({ onAuthSuccess, sessionError = '', initialMode = 'login', onBackToLanding }) {
  const [mode, setMode] = useState(initialMode || 'login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [visiblePasswordField, setVisiblePasswordField] = useState(null);
  const [phone, setPhone] = useState('');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
    }
  }, [initialMode]);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const clearAlerts = () => {
    setError('');
    setSuccess('');
  };

  const changeMode = (nextMode) => {
    setVisiblePasswordField(null);
    setMode(nextMode);
    setOtp('');
    setCountdown(0);
    setResetOtpSent(false);
    clearAlerts();
  };

  const validatePhone = (value) => {
    if (!isValidPhone(value.trim())) {
      setError('Enter a valid phone number with 10 to 15 digits.');
      return false;
    }
    return true;
  };

  const sendVerificationCode = async (targetEmail) => {
    setEmail(targetEmail);
    setOtp('');
    setMode('verify');
    const result = await vendorApi.sendEmailVerification(targetEmail);
    if (result?.deliveryMode === 'console') throw new Error('Email delivery is unavailable. Please contact support.');
    setCountdown(initialCountdown);
    setSuccess('Check your email for the 6-digit verification code.');
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    clearAlerts();
    const identifier = loginIdentifier.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    try {
      setLoading(true);
      const result = await vendorApi.login(identifier, password);
      if (!result?.token || !result.user) {
        throw new Error('Login failed. Please verify your credentials.');
      }
      if (result.user.role !== 'HOST') {
        await vendorApi.logout();
        throw new Error('This account is not authorized to access the Vendor Panel.');
      }
      if (!result.user.emailVerifiedAt) {
        setEmail(result.user.email || identifier);
        setOtp('');
        setMode('verify');
        setCountdown(initialCountdown);
        return;
      }
      setSuccess('Authentication successful. Loading your vendor workspace...');
      await onAuthSuccess?.(result.user, result.token);
    } catch (requestError) {
      setError(requestError?.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();
    clearAlerts();
    if (name.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!validatePhone(phone)) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    const passwordError = getPasswordError(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const result = await vendorApi.register({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        businessName: businessName.trim() || undefined,
        password,
      });
      if (!result?.token || !result.user) {
        throw new Error('Registration failed. Please check your details.');
      }
      await sendVerificationCode(result.user.email || email.trim());
    } catch (requestError) {
      setError(requestError?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (event) => {
    event.preventDefault();
    clearAlerts();
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit verification code.');
      return;
    }

    try {
      setLoading(true);
      await vendorApi.verifyEmail(email, otp);
      const user = await vendorApi.getProfile();
      if (user?.role !== 'HOST') {
        await vendorApi.logout();
        throw new Error('This account is not authorized to access the Vendor Panel.');
      }
      if (!user.emailVerifiedAt) {
        throw new Error('Email verification is not complete. Please try again.');
      }
      setSuccess('Email verified. Loading your vendor workspace...');
      await onAuthSuccess?.(user, localStorage.getItem('vendor_token'));
    } catch (requestError) {
      setError(requestError?.message || 'Could not verify the code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (event) => {
    event.preventDefault();
    clearAlerts();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }

    try {
      setLoading(true);
      if (!resetOtpSent) {
        const result = await vendorApi.forgotPassword(email.trim());
        if (result?.deliveryMode === 'console') throw new Error('Email delivery is unavailable. Please contact support.');
        setResetOtpSent(true);
        setCountdown(initialCountdown);
        setSuccess('Password reset code sent to your registered email.');

        return;
      }
      if (!/^\d{6}$/.test(otp)) {
        setError('Enter the 6-digit password reset code.');
        return;
      }
      const passwordError = getPasswordError(password);
      if (passwordError) {
        setError(passwordError);
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      await vendorApi.resetPassword(email.trim(), otp, password);
      changeMode('login');
      setPassword('');
      setConfirmPassword('');
      setSuccess('Password updated. Sign in with your new password.');
    } catch (requestError) {
      setError(requestError?.message || 'Unable to reset your password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    clearAlerts();
    try {
      setLoading(true);
      if (mode === 'verify') {
        const result = await vendorApi.sendEmailVerification(email);
        if (result?.deliveryMode === 'console') throw new Error('Email delivery is unavailable. Please contact support.');
        setSuccess('A new verification code has been sent.');
      } else {
        const result = await vendorApi.forgotPassword(email);
        if (result?.deliveryMode === 'console') throw new Error('Email delivery is unavailable. Please contact support.');
        setSuccess('A new password reset code has been sent.');

      }
      setCountdown(initialCountdown);
    } catch (requestError) {
      setError(requestError?.message || 'Unable to resend the code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100';
  const labelClass = 'mb-1.5 block text-sm font-semibold text-slate-700';
  const primaryButtonClass = 'flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FFA742] via-[#FF7A00] to-[#E65C00] px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-orange-200 transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 disabled:cursor-not-allowed disabled:opacity-60';

  const renderPhoneField = (label = 'Mobile number') => (
    <div>
      <label className={labelClass} htmlFor="vendor-phone">{label}</label>
      <div className="relative">
        <Phone aria-hidden="true" className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
        <input
          id="vendor-phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          maxLength={16}
          required
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="10-digit mobile number"
          className={`${fieldClass} font-mono`}
        />
      </div>
    </div>
  );

  const renderOtpField = () => (
    <div>
      <label className={labelClass} htmlFor="vendor-otp">6-digit verification code</label>
      <input
        id="vendor-otp"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        required
        value={otp}
        onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
        className={`${fieldClass} text-center font-mono text-lg tracking-[0.35em]`}
        aria-describedby="otp-help"
      />
      <p id="otp-help" className="mt-2 text-xs text-slate-500">Enter the code sent to {email}.</p>
    </div>
  );

  const renderPasswordField = (label, value, setValue, autoComplete = 'new-password') => {
    const fieldKey = `${mode}:${label}`;
    const showPassword = visiblePasswordField === fieldKey;
    return (
    <div>
      <label className={labelClass} htmlFor={`vendor-${label.toLowerCase().replace(/\s/g, '-')}`}>{label}</label>
      <div className="relative">
        <Lock aria-hidden="true" className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
        <input
          id={`vendor-${label.toLowerCase().replace(/\s/g, '-')}`}
          type={showPassword ? 'text' : 'password'}
          autoComplete={autoComplete}
          minLength={8}
          maxLength={128}
          required
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={label === 'Password' ? 'At least 8 characters' : 'Re-enter your password'}
          className={`${fieldClass} pr-12`}
        />
        <button
          type="button"
          onClick={() => setVisiblePasswordField(showPassword ? null : fieldKey)}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-slate-600 hover:text-orange-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500"
          aria-label={`${showPassword ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
        >
          {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
    );
  };

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-gradient-to-br from-orange-50 via-white to-amber-50 px-4 py-8">
      <section className="w-full max-w-md rounded-3xl border border-orange-100 bg-white p-6 shadow-xl shadow-orange-100/70 sm:p-8" aria-labelledby="vendor-auth-title">
        {onBackToLanding && (
          <button
            type="button"
            onClick={onBackToLanding}
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#FF7900] transition"
          >
            <ArrowLeft size={14} /> Back to Host Overview
          </button>
        )}
        <header className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-16 w-28 items-center justify-center">
            <img src="/uploads/logo/Glossy Orange, White, and Teal Swoosh.png" alt="CountryDrive logo" className="w-full h-full object-contain" />
          </div>
          <div className="flex items-center justify-center gap-2">
            <h1 id="vendor-auth-title" className="text-2xl font-black tracking-tight text-slate-900">CountryDrive</h1>
            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-700">Vendor</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">Host Partner Central</p>
        </header>

        {(mode === 'login' || mode === 'register') && (
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Vendor account access">
            {[
              ['login', 'Sign In'],
              ['register', 'Create Account'],
            ].map(([tabMode, title]) => (
              <button
                key={tabMode}
                type="button"
                role="tab"
                aria-selected={mode === tabMode}
                onClick={() => changeMode(tabMode)}
                className={`min-h-10 rounded-lg px-3 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500 ${mode === tabMode ? 'bg-gradient-to-r from-[#FFA742] to-[#FF7A00] text-white shadow' : 'text-slate-600 hover:text-orange-700'}`}
              >
                {title}
              </button>
            ))}
          </div>
        )}

        {sessionError && (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{sessionError}</span>
          </div>
        )}
        {error && (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div role="status" className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className={labelClass} htmlFor="vendor-login-identifier">Registered email address</label>
              <div className="relative">
                <Mail aria-hidden="true" className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input id="vendor-login-identifier" name="username" type="email" autoComplete="username" maxLength={320} required value={loginIdentifier} onChange={(event) => setLoginIdentifier(event.target.value)} placeholder="you@example.com" className={fieldClass} />
              </div>
            </div>
            {renderPasswordField('Password', password, setPassword, 'current-password')}
            <div className="flex justify-end">
              <button type="button" onClick={() => { setEmail(loginIdentifier); changeMode('forgot'); }} className="text-sm font-semibold text-orange-700 hover:text-orange-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500">
                Forgot password?
              </button>
            </div>
            <button type="submit" disabled={loading} className={primaryButtonClass}>
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in...</> : <>Sign in to Vendor Central <ArrowRight size={16} /></>}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div>
              <label className={labelClass} htmlFor="vendor-name">Full name</label>
              <div className="relative">
                <User aria-hidden="true" className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input id="vendor-name" autoComplete="name" minLength={2} maxLength={150} required value={name} onChange={(event) => setName(event.target.value)} placeholder="Your full name" className={fieldClass} />
              </div>
            </div>
            {renderPhoneField()}
            <div>
              <label className={labelClass} htmlFor="vendor-email">Email address</label>
              <div className="relative">
                <Mail aria-hidden="true" className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input id="vendor-email" type="email" required autoComplete="email" maxLength={320} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className={fieldClass} />
              </div>
            </div>
            <div>
              <label className={labelClass} htmlFor="vendor-business">Fleet / business name <span className="font-normal text-slate-400">(optional)</span></label>
              <div className="relative">
                <Building2 aria-hidden="true" className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input id="vendor-business" autoComplete="organization" maxLength={200} value={businessName} onChange={(event) => setBusinessName(event.target.value)} placeholder="Business name" className={fieldClass} />
              </div>
            </div>
            {renderPasswordField('Password', password, setPassword)}
            {renderPasswordField('Confirm password', confirmPassword, setConfirmPassword)}
            <p className="-mt-2 text-xs leading-relaxed text-slate-500">Use 8–128 characters with uppercase, lowercase, a number, and a special character.</p>
            <button type="submit" disabled={loading} className={primaryButtonClass}>
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account...</> : <>Create vendor account <ArrowRight size={16} /></>}
            </button>
          </form>
        )}

        {mode === 'verify' && (
          <form onSubmit={handleVerifySubmit} className="space-y-4">
            <div className="text-center">
              <h2 className="text-lg font-bold text-slate-900">Verify your email</h2>
              <p className="mt-1 text-sm text-slate-500">Verify your email address before accessing your vendor account.</p>
            </div>
            {renderOtpField()}
            <button type="submit" disabled={loading} className={primaryButtonClass}>
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Verifying...</> : <>Verify and continue <ArrowRight size={16} /></>}
            </button>
            <div className="text-center text-sm text-slate-500">
              {countdown > 0 ? <span>Resend code in {countdown}s</span> : (
                <button type="button" disabled={loading} onClick={handleResendCode} className="font-semibold text-orange-700 hover:text-orange-800 disabled:opacity-60">Resend code</button>
              )}
            </div>
            <button type="button" onClick={() => changeMode('login')} className="flex w-full items-center justify-center gap-2 py-2 text-sm font-semibold text-slate-600 hover:text-orange-700">
              <ArrowLeft size={15} /> Back to sign in
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div className="text-center">
              <h2 className="text-lg font-bold text-slate-900">Reset your password</h2>
              <p className="mt-1 text-sm text-slate-500">We’ll send a one-time code to your registered email.</p>
            </div>
            <div>
              <label className={labelClass} htmlFor="vendor-reset-email">Registered email address</label>
              <input id="vendor-reset-email" type="email" autoComplete="email" required readOnly={resetOtpSent} value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClass} />
            </div>
            {resetOtpSent && (
              <>
                {renderOtpField()}
                {renderPasswordField('Password', password, setPassword)}
                {renderPasswordField('Confirm password', confirmPassword, setConfirmPassword)}
                <p className="-mt-2 text-xs leading-relaxed text-slate-500">Use 8–128 characters with uppercase, lowercase, a number, and a special character.</p>
                <div className="text-center text-sm text-slate-500">
                  {countdown > 0 ? <span>Resend code in {countdown}s</span> : (
                    <button type="button" disabled={loading} onClick={handleResendCode} className="font-semibold text-orange-700 hover:text-orange-800 disabled:opacity-60">Resend code</button>
                  )}
                </div>
              </>
            )}
            <button type="submit" disabled={loading} className={primaryButtonClass}>
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Please wait...</> : resetOtpSent ? 'Save new password' : 'Send reset code'}
            </button>
            <button type="button" onClick={() => changeMode('login')} className="flex w-full items-center justify-center gap-2 py-2 text-sm font-semibold text-slate-600 hover:text-orange-700">
              <ArrowLeft size={15} /> Back to sign in
            </button>
          </form>
        )}

        <footer className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <ShieldCheck aria-hidden="true" size={15} className="text-orange-600" />
          <span>Secure access to CountryDrive Vendor Central</span>
        </footer>
      </section>
    </main>
  );
}
