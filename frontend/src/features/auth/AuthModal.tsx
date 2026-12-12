// Sign in / register — Sargam's login design ported faithfully
// (segmented Sign In/Sign Up, icon inputs, Google button), wired to
// MusicAPI auth: Google OAuth, email+password, OTP code, reset.

import { useState } from 'react';
import Icon from '../../components/Icon';
import { useApp } from '../../lib/store';
import type { User } from '../../lib/types';
import { api, del, patch, post } from '../../services/api';

type Mode = 'login' | 'register' | 'otp' | 'forgot' | 'reset';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function GoogleG() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div className="sa-field-error">
      <Icon name="alert" size={12} />
      <span>{message}</span>
    </div>
  );
}

export default function AuthModal({ initial = 'login' }: { initial?: Mode }) {
  const { closeModal, setUser, toast, googleEnabled } = useApp();
  const [mode, setMode] = useState<Mode>(initial);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [resetToken, setResetToken] = useState(
    () => new URLSearchParams(location.search).get('reset') || '');
  const [busy, setBusy] = useState(false);

  const main = mode === 'login' || mode === 'register';
  const title = mode === 'login' ? 'Welcome back'
    : mode === 'register' ? 'Create account'
    : mode === 'otp' ? 'Verify account' : 'Reset Password';
  const subtitle = mode === 'login' ? 'Sign in to continue listening'
    : mode === 'register' ? 'Start your music journey'
    : mode === 'otp' ? 'Sign in with a code sent to your email'
    : 'Enter your details to regain access';

  const switchMode = (m: Mode) => {
    setMode(m); setError(''); setFieldErrors({});
  };
  const clearErr = (f: string) => {
    if (fieldErrors[f]) setFieldErrors((p) => ({ ...p, [f]: '' }));
    if (error) setError('');
  };

  const finish = async (d: { user: User; token: string }) => {
    await setUser(d.user, d.token);
    toast(`Welcome, ${d.user.name || d.user.email}`, 'success');
    closeModal();
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (mode !== 'reset') {
      if (!email.trim()) e.email = 'Please enter your email';
      else if (!EMAIL_RE.test(email.trim())) e.email = 'Please enter a valid email address';
    }
    if (mode === 'register' && !name.trim()) e.name = 'Please enter your name';
    if (mode === 'login' || mode === 'register' || mode === 'reset') {
      if (!password) e.password = 'Please enter a password';
      else if (mode !== 'login' && password.length < 8)
        e.password = 'Password must be at least 8 characters';
    }
    if (mode === 'register' && !agreed)
      e.terms = 'Please accept the Terms & Privacy Policy';
    if (mode === 'otp' && code && code.trim().length !== 6)
      e.code = 'Enter 6-digit code';
    if (mode === 'reset' && !resetToken.trim())
      e.token = 'Paste the reset token from your email';
    setFieldErrors(e);
    if (Object.keys(e).length) {
      setError('Please complete all required fields correctly');
      return false;
    }
    return true;
  };

  const submit = async (ev?: React.FormEvent) => {
    ev?.preventDefault();
    if (busy || !validate()) return;
    setBusy(true); setError('');
    try {
      if (mode === 'login') {
        await finish(await post('/api/auth/login',
          { email: email.trim(), password }));
      } else if (mode === 'register') {
        const d = await post<{ user: User; token: string; verifyEmailSent: boolean }>(
          '/api/auth/register', { email: email.trim(), password, name: name.trim() });
        if (!d.verifyEmailSent) {
          toast('Account created. Email verification is not configured on '
            + 'this server yet.', 'warning');
        }
        await finish(d);
      } else if (mode === 'otp') {
        if (!code) {
          const d = await post<{ emailSent: boolean }>(
            '/api/auth/otp/request', { email: email.trim() });
          toast(d.emailSent ? 'Code sent to your email'
            : 'Email is not configured on this server — ask the admin '
              + 'to set SMTP, or use password login.', 'warning');
        } else {
          await finish(await post('/api/auth/otp/verify',
            { email: email.trim(), code: code.trim() }));
        }
      } else if (mode === 'forgot') {
        const d = await post<{ emailSent: boolean }>(
          '/api/auth/forgot', { email: email.trim() });
        toast(d.emailSent ? 'Reset link sent to your email'
          : 'Email is not configured on this server yet.', 'warning');
        switchMode('reset');
      } else if (mode === 'reset') {
        await finish(await post('/api/auth/reset',
          { token: resetToken.trim(), password }));
      }
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg.toLowerCase().includes('invalid')
        ? 'Incorrect email or password. Use "Forgot?" to reset it.' : msg);
    }
    setBusy(false);
  };

  const inputCls = (f: string, extra = '') =>
    `sa-input${fieldErrors[f] ? ' err' : ''}${extra ? ` ${extra}` : ''}`;

  const emailField = (disabled = false) => (
    <div>
      <label className="sa-label" htmlFor="sa-email">Email</label>
      <div className="sa-input-wrap">
        <span className="sa-input-icon"><Icon name="mail" size={14} /></span>
        <input id="sa-email" type="email" autoComplete="email" disabled={disabled}
          className={inputCls('email')} placeholder="you@example.com"
          value={email}
          onChange={(e) => { setEmail(e.target.value); clearErr('email'); }} />
      </div>
      <FieldError message={fieldErrors.email} />
    </div>
  );

  const passwordField = (label = 'Password', auto = 'current-password') => (
    <div>
      <div className="sa-label-row">
        <label className="sa-label" htmlFor="sa-password">{label}</label>
        {mode === 'login' && (
          <button type="button" className="sa-forgot"
            onClick={() => { setPassword(''); setCode(''); switchMode('forgot'); }}>
            Forgot?
          </button>
        )}
      </div>
      <div className="sa-input-wrap">
        <span className="sa-input-icon"><Icon name="lock" size={14} /></span>
        <input id="sa-password" autoComplete={auto}
          type={showPassword ? 'text' : 'password'}
          className={inputCls('password', 'has-eye')} placeholder="••••••••"
          value={password}
          onChange={(e) => { setPassword(e.target.value); clearErr('password'); }} />
        <button type="button" className="sa-eye"
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          onClick={() => setShowPassword(!showPassword)}>
          <Icon name={showPassword ? 'eyeOff' : 'eye'} size={16} />
        </button>
      </div>
      <FieldError message={fieldErrors.password} />
    </div>
  );

  const primary = (label: string) => (
    <button type="submit" className="sa-primary" disabled={busy}>
      {busy ? <span className="sa-spinner" /> : label}
    </button>
  );

  const errorBanner = error ? (
    <div className="sa-error-banner">
      <Icon name="alert" size={16} />
      <span>{error}</span>
    </div>
  ) : null;

  const backLink = (
    <button type="button" className="sa-text-link"
      onClick={() => { setPassword(''); setCode(''); switchMode('login'); }}>
      <Icon name="chevronLeft" size={14} /> Back to sign in
    </button>
  );

  return (
    <div className="sa-auth">
      <button className="sa-close" onClick={closeModal} aria-label="Close">
        <Icon name="x" size={15} />
      </button>

      <div className="sa-head">
        <img src="/static/logo.png" alt="" className="sa-logo" />
        <h1 className="sa-title">{title}</h1>
        <p className="sa-subtitle">{subtitle}</p>
      </div>

      {main && (
        <div className="sa-segment" role="tablist">
          <span className={`sa-pill${mode === 'register' ? ' right' : ''}`} />
          <button type="button" role="tab" aria-selected={mode === 'login'}
            className={mode === 'login' ? 'on' : ''}
            onClick={() => switchMode('login')}>Sign In</button>
          <button type="button" role="tab" aria-selected={mode === 'register'}
            className={mode === 'register' ? 'on' : ''}
            onClick={() => switchMode('register')}>Sign Up</button>
        </div>
      )}

      {main && (
        <form className="sa-form" noValidate onSubmit={submit}>
          <div className="sa-fields">
            {mode === 'register' && (
              <div>
                <label className="sa-label" htmlFor="sa-name">Name</label>
                <div className="sa-input-wrap">
                  <span className="sa-input-icon"><Icon name="user" size={14} /></span>
                  <input id="sa-name" type="text" autoComplete="name"
                    className={inputCls('name')} placeholder="Your name"
                    value={name}
                    onChange={(e) => { setName(e.target.value); clearErr('name'); }} />
                </div>
                <FieldError message={fieldErrors.name} />
              </div>
            )}
            {emailField()}
            {passwordField('Password',
              mode === 'login' ? 'current-password' : 'new-password')}
            {mode === 'register' && (
              <div>
                <label className="sa-terms">
                  <input type="checkbox" checked={agreed}
                    onChange={(e) => { setAgreed(e.target.checked); clearErr('terms'); }} />
                  <span className="sa-check"><Icon name="check" size={12} /></span>
                  <span>I agree to the <b>Terms</b> &amp; <b>Privacy Policy</b></span>
                </label>
                <FieldError message={fieldErrors.terms} />
              </div>
            )}
          </div>

          {errorBanner}

          <div className="sa-actions">
            {primary(mode === 'login' ? 'Sign In' : 'Create Account')}
            <div className="sa-divider"><span>or</span></div>
            {googleEnabled ? (
              <a className="sa-google" href="/api/auth/google">
                <GoogleG /><span>Continue with Google</span>
              </a>
            ) : (
              <>
                <button type="button" className="sa-google off" disabled>
                  <GoogleG /><span>Continue with Google</span>
                </button>
                <div className="sa-google-note">
                  Google sign-in is not configured on this server
                  (set GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).
                </div>
              </>
            )}
          </div>
        </form>
      )}

      {mode === 'otp' && (
        <form className="sa-form" noValidate onSubmit={submit}>
          <div className="sa-verify-head">
            <div className="sa-shield"><Icon name="shield" size={20} /></div>
            <h3>Verify account</h3>
            <p>Enter the 6-digit code sent to your email
              {email && <><br /><b>{email}</b></>}</p>
          </div>
          <div className="sa-fields">
            {emailField()}
            <div>
              <label className="sa-label" htmlFor="sa-code">Security Code</label>
              <input id="sa-code" type="text" inputMode="numeric"
                autoComplete="one-time-code" maxLength={6}
                className={inputCls('code', 'sa-otp-big')} placeholder="000000"
                value={code}
                onChange={(e) => { setCode(e.target.value); clearErr('code'); }} />
              <FieldError message={fieldErrors.code} />
            </div>
          </div>
          {errorBanner}
          {primary(code ? 'Verify code' : 'Send code')}
          {backLink}
        </form>
      )}

      {mode === 'forgot' && (
        <form className="sa-form" noValidate onSubmit={submit}>
          <div className="sa-fields">{emailField()}</div>
          {errorBanner}
          {primary('Send reset link')}
          {backLink}
        </form>
      )}

      {mode === 'reset' && (
        <form className="sa-form" noValidate onSubmit={submit}>
          <div className="sa-fields">
            <div>
              <label className="sa-label" htmlFor="sa-token">Reset Token</label>
              <div className="sa-input-wrap">
                <span className="sa-input-icon"><Icon name="key" size={14} /></span>
                <input id="sa-token" type="text" className={inputCls('token')}
                  placeholder="Token from your email" value={resetToken}
                  onChange={(e) => { setResetToken(e.target.value); clearErr('token'); }} />
              </div>
              <FieldError message={fieldErrors.token} />
            </div>
            {passwordField('New Password', 'new-password')}
          </div>
          {errorBanner}
          {primary('Update Password')}
          {backLink}
        </form>
      )}

      <div className="sa-footer">
        {main && (
          <p>
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
            <button type="button" className="sa-switch"
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Sign up now' : 'Sign in'}
            </button>
          </p>
        )}
        {main && (
          <button type="button" className="sa-code-link"
            onClick={() => switchMode('otp')}>
            Sign in with email code instead
          </button>
        )}
        <p className="sa-copy">© 2026 MusicAPI</p>
      </div>
    </div>
  );
}

