'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

function EyeIcon({ visible }) {
  if (visible) {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function AdminLoginClient() {
  const inputRef = useRef(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sync any pre-hydration typed text or browser password-manager autofill value on mount.
  useEffect(() => {
    if (inputRef.current && inputRef.current.value) {
      setPassword(inputRef.current.value);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const livePassword = password || inputRef.current?.value || '';
    if (!livePassword) {
      setError('Please enter the admin password.');
      inputRef.current?.focus();
      return;
    }
    if (livePassword !== password) {
      setPassword(livePassword);
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-admin-csrf': '1',
        },
        body: JSON.stringify({ password: livePassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.error || 'Sign in failed.');
        setSubmitting(false);
        return;
      }
      window.location.href = '/admin';
    } catch {
      setError('Unable to reach the server. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <main
      className="adm-content"
      style={{ minHeight: '100vh', justifyContent: 'center', alignItems: 'center' }}
    >
      <div className="adm-card" style={{ width: 'min(420px, 100%)', padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <img
            src="/assets/images/al_rayees_sdn_bhd_logo.png"
            alt="Al Rayees SDN BHD"
            className="adm-brand-logo"
            style={{ border: '1px solid rgba(10,36,25,0.12)' }}
          />
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', margin: 0, color: '#0a2419' }}>
              Al Rayees Admin
            </h1>
            <p className="adm-muted" style={{ margin: 0 }}>Authorized personnel only</p>
          </div>
        </div>

        <form
          id="adm-login-form"
          method="post"
          onSubmit={handleSubmit}
          noValidate
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <div className="adm-field">
            <label htmlFor="adm-pass">Admin Password</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                ref={inputRef}
                id="adm-pass"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                className="adm-input"
                style={{ paddingRight: '2.6rem' }}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                onInput={(e) => setPassword(e.currentTarget.value)}
                placeholder="Enter admin password"
                disabled={submitting}
              />
              <button
                id="adm-pass-toggle"
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  position: 'absolute',
                  right: '0.5rem',
                  background: 'none',
                  border: 0,
                  padding: '0.35rem',
                  cursor: 'pointer',
                  color: '#51655b',
                  display: 'inline-grid',
                  placeItems: 'center',
                  borderRadius: '6px',
                }}
              >
                <EyeIcon visible={showPassword} />
              </button>
            </div>
          </div>

          <p
            id="adm-login-error"
            className="adm-err"
            role="alert"
            style={{ display: error ? 'block' : 'none' }}
          >
            {error}
          </p>

          <button
            id="adm-login-submit"
            type="submit"
            className="adm-btn adm-btn--primary"
            disabled={submitting}
          >
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '1.25rem', textAlign: 'center' }}>
          <Link href="/products" className="adm-muted" style={{ textDecoration: 'underline' }}>
            ← Return to storefront
          </Link>
        </div>
      </div>
    </main>
  );
}
