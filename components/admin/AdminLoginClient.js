'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

const COPY = {
  ar: {
    dir: 'rtl',
    backHome: 'العودة إلى الموقع الرئيسي',
    switchLang: 'English',
    switchLangAria: 'Switch to English',
    title: 'بوابة الإدارة',
    subtitle: 'دخول محمي بكلمة مرور لإدارة AL RAYEES SDN BHD.',
    passwordLabel: 'كلمة مرور الإدارة',
    passwordPlaceholder: 'أدخل كلمة مرور لوحة التحكم',
    showPassword: 'إظهار كلمة المرور',
    hidePassword: 'إخفاء كلمة المرور',
    submit: 'تسجيل الدخول إلى لوحة التحكم',
    submitting: 'جاري تسجيل الدخول…',
    emptyError: 'يرجى إدخال كلمة مرور الإدارة.',
    failedError: 'فشل تسجيل الدخول. تحقق من كلمة المرور وحاول مجدداً.',
    networkError: 'تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى.',
    footer: 'إدارة متجر AL RAYEES SDN BHD',
    homeHref: '/ar',
  },
  en: {
    dir: 'ltr',
    backHome: 'Back to Main Site',
    switchLang: 'العربية',
    switchLangAria: 'التبديل إلى العربية',
    title: 'Admin Portal',
    subtitle: 'Password-protected access to manage AL RAYEES SDN BHD.',
    passwordLabel: 'Admin Password',
    passwordPlaceholder: 'Enter dashboard password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    submit: 'Sign In to Dashboard',
    submitting: 'Signing in…',
    emptyError: 'Please enter the admin password.',
    failedError: 'Sign in failed. Please check your password and try again.',
    networkError: 'Unable to reach the server. Please try again.',
    footer: 'AL RAYEES SDN BHD Store Administration',
    homeHref: '/en',
  },
};

function EyeIcon({ visible }) {
  if (visible) {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M2.5 12h19" />
      <path d="M12 2.5a14.5 14.5 0 0 1 0 19 14.5 14.5 0 0 1 0-19z" />
    </svg>
  );
}

function ArrowIcon({ rtl }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="adm-login-arrow"
      style={rtl ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="M9.5 12.2l1.8 1.8 3.6-3.8" />
    </svg>
  );
}

export default function AdminLoginClient() {
  const inputRef = useRef(null);
  const [lang, setLang] = useState('ar');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const t = COPY[lang] || COPY.ar;
  const isRtl = t.dir === 'rtl';

  useEffect(() => {
    try {
      const saved =
        window.localStorage.getItem('adm_lang') ||
        window.localStorage.getItem('adm_login_lang');
      if (saved === 'en' || saved === 'ar') {
        setLang(saved);
      }
    } catch {
      // ignore storage errors
    }
    if (inputRef.current && inputRef.current.value) {
      setPassword(inputRef.current.value);
    }
  }, []);

  const toggleLang = () => {
    const next = lang === 'ar' ? 'en' : 'ar';
    setLang(next);
    setError('');
    try {
      window.localStorage.setItem('adm_lang', next);
      window.localStorage.setItem('adm_login_lang', next);
    } catch {
      // ignore storage errors
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const livePassword = password || inputRef.current?.value || '';
    if (!livePassword) {
      setError(t.emptyError);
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
        setError(data.error || t.failedError);
        setSubmitting(false);
        return;
      }
      window.location.href = '/admin';
    } catch {
      setError(t.networkError);
      setSubmitting(false);
    }
  };

  return (
    <main
      className={`adm-login-page${isRtl ? ' is-rtl' : ' is-ltr'}`}
      dir={t.dir}
      lang={lang}
    >
      {/* Background image + atmospheric vignette & warm ambient glows */}
      <div className="adm-login-bg" aria-hidden="true">
        <div className="adm-login-bg-img" />
        <div className="adm-login-bg-overlay" />
        <div className="adm-login-glow adm-login-glow--tr" />
        <div className="adm-login-glow adm-login-glow--bl" />
      </div>

      {/* Floating top bar */}
      <header className="adm-login-topbar">
        <Link href={t.homeHref} className="adm-login-pill">
          <HomeIcon />
          <span>{t.backHome}</span>
        </Link>

        <button
          type="button"
          onClick={toggleLang}
          className="adm-login-pill adm-login-pill--lang"
          aria-label={t.switchLangAria}
        >
          <GlobeIcon />
          <span>{t.switchLang}</span>
        </button>
      </header>

      {/* Centered glassmorphic card */}
      <section className="adm-login-stage" aria-label={t.title}>
        <div className="adm-login-card">
          <div className="adm-login-logo-box">
            <img
              src="/assets/images/al_rayees_sdn_bhd_logo.png"
              alt="Al Rayees SDN BHD"
              className="adm-login-logo"
            />
          </div>

          <h1 className="adm-login-title">{t.title}</h1>
          <p className="adm-login-subtitle">{t.subtitle}</p>

          <form
            id="adm-login-form"
            method="post"
            onSubmit={handleSubmit}
            noValidate
            className="adm-login-form"
          >
            <div className="adm-login-field">
              <label htmlFor="adm-pass" className="adm-login-label">
                {t.passwordLabel}
              </label>
              <div className="adm-login-input-wrap">
                <span className="adm-login-input-icon" aria-hidden="true">
                  <LockIcon />
                </span>
                <input
                  ref={inputRef}
                  id="adm-pass"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  className="adm-login-input"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  onInput={(e) => setPassword(e.currentTarget.value)}
                  placeholder={t.passwordPlaceholder}
                  disabled={submitting}
                />
                <button
                  id="adm-pass-toggle"
                  type="button"
                  aria-label={showPassword ? t.hidePassword : t.showPassword}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                  className="adm-login-eye-btn"
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>
            </div>

            <p
              id="adm-login-error"
              className="adm-login-error"
              role="alert"
              style={{ display: error ? 'block' : 'none' }}
            >
              {error}
            </p>

            <button
              id="adm-login-submit"
              type="submit"
              className="adm-login-submit"
              disabled={submitting}
            >
              <span>{submitting ? t.submitting : t.submit}</span>
              {!submitting && <ArrowIcon rtl={isRtl} />}
            </button>
          </form>

          <div className="adm-login-footer">
            <ShieldIcon />
            <span>{t.footer}</span>
          </div>
        </div>
      </section>
    </main>
  );
}