export function ProfileModal() {
  const { user, setUser, closeModal, toast, isAdmin, navigate } = useApp();
  const [name, setName] = useState(user?.name || '');
  if (!user) return null;
  return (
    <div>
      <div className="modal-head">
        <h2>Profile</h2>
        <button className="icon-btn" onClick={closeModal} aria-label="Close">
          <Icon name="x" size={16} />
        </button>
      </div>
      <div className="profile-head">
        {user.avatar
          ? <img src={user.avatar} alt="" className="profile-avatar" />
          : <span className="profile-avatar profile-initial">
              {(user.name || user.email)[0].toUpperCase()}
            </span>}
        <div>
          <div className="lib-title">{user.name}</div>
          <div className="lib-artist">{user.email}
            {user.emailVerified ? ' · verified' : ''}</div>
        </div>
      </div>
      <div className="form-row">
        <input className="form-input" value={name} placeholder="Display name"
          onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="modal-actions">
        <button className="btn-ghost" onClick={async () => {
          const d = await patch<{ user: User }>('/api/auth/profile', { name });
          await setUser(d.user);
          toast('Profile saved', 'success');
        }}>Save name</button>
        {isAdmin && (
          <button className="btn-ghost" onClick={() => {
            closeModal();
            navigate({ type: 'admin' });
          }}>Admin console</button>
        )}
        <button className="btn-ghost" onClick={async () => {
          await post('/api/auth/logout', {}).catch(() => {});
          await setUser(null);
          closeModal();
          toast('Signed out', 'info');
        }}>Sign out</button>
      </div>
      <div className="modal-actions">
        <button className="btn-danger" onClick={async () => {
          if (!confirm('Delete your account and cloud library? This cannot be undone.')) return;
          await del('/api/auth/account');
          await setUser(null);
          closeModal();
          toast('Account deleted', 'info');
        }}>Delete account</button>
      </div>
      <p className="modal-note">
        Liked songs, playlists, history and ratings sync to this account.
      </p>
      <ApiHealthNote />
    </div>
  );
}

function ApiHealthNote() {
  const [version, setVersion] = useState('');
  if (!version) {
    api<{ version: string }>('/api/health')
      .then((d) => setVersion(d.version)).catch(() => {});
  }
  return version
    ? <p className="modal-note">MusicAPI {version}</p> : null;
}
