// Sign in / register: Google OAuth, email+password, OTP code, reset.

import { useState } from 'react';
import Icon from '../../components/Icon';
import { useApp } from '../../lib/store';
import type { User } from '../../lib/types';
import { api, del, patch, post } from '../../services/api';

type Mode = 'login' | 'register' | 'otp' | 'forgot' | 'reset';

export default function AuthModal({ initial = 'login' }: { initial?: Mode }) {
  const { closeModal, setUser, toast, googleEnabled } = useApp();
  const [mode, setMode] = useState<Mode>(initial);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState(
    () => new URLSearchParams(location.search).get('reset') || '');
  const [busy, setBusy] = useState(false);

  const finish = async (d: { user: User; token: string }) => {
    await setUser(d.user, d.token);
    toast(`Welcome, ${d.user.name || d.user.email}`, 'success');
    closeModal();
  };

  const submit = async () => {
    setBusy(true);
    try {
      if (mode === 'login') {
        await finish(await post('/api/auth/login', { email, password }));
      } else if (mode === 'register') {
        const d = await post<{ user: User; token: string; verifyEmailSent: boolean }>(
          '/api/auth/register', { email, password, name });
        if (!d.verifyEmailSent) {
          toast('Account created. Email verification is not configured on '
            + 'this server yet.', 'warning');
        }
        await finish(d);
      } else if (mode === 'otp') {
        if (!code) {
          const d = await post<{ emailSent: boolean }>(
            '/api/auth/otp/request', { email });
          toast(d.emailSent ? 'Code sent to your email'
            : 'Email is not configured on this server — ask the admin '
              + 'to set SMTP, or use password login.', 'warning');
        } else {
          await finish(await post('/api/auth/otp/verify', { email, code }));
        }
      } else if (mode === 'forgot') {
        const d = await post<{ emailSent: boolean }>(
          '/api/auth/forgot', { email });
        toast(d.emailSent ? 'Reset link sent to your email'
          : 'Email is not configured on this server yet.', 'warning');
        setMode('reset');
      } else if (mode === 'reset') {
        await finish(await post('/api/auth/reset',
          { token: resetToken, password }));
      }
    } catch (e) {
      toast((e as Error).message, 'error');
    }
    setBusy(false);
  };

  const titles: Record<Mode, string> = {
    login: 'Sign in', register: 'Create account', otp: 'Email code',
    forgot: 'Reset password', reset: 'New password',
  };

  return (
    <div className="auth-modal">
      <div className="modal-head">
        <img src="/static/logo.png" alt="" className="auth-logo" />
        <h2>{titles[mode]}</h2>
        <button className="icon-btn" onClick={closeModal} aria-label="Close">
          <Icon name="x" size={16} />
        </button>
      </div>
      <p className="modal-note">
        Sync liked songs, playlists and history across devices.
      </p>
      {googleEnabled ? (
        <a className="btn-google" href="/api/auth/google">
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
            <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-4.8C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 4.8C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
          </svg>
          Continue with Google
        </a>
      ) : (
        <div className="modal-note auth-google-off">
          Google sign-in is not configured on this server
          (set GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).
        </div>
      )}
      <div className="auth-divider"><span>or with email</span></div>
      {mode === 'register' && (
        <div className="form-row">
          <input className="form-input" placeholder="Name" value={name}
            onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </div>
      )}
      {mode !== 'reset' && (
        <div className="form-row">
          <input className="form-input" placeholder="Email" type="email"
            value={email} onChange={(e) => setEmail(e.target.value)}
            autoComplete="email" />
        </div>
      )}
      {(mode === 'login' || mode === 'register' || mode === 'reset') && (
        <div className="form-row">
          <input className="form-input"
            placeholder={mode === 'reset' ? 'New password (8+ chars)' : 'Password'}
            type="password" value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            onKeyDown={(e) => e.key === 'Enter' && submit()} />
        </div>
      )}
      {mode === 'otp' && (
        <div className="form-row">
          <input className="form-input" placeholder="6-digit code (after requesting)"
            value={code} onChange={(e) => setCode(e.target.value)}
            inputMode="numeric" />
        </div>
      )}
      {mode === 'reset' && (
        <div className="form-row">
          <input className="form-input" placeholder="Reset token from email"
            value={resetToken} onChange={(e) => setResetToken(e.target.value)} />
        </div>
      )}
      <div className="modal-actions">
        <button className="btn-primary auth-submit" disabled={busy}
          onClick={submit}>
          {busy ? 'Please wait…'
            : mode === 'login' ? 'Sign in'
            : mode === 'register' ? 'Create account'
            : mode === 'otp' ? (code ? 'Verify code' : 'Send code')
            : mode === 'forgot' ? 'Send reset link' : 'Set password'}
        </button>
      </div>
      <div className="auth-links">
        {mode !== 'login' && (
          <button onClick={() => setMode('login')}>Sign in</button>)}
        {mode !== 'register' && (
          <button onClick={() => setMode('register')}>Create account</button>)}
        {mode !== 'otp' && (
          <button onClick={() => setMode('otp')}>Email code</button>)}
        {mode === 'login' && (
          <button onClick={() => setMode('forgot')}>Forgot password?</button>)}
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
