import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  CreditCard,
  Building2,
  ArrowLeft,
} from 'lucide-react';
import { PulsarityLogo } from '../../components/PulsarityLogo';
import { COUNTRIES, PLANS } from '../../data/catalog';
import { authService } from '../../services/authService';
import { useApp } from '../../store/AppContext';
import type { SubscriptionPlanId } from '../../types/pulsarity';

type EntryTab = 'login' | 'register' | '2fa' | 'receipt';
type PaymentMethod = 'card' | 'paypal' | 'wire' | 'wallet';

export const AuthEntryView: React.FC = () => {
  const { setUser, notify } = useApp();
  const [tab, setTab] = useState<EntryTab>('login');

  // Login state
  const [loginEmail, setLoginEmail] = useState('builder@nordik.dev');
  const [loginPassword, setLoginPassword] = useState('pulsarity2026');
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  // 2FA state
  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [backupCode, setBackupCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [countdown, setCountdown] = useState(45);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Register 4-step state
  const [regStep, setRegStep] = useState<1 | 2 | 3 | 4>(1);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [dob, setDob] = useState('1995-04-12');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [country, setCountry] = useState('Serbia');
  const [countrySearch, setCountrySearch] = useState('');
  const [city, setCity] = useState('');
  const [street, setStreet] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [planId, setPlanId] = useState<SubscriptionPlanId>('pro');

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('08/29');
  const [cardCvc, setCardCvc] = useState('424');
  const [cardName, setCardName] = useState('');
  const [billingEmail, setBillingEmail] = useState('');
  const [vatId, setVatId] = useState('');
  const [invoiceName, setInvoiceName] = useState('');
  const [diffBillingAddress, setDiffBillingAddress] = useState(false);
  const [altBillingAddress, setAltBillingAddress] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [acceptTos, setAcceptTos] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [regError, setRegError] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (tab !== '2fa' || countdown <= 0) return;
    const id = window.setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(id);
  }, [tab, countdown]);

  const selectedPlan = PLANS.find((p) => p.id === planId) ?? PLANS[1];
  const basePrice = billingCycle === 'annual' ? selectedPlan.annualPrice : selectedPlan.monthlyPrice;
  const discount = promoApplied ? +(basePrice * 0.2).toFixed(2) : 0;
  const tax = +((basePrice - discount) * 0.2).toFixed(2);
  const total = +(basePrice - discount + tax).toFixed(2);

  const pwChecks = {
    len: regPassword.length >= 8,
    upper: /[A-Z]/.test(regPassword),
    num: /\d/.test(regPassword),
    sym: /[^A-Za-z0-9]/.test(regPassword),
  };
  const pwScore = Object.values(pwChecks).filter(Boolean).length;

  const filteredCountries = COUNTRIES.filter((c) =>
    c.toLowerCase().includes(countrySearch.trim().toLowerCase())
  );

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      authService.validateLoginCredentials(loginEmail, loginPassword);
      setTab('2fa');
      setCountdown(45);
      setOtp(['', '', '', '', '', '']);
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err: unknown) {
      setLoginError((err as Error).message);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = clean;
    setOtp(next);
    if (clean && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = pasted.split('').concat(Array(6).fill('')).slice(0, 6);
    setOtp(next);
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleVerify2FA = (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');
    const code = useBackupCode ? backupCode : otp.join('');
    if (!authService.verifyTwoFactorCode(code, useBackupCode)) {
      setOtpError(useBackupCode ? 'Enter a valid recovery code (6+ chars).' : 'Enter all 6 digits.');
      return;
    }
    const session = authService.loginAfter2FA(loginEmail);
    setUser(session);
    notify('Signed in successfully', rememberMe ? 'Session saved on this device.' : 'Session active.', 'success');
  };

  const handleDemo = () => {
    const demo = authService.createDemoUser();
    setUser(demo);
    notify('Demo Mode active', 'Explore freely. Sign up anytime to unlock exports and cloud saving.', 'info');
  };

  const handleRegNext = () => {
    setRegError('');
    if (regStep === 1) {
      if (!firstName.trim() || !lastName.trim()) {
        setRegError('First and last name are required.');
        return;
      }
      if (!regEmail.includes('@')) {
        setRegError('Enter a valid email address.');
        return;
      }
      if (regPassword.length < 8) {
        setRegError('Password must be at least 8 characters.');
        return;
      }
      if (regPassword !== regConfirm) {
        setRegError('Passwords do not match.');
        return;
      }
      const birth = new Date(dob);
      const age = (Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      if (isNaN(age) || age < 18) {
        setRegError('You must be at least 18 years old to register a billed workspace account.');
        return;
      }
      if (!billingEmail) setBillingEmail(regEmail);
      setRegStep(2);
    } else if (regStep === 2) {
      if (!city.trim() || !street.trim() || !postalCode.trim()) {
        setRegError('City, street address, and postal code are required.');
        return;
      }
      setRegStep(3);
    } else if (regStep === 3) {
      setRegStep(4);
    }
  };

  const handleCompleteRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (!acceptTos || !acceptPrivacy) {
      setRegError('Please accept the Terms of Service and Privacy Policy.');
      return;
    }
    if (paymentMethod === 'card' && cardNumber.replace(/\s/g, '').length < 12) {
      setRegError('Enter a valid card number.');
      return;
    }
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setTab('receipt');
    }, 650);
  };

  const enterDashboardAfterRegister = () => {
    const profile = authService.createAccount({
      firstName: firstName || 'Alex',
      lastName: lastName || 'Rivera',
      email: regEmail || 'alex@pulsarity.app',
      dateOfBirth: dob,
      company,
      role,
      country,
      city,
      street,
      postalCode,
      planId,
      billingCycle,
    });
    setUser(profile);
    notify('Welcome to Pulsarity', `${selectedPlan.name} workspace ready.`, 'success');
  };

  return (
    <div className="min-h-screen w-full bg-[var(--bg-app)] text-[var(--text-primary)] grid lg:grid-cols-12">
      {/* Left calm editorial brand panel */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between p-12 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div>
          <PulsarityLogo size={40} showWordmark wordmarkClassName="text-xl font-bold tracking-tight" />
          <h1 className="text-3xl font-bold tracking-tight leading-tight mt-14 max-w-md [text-wrap:balance]">
            Visual precision meets multi-agent engineering control.
          </h1>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed mt-4 max-w-sm">
            Craft isolated UI elements in Element Studio, inspect and patch live DOM trees in Split Builder, and export clean framework repositories with independent AI slots.
          </p>

          <div className="mt-10 space-y-4 border-t border-[var(--border-hairline)] pt-8">
            <div className="flex items-start gap-3">
              <Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--pulsarity-accent)' }} />
              <div className="text-xs leading-relaxed text-[var(--text-muted)]">
                <span className="font-semibold text-[var(--text-primary)]">Three independent AI slots</span> for Element synthesis, Split placement, and Pre-Export engineering.
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--pulsarity-accent)' }} />
              <div className="text-xs leading-relaxed text-[var(--text-muted)]">
                <span className="font-semibold text-[var(--text-primary)]">Locked stack compliance</span> keeps every generated snippet aligned with your framework and styling system.
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--pulsarity-accent)' }} />
              <div className="text-xs leading-relaxed text-[var(--text-muted)]">
                <span className="font-semibold text-[var(--text-primary)]">Full Git, Import &amp; Zip exports</span> including structured image placement guides.
              </div>
            </div>
          </div>
        </div>

        <div className="text-xs text-[var(--text-subtle)] flex items-center justify-between pt-6 border-t border-[var(--border-hairline)]">
          <span>© 2026 Pulsarity</span>
          <span>Desktop Design IDE</span>
        </div>
      </aside>

      {/* Right auth/registration workspace */}
      <main className="lg:col-span-7 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-xl">
          <div className="flex items-center justify-between mb-6 lg:hidden">
            <PulsarityLogo size={32} showWordmark wordmarkClassName="text-lg font-bold" />
          </div>

          {tab !== 'receipt' && tab !== '2fa' && (
            <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
              <div className="inline-flex p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => setTab('login')}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    tab === 'login'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => setTab('register')}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    tab === 'register'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Register
                </button>
              </div>
              <button
                type="button"
                onClick={handleDemo}
                className="px-3.5 py-2 text-xs font-semibold rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] whitespace-nowrap"
              >
                Try Demo Mode
              </button>
            </div>
          )}

          {/* LOGIN */}
          {tab === 'login' && (
            <form
              onSubmit={handleLoginSubmit}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4"
            >
              <div>
                <h2 className="text-lg font-semibold">Sign in to Pulsarity</h2>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Enter your workspace credentials to proceed to 2FA verification.
                </p>
              </div>

              {loginError && (
                <div className="text-xs px-3 py-2 rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-400">
                  {loginError}
                </div>
              )}

              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold mb-1.5">
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-primary)]"
                  placeholder="name@company.com"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-pw" className="text-xs font-semibold">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(true);
                      setForgotSent(false);
                      setForgotEmail(loginEmail);
                    }}
                    className="text-xs font-medium hover:underline"
                    style={{ color: 'var(--pulsarity-accent)' }}
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-pw"
                    type={showPw ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-3 py-2 pr-10 text-sm rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-primary)]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[var(--text-muted)] select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[var(--border-hairline)]"
                />
                Remember me on this device
              </label>

              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold rounded-md text-white flex items-center justify-center gap-2"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              >
                Continue to 2FA
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* TWO-FACTOR */}
          {tab === '2fa' && (
            <form
              onSubmit={handleVerify2FA}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-5"
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5" style={{ color: 'var(--pulsarity-accent)' }} />
                <h2 className="text-lg font-semibold">Two-Factor Verification</h2>
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Enter the 6-digit code from your authenticator app for{' '}
                <span className="font-semibold text-[var(--text-primary)]">{loginEmail}</span>.
                <br />
                <span className="text-[var(--text-subtle)]">
                  Preview note: Use any 6 digits, e.g., 123456, in preview mode.
                </span>
              </p>

              {otpError && (
                <div className="text-xs px-3 py-2 rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-400">
                  {otpError}
                </div>
              )}

              {!useBackupCode ? (
                <div className="grid grid-cols-6 gap-2.5">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => {
                        otpRefs.current[i] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      aria-label={`Verification digit ${i + 1}`}
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onPaste={handleOtpPaste}
                      onKeyDown={(e) => {
                        if (e.key === 'Backspace' && !otp[i] && i > 0) {
                          otpRefs.current[i - 1]?.focus();
                        }
                      }}
                      className="h-12 text-center font-mono text-lg font-semibold rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-primary)]"
                    />
                  ))}
                </div>
              ) : (
                <div>
                  <label htmlFor="backup-code" className="block text-xs font-semibold mb-1.5">
                    Backup recovery code
                  </label>
                  <input
                    id="backup-code"
                    type="text"
                    value={backupCode}
                    onChange={(e) => setBackupCode(e.target.value)}
                    placeholder="XXXX-XXXX"
                    className="w-full px-3 py-2 font-mono text-sm rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-primary)]"
                  />
                </div>
              )}

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setUseBackupCode((v) => !v)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] underline"
                >
                  {useBackupCode ? 'Use 6-digit authenticator code' : 'Use backup recovery code'}
                </button>
                <button
                  type="button"
                  disabled={countdown > 0}
                  onClick={() => {
                    setCountdown(45);
                    notify('Verification code resent', 'Check your authenticator app.', 'info');
                  }}
                  className="disabled:opacity-50 tabular-nums"
                  style={{ color: 'var(--pulsarity-accent)' }}
                >
                  {countdown > 0 ? `Resend code (${countdown}s)` : 'Resend code'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab('login')}
                  className="px-4 py-2.5 text-xs font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 text-sm font-semibold rounded-md text-white"
                  style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                >
                  Verify &amp; Enter Dashboard
                </button>
              </div>
            </form>
          )}

          {/* REGISTER 4-STEP */}
          {tab === 'register' && (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-[var(--border-hairline)] text-xs">
                {[
                  { n: 1, label: 'Credentials' },
                  { n: 2, label: 'Address' },
                  { n: 3, label: 'Plan' },
                  { n: 4, label: 'Checkout' },
                ].map((s) => (
                  <button
                    key={s.n}
                    type="button"
                    onClick={() => s.n < regStep && setRegStep(s.n as 1 | 2 | 3 | 4)}
                    className={`flex items-center gap-1.5 font-semibold whitespace-nowrap ${
                      regStep === s.n
                        ? 'text-[var(--text-primary)]'
                        : s.n < regStep
                        ? 'text-[var(--text-muted)]'
                        : 'text-[var(--text-subtle)]'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] tabular-nums"
                      style={
                        regStep >= s.n
                          ? { backgroundColor: 'var(--pulsarity-accent)', color: '#fff' }
                          : { backgroundColor: 'var(--bg-elevated)' }
                      }
                    >
                      {s.n < regStep ? <Check className="w-3 h-3" /> : s.n}
                    </span>
                    <span className="hidden sm:inline">{s.label}</span>
                  </button>
                ))}
              </div>

              {regError && (
                <div className="text-xs px-3 py-2 mb-4 rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-400">
                  {regError}
                </div>
              )}

              {regStep === 1 && (
                <div className="space-y-3.5">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">First name</label>
                      <input
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                        placeholder="Milan"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Last name</label>
                      <input
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                        placeholder="Jovanovic"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Email address</label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                      placeholder="milan@studio.rs"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Password</label>
                      <input
                        type="password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                        placeholder="Min. 8 chars"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Confirm password</label>
                      <input
                        type="password"
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex gap-1 h-1.5 rounded overflow-hidden bg-[var(--bg-elevated)] mb-1.5">
                      {[1, 2, 3, 4].map((seg) => (
                        <div
                          key={seg}
                          className="flex-1 transition-colors"
                          style={{
                            backgroundColor:
                              pwScore >= seg
                                ? pwScore <= 1
                                  ? '#DC2626'
                                  : pwScore <= 2
                                  ? '#D97706'
                                  : 'var(--pulsarity-accent)'
                                : 'transparent',
                          }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--text-subtle)]">
                      <span className={pwChecks.len ? 'text-[var(--text-primary)]' : ''}>8+ chars</span>
                      <span className={pwChecks.upper ? 'text-[var(--text-primary)]' : ''}>Uppercase</span>
                      <span className={pwChecks.num ? 'text-[var(--text-primary)]' : ''}>Number</span>
                      <span className={pwChecks.sym ? 'text-[var(--text-primary)]' : ''}>Symbol</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Date of birth (18+ required)</label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                    />
                  </div>
                </div>
              )}

              {regStep === 2 && (
                <div className="space-y-3.5">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Company / School <span className="text-[var(--text-subtle)] font-normal">(optional)</span>
                      </label>
                      <input
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Role / Occupation <span className="text-[var(--text-subtle)] font-normal">(optional)</span>
                      </label>
                      <input
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Country</label>
                    <input
                      value={countrySearch}
                      onChange={(e) => setCountrySearch(e.target.value)}
                      placeholder="Filter countries..."
                      className="w-full px-3 py-1.5 mb-1.5 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                    />
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                    >
                      {filteredCountries.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">City</label>
                      <input
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                        placeholder="Belgrade"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Street &amp; House Number</label>
                      <input
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                        placeholder="Knez Mihailova 14"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Postal / ZIP Code</label>
                    <input
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                      placeholder="11000"
                    />
                  </div>
                </div>
              )}

              {regStep === 3 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Select billing cadence</span>
                    <div className="inline-flex p-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                      <button
                        type="button"
                        onClick={() => setBillingCycle('monthly')}
                        className={`px-3 py-1 text-[11px] font-semibold rounded ${
                          billingCycle === 'monthly' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        Monthly
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillingCycle('annual')}
                        className={`px-3 py-1 text-[11px] font-semibold rounded ${
                          billingCycle === 'annual' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        Annual · Save 20%
                      </button>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {PLANS.map((p) => {
                      const active = planId === p.id;
                      const price = billingCycle === 'annual' ? p.annualPrice : p.monthlyPrice;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPlanId(p.id)}
                          className="text-left p-3.5 rounded-lg border transition-colors"
                          style={{
                            borderColor: active ? 'var(--pulsarity-accent)' : 'var(--border-hairline)',
                            backgroundColor: active ? 'var(--pulsarity-accent-tint)' : 'var(--bg-app)',
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">{p.name}</span>
                            <span className="text-xs font-mono font-semibold tabular-nums">${price}/mo</span>
                          </div>
                          <p className="text-[11px] text-[var(--text-muted)] mt-1 leading-snug">{p.tagline}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="overflow-x-auto border border-[var(--border-hairline)] rounded-md">
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                        <tr>
                          <th className="px-2.5 py-1.5 font-semibold">Included on {selectedPlan.name}</th>
                          <th className="px-2.5 py-1.5 font-semibold text-right">Limit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        <tr><td className="px-2.5 py-1.5">Projects</td><td className="px-2.5 py-1.5 text-right">{selectedPlan.projects}</td></tr>
                        <tr><td className="px-2.5 py-1.5">Exports</td><td className="px-2.5 py-1.5 text-right">{selectedPlan.exports}</td></tr>
                        <tr><td className="px-2.5 py-1.5">Custom AI API slots</td><td className="px-2.5 py-1.5 text-right">{selectedPlan.customApiSlots}</td></tr>
                        <tr><td className="px-2.5 py-1.5">Library items</td><td className="px-2.5 py-1.5 text-right">{selectedPlan.libraryItems}</td></tr>
                        <tr><td className="px-2.5 py-1.5">Asset storage</td><td className="px-2.5 py-1.5 text-right">{selectedPlan.assetStorage}</td></tr>
                        <tr><td className="px-2.5 py-1.5">Git sync</td><td className="px-2.5 py-1.5 text-right">{selectedPlan.gitSync}</td></tr>
                        <tr><td className="px-2.5 py-1.5">AI #3 Pre-Export</td><td className="px-2.5 py-1.5 text-right">{selectedPlan.ai3PreExport}</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {regStep === 4 && (
                <form id="checkout-form" onSubmit={handleCompleteRegistration} className="space-y-3.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'card', label: 'Card', icon: CreditCard },
                      { id: 'paypal', label: 'PayPal', icon: Lock },
                      { id: 'wire', label: 'SEPA Wire', icon: Building2 },
                      { id: 'wallet', label: 'Apple/GPay', icon: ShieldCheck },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                        className="flex flex-col items-center gap-1 p-2 rounded-md border text-[11px] font-semibold"
                        style={{
                          borderColor: paymentMethod === m.id ? 'var(--pulsarity-accent)' : 'var(--border-hairline)',
                          backgroundColor: paymentMethod === m.id ? 'var(--pulsarity-accent-tint)' : 'var(--bg-app)',
                        }}
                      >
                        <m.icon className="w-3.5 h-3.5" />
                        <span>{m.label}</span>
                      </button>
                    ))}
                  </div>

                  {paymentMethod === 'card' && (
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <input
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="Card number"
                        className="sm:col-span-2 px-3 py-2 font-mono text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                      />
                      <input
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className="px-3 py-2 font-mono text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                      />
                      <input
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        placeholder="CVC"
                        className="px-3 py-2 font-mono text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                      />
                      <input
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="Cardholder name"
                        className="sm:col-span-2 px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                      />
                    </div>
                  )}

                  {paymentMethod === 'wire' && (
                    <div className="text-[11px] p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] font-mono space-y-1 text-[var(--text-muted)]">
                      <div>IBAN: RS35 2651 0000 0045 8912 04</div>
                      <div>SWIFT/BIC: RZBSRSBG · Pulsarity Software d.o.o.</div>
                      <div className="font-sans">Invoices activate automatically within 1 business day (sandbox).</div>
                    </div>
                  )}

                  {paymentMethod === 'paypal' && (
                    <div className="text-xs p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-muted)]">
                      PayPal express authorization ready for {billingEmail || regEmail || 'your account'}.
                    </div>
                  )}

                  {paymentMethod === 'wallet' && (
                    <div className="text-xs p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-muted)]">
                      Apple Pay / Google Pay biometric token simulated in preview mode.
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <input
                      value={billingEmail}
                      onChange={(e) => setBillingEmail(e.target.value)}
                      placeholder="Billing email"
                      className="px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                    />
                    <input
                      value={vatId}
                      onChange={(e) => setVatId(e.target.value)}
                      placeholder="Company VAT / Tax ID (optional)"
                      className="px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                    />
                    <input
                      value={invoiceName}
                      onChange={(e) => setInvoiceName(e.target.value)}
                      placeholder="Invoice name (optional)"
                      className="sm:col-span-2 px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                    <input
                      type="checkbox"
                      checked={diffBillingAddress}
                      onChange={(e) => setDiffBillingAddress(e.target.checked)}
                    />
                    Use a different billing address
                  </label>
                  {diffBillingAddress && (
                    <input
                      value={altBillingAddress}
                      onChange={(e) => setAltBillingAddress(e.target.value)}
                      placeholder="Alternate billing street, city, postal code"
                      className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                    />
                  )}

                  <div className="flex gap-2">
                    <input
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Promo code (try PULSAR20)"
                      className="flex-1 px-3 py-1.5 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (promoInput.trim().toUpperCase() === 'PULSAR20') {
                          setPromoApplied(true);
                          notify('Promo applied', '20% discount applied to your summary.', 'success');
                        } else {
                          setPromoApplied(false);
                          notify('Invalid code', 'Try PULSAR20 for 20% off.', 'warning');
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-semibold rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                    >
                      Apply
                    </button>
                  </div>

                  <div className="text-xs border-t border-[var(--border-hairline)] pt-3 space-y-1 tabular-nums">
                    <div className="flex justify-between text-[var(--text-muted)]">
                      <span>{selectedPlan.name} ({billingCycle})</span>
                      <span>${basePrice.toFixed(2)}</span>
                    </div>
                    {promoApplied && (
                      <div className="flex justify-between" style={{ color: 'var(--pulsarity-accent)' }}>
                        <span>Promo PULSAR20 (-20%)</span>
                        <span>-${discount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[var(--text-muted)]">
                      <span>Estimated VAT / Tax (20%)</span>
                      <span>${tax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-sm pt-1 border-t border-[var(--border-hairline)]">
                      <span>Total due today</span>
                      <span>${total.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-[var(--text-muted)]">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={acceptTos} onChange={(e) => setAcceptTos(e.target.checked)} />
                      I agree to the Terms of Service
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={acceptPrivacy} onChange={(e) => setAcceptPrivacy(e.target.checked)} />
                      I agree to the Privacy Policy
                    </label>
                  </div>
                </form>
              )}

              <div className="flex items-center justify-between gap-3 mt-6 pt-4 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  disabled={regStep === 1}
                  onClick={() => setRegStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4)}
                  className="px-3.5 py-2 text-xs font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                {regStep < 4 ? (
                  <button
                    type="button"
                    onClick={handleRegNext}
                    className="px-5 py-2 text-xs font-semibold rounded-md text-white inline-flex items-center gap-1.5"
                    style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                  >
                    Next Step <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="checkout-form"
                    disabled={processing}
                    className="px-5 py-2 text-xs font-semibold rounded-md text-white"
                    style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                  >
                    {processing ? 'Processing...' : `Confirm & Pay $${total.toFixed(2)}`}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* RECEIPT */}
          {tab === 'receipt' && (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center space-y-4">
              <div
                className="w-12 h-12 rounded-full mx-auto flex items-center justify-center text-white"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              >
                <Check className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold">Subscription Confirmed</h2>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto leading-relaxed">
                A confirmation receipt for <span className="font-semibold text-[var(--text-primary)]">{selectedPlan.name}</span> (${total.toFixed(2)}/{billingCycle}) has been prepared for{' '}
                <span className="font-semibold text-[var(--text-primary)]">{billingEmail || regEmail || 'your email'}</span>.
              </p>
              <button
                type="button"
                onClick={enterDashboardAfterRegister}
                className="px-6 py-2.5 text-sm font-semibold rounded-md text-white"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              >
                Enter Pulsarity Dashboard
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Forgot password modal */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h3 className="text-sm font-semibold">Reset Password</h3>
            {forgotSent ? (
              <p className="text-xs text-[var(--text-muted)]">
                Password reset link queued for <span className="font-semibold text-[var(--text-primary)]">{forgotEmail}</span> (simulated in preview mode).
              </p>
            ) : (
              <>
                <p className="text-xs text-[var(--text-muted)]">Enter your account email and we will send recovery instructions.</p>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                />
              </>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="px-3 py-1.5 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
              >
                Close
              </button>
              {!forgotSent && (
                <button
                  type="button"
                  onClick={() => setForgotSent(true)}
                  className="px-3.5 py-1.5 text-xs font-semibold rounded-md text-white"
                  style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                >
                  Send Link
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
