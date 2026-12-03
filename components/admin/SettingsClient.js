'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import AdminShell from './AdminShell';
import ConfirmDialog from './ui/ConfirmDialog';
import Toast from './ui/Toast';
import { useAdminI18n } from './AdminI18nProvider';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBuilding,
  IconClock,
  IconCopy,
  IconEye,
  IconGlobe,
  IconKey,
  IconLock,
  IconShieldCheck,
  IconSignOut,
  IconSparkles,
} from './ui/AdminIcons';
import {
  MIN_PASSWORD_LENGTH,
  evaluatePasswordStrength,
  validatePasswordChangeInput,
} from '../../lib/adminPasswordPolicy.js';

function fmtFullDateTime(iso, lang) {
  if (!iso) return lang === 'ar' ? 'لم تتغير بعد' : 'Never changed';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
}

function RuleStatusIcon({ met }) {
  if (met) {
    return (
      <svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true" className="adm-rule-ico is-met">
        <circle cx="8" cy="8" r="6.75" fill="rgba(44, 125, 82, 0.14)" stroke="#2c7d52" strokeWidth="1.25" />
        <path d="M5.2 8.2 7.1 10.1 11 6.1" stroke="#1f6342" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true" className="adm-rule-ico">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5.8 5.8 10.2 10.2M10.2 5.8 5.8 10.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function generateStrongPassword(length = 18) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*()-_=+[]{}';
  const all = upper + lower + digits + symbols;

  const pick = (charset) => {
    const arr = new Uint32Array(1);
    const maxUnbiased = Math.floor(0xffffffff / charset.length) * charset.length;
    let v = 0;
    do {
      window.crypto.getRandomValues(arr);
      v = arr[0];
    } while (v >= maxUnbiased);
    return charset[v % charset.length];
  };

  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export default function SettingsClient() {
  const { lang, isRtl, L } = useAdminI18n();
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [generatedOnce, setGeneratedOnce] = useState('');
  const [copied, setCopied] = useState(false);

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [revoking, setRevoking] = useState(false);

  const [toast, setToast] = useState({ message: '', tone: 'info' });
  const toastTimer = useRef(null);

  const showToast = useCallback((message, tone = 'info') => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast({ message: '', tone: 'info' }), 3800);
  }, []);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/admin/settings', { cache: 'no-store' });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setLoadError(json.error || L('Could not load session status.', 'تعذر تحميل حالة الجلسة.'));
        return;
      }
      setMeta(json);
    } catch {
      setLoadError(L('Network error while loading settings.', 'خطأ في الشبكة أثناء تحميل الإعدادات.'));
    } finally {
      setLoading(false);
    }
  }, [L]);

  useEffect(() => {
    loadSettings();
    return () => clearTimeout(toastTimer.current);
  }, [loadSettings]);

  const strength = useMemo(() => evaluatePasswordStrength(newPassword), [newPassword]);

  const strengthText = useMemo(() => {
    if (!newPassword) return L('Not entered yet', 'لم تُدخل بعد');
    if (strength.score <= 1) return L('Weak', 'ضعيفة');
    if (strength.score === 2) return L('Fair', 'متوسطة');
    if (strength.score === 3) return L('Good', 'جيدة');
    return L('Strong', 'قوية');
  }, [newPassword, strength.score, L]);

  const activeSegments = useMemo(() => {
    if (!newPassword) return 0;
    return Math.min(4, Math.max(1, strength.score));
  }, [newPassword, strength.score]);

  const handleGenerate = () => {
    const pw = generateStrongPassword(18);
    setNewPassword(pw);
    setConfirmPassword(pw);
    setGeneratedOnce(pw);
    setCopied(false);
    setErrors((prev) => ({ ...prev, newPassword: undefined, confirmPassword: undefined }));
    setFormError('');
  };

  const handleCopyGenerated = async () => {
    if (!generatedOnce) return;
    try {
      await navigator.clipboard.writeText(generatedOnce);
      setCopied(true);
      showToast(L('Copied to clipboard', 'تم النسخ إلى الحافظة'), 'success');
    } catch {
      showToast(L('Copy failed — select and copy manually', 'فشل النسخ — انسخها يدوياً'), 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    setFormSuccess('');

    const check = validatePasswordChangeInput({ currentPassword, newPassword, confirmPassword });
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const res = await fetch('/api/admin/settings/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-admin-csrf': '1' },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        if (json.errors) setErrors(json.errors);
        setFormError(json.error || L('Could not update password.', 'تعذر تحديث كلمة السر.'));
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setGeneratedOnce('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setFormSuccess(
        L(
          'Password updated. Other active sessions were signed out; your current session remains active.',
          'تم تحديث كلمة السر. تم تسجيل خروج الجلسات الأخرى مع بقاء جلستك الحالية نشطة.',
        ),
      );
      showToast(L('Admin password updated', 'تم تحديث كلمة سر الإدارة'), 'success');
      loadSettings();
    } catch {
      setFormError(L('Network error while updating password. Please try again.', 'خطأ في الشبكة أثناء تحديث كلمة السر. يرجى المحاولة مرة أخرى.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevokeAll = async () => {
    setRevoking(true);
    try {
      const res = await fetch('/api/admin/settings/sessions/revoke', {
        method: 'POST',
        headers: { 'x-admin-csrf': '1' },
      });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        window.location.href = '/admin/login';
        return;
      }
      showToast(json.error || L('Could not sign out all devices', 'تعذر تسجيل الخروج من كل الأجهزة'), 'error');
      setRevokeDialogOpen(false);
    } catch {
      showToast(L('Network error while signing out devices', 'خطأ في الشبكة أثناء تسجيل الخروج'), 'error');
      setRevokeDialogOpen(false);
    } finally {
      setRevoking(false);
    }
  };

  return (
    <AdminShell
      title={L('Settings', 'الإعدادات')}
      subtitle={L(
        'Admin security, active sessions, and company & platform configuration',
        'أمان لوحة الإدارة، الجلسات النشطة، وإعدادات الشركة والمنصة',
      )}
    >
      <div className="adm-set2-shell">
        {loadError ? (
          <div className="adm-set-inline-alert is-warn" role="alert">
            <span>{loadError}</span>
          </div>
        ) : null}

        {/* 1) Security — Change Password */}
        <section className="adm-set2-card" aria-labelledby="sec-password-heading">
          <div className="adm-set2-card-head">
            <div className="adm-set2-head-main">
              <span className="adm-set2-icon adm-set2-icon--brand" aria-hidden="true">
                <IconShieldCheck size={19} />
              </span>
              <div>
                <h2 id="sec-password-heading">
                  {L('Security — Change Password', 'الأمان — تغيير كلمة السر')}
                </h2>
                <p>
                  {L(
                    'Update the admin dashboard sign-in password. Your current password is encrypted and can never be displayed.',
                    'تحديث كلمة سر دخول لوحة الإدارة. كلمة السر الحالية مشفّرة ولا يمكن عرضها أبداً.',
                  )}
                </p>
              </div>
            </div>
            <span className="adm-set2-meta-pill" title={L('Last password change timestamp', 'تاريخ آخر تغيير لكلمة السر')}>
              <IconClock size={13} />
              <span>
                {L('Last changed:', 'آخر تغيير لكلمة السر:')}{' '}
                {loading && !meta ? '…' : fmtFullDateTime(meta?.security?.passwordChangedAt, lang)}
              </span>
            </span>
          </div>

          <div className="adm-set2-card-body">
            <form onSubmit={handleSubmit} noValidate className="adm-set2-form">
              <div className="adm-set2-field">
                <label htmlFor="adm-cur-pw" className="adm-set2-label">
                  {L('Current Password', 'كلمة السر الحالية')}
                </label>
                <div className="adm-set2-input-wrap">
                  <span className="adm-set2-input-ico" aria-hidden="true">
                    <IconLock size={15} />
                  </span>
                  <input
                    id="adm-cur-pw"
                    type={showCurrent ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="adm-set2-input"
                    placeholder={L('Enter current password', 'أدخل كلمة السر الحالية')}
                    aria-invalid={Boolean(errors.currentPassword)}
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (errors.currentPassword) setErrors((p) => ({ ...p, currentPassword: undefined }));
                    }}
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    className="adm-set2-eye"
                    aria-label={showCurrent ? L('Hide current password', 'إخفاء كلمة السر الحالية') : L('Show current password', 'إظهار كلمة السر الحالية')}
                    aria-pressed={showCurrent}
                    onClick={() => setShowCurrent((v) => !v)}
                  >
                    <IconEye visible={showCurrent} size={16} />
                  </button>
                </div>
                {errors.currentPassword ? (
                  <p className="adm-err" role="alert">{errors.currentPassword}</p>
                ) : null}
              </div>

              <div className="adm-set2-field">
                <div className="adm-set2-label-row">
                  <label htmlFor="adm-new-pw" className="adm-set2-label">
                    {L('New Password', 'كلمة السر الجديدة')}
                  </label>
                  <button
                    type="button"
                    className="adm-set2-gen-btn"
                    onClick={handleGenerate}
                    disabled={submitting}
                  >
                    <IconSparkles size={13} />
                    <span>{L('Generate strong password', 'توليد كلمة سر قوية')}</span>
                  </button>
                </div>

                <div className="adm-set2-input-wrap">
                  <span className="adm-set2-input-ico" aria-hidden="true">
                    <IconKey size={15} />
                  </span>
                  <input
                    id="adm-new-pw"
                    type={showNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="adm-set2-input"
                    placeholder={L('Enter a strong new password', 'أدخل كلمة سر جديدة قوية')}
                    aria-invalid={Boolean(errors.newPassword)}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (generatedOnce && e.target.value !== generatedOnce) setGeneratedOnce('');
                      if (errors.newPassword) setErrors((p) => ({ ...p, newPassword: undefined }));
                    }}
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    className="adm-set2-eye"
                    aria-label={showNew ? L('Hide new password', 'إخفاء كلمة السر الجديدة') : L('Show new password', 'إظهار كلمة السر الجديدة')}
                    aria-pressed={showNew}
                    onClick={() => setShowNew((v) => !v)}
                  >
                    <IconEye visible={showNew} size={16} />
                  </button>
                </div>

                {errors.newPassword ? (
                  <p className="adm-err" role="alert">{errors.newPassword}</p>
                ) : null}

                {/* 4-segment strength bar */}
                <div className="adm-set2-strength" aria-live="polite">
                  <div className="adm-set2-strength-head">
                    <span>{L('Password strength', 'قوة كلمة السر')}</span>
                    <span className={`adm-set2-strength-val${newPassword ? ` is-${strength.tone}` : ''}`}>
                      {strengthText}
                    </span>
                  </div>
                  <div className="adm-set2-strength-segs" aria-hidden="true">
                    {[1, 2, 3, 4].map((seg) => (
                      <span
                        key={seg}
                        className={`adm-set2-seg${seg <= activeSegments ? ` is-on is-${strength.tone}` : ''}`}
                      />
                    ))}
                  </div>
                </div>

                {generatedOnce ? (
                  <div className="adm-set-gen-note" role="region" aria-label={L('Generated password notice', 'تنبيه كلمة السر المولّدة')}>
                    <div className="adm-set-gen-top">
                      <span>{L('Save it now in a password manager — shown once.', 'احفظها الآن في مدير كلمات السر — تُعرض لمرة واحدة.')}</span>
                      <button
                        type="button"
                        className="adm-set-link-btn"
                        onClick={() => setGeneratedOnce('')}
                      >
                        {L('Dismiss', 'إغلاق')}
                      </button>
                    </div>
                    <div className="adm-set-gen-code-row">
                      <code>{generatedOnce}</code>
                      <button
                        type="button"
                        className="adm-set-copy-btn"
                        onClick={handleCopyGenerated}
                      >
                        <IconCopy size={13} />
                        <span>{copied ? L('Copied', 'تم النسخ') : L('Copy', 'نسخ')}</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="adm-set2-field">
                <label htmlFor="adm-conf-pw" className="adm-set2-label">
                  {L('Confirm New Password', 'تأكيد كلمة السر الجديدة')}
                </label>
                <div className="adm-set2-input-wrap">
                  <span className="adm-set2-input-ico" aria-hidden="true">
                    <IconKey size={15} />
                  </span>
                  <input
                    id="adm-conf-pw"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="adm-set2-input"
                    placeholder={L('Re-enter new password', 'أعد إدخال كلمة السر الجديدة')}
                    aria-invalid={Boolean(errors.confirmPassword)}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: undefined }));
                    }}
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    className="adm-set2-eye"
                    aria-label={showConfirm ? L('Hide confirmation password', 'إخفاء تأكيد كلمة السر') : L('Show confirmation password', 'إظهار تأكيد كلمة السر')}
                    aria-pressed={showConfirm}
                    onClick={() => setShowConfirm((v) => !v)}
                  >
                    <IconEye visible={showConfirm} size={16} />
                  </button>
                </div>
                {errors.confirmPassword ? (
                  <p className="adm-err" role="alert">{errors.confirmPassword}</p>
                ) : null}
              </div>

              {/* Password Requirements Box */}
              <div className="adm-set2-rules-box" aria-label={L('Password requirements', 'شروط كلمة السر')}>
                <p className="adm-set2-rules-title">{L('Password Requirements', 'شروط كلمة السر')}</p>
                <ul className="adm-set2-rules-list">
                  <li className={strength.checks.minLength ? 'is-met' : undefined}>
                    <RuleStatusIcon met={strength.checks.minLength} />
                    <span>{L(`At least ${MIN_PASSWORD_LENGTH} characters`, `${MIN_PASSWORD_LENGTH} أحرف أو أرقام على الأقل`)}</span>
                  </li>
                  <li className={strength.checks.classesCount >= 3 ? 'is-met' : undefined}>
                    <RuleStatusIcon met={strength.checks.classesCount >= 3} />
                    <span>{L('At least 3 character types (uppercase, lowercase, number, symbol)', '3 أنواع أحرف على الأقل (كبيرة، صغيرة، أرقام، رموز)')}</span>
                  </li>
                  <li className={Boolean(newPassword && newPassword !== currentPassword) ? 'is-met' : undefined}>
                    <RuleStatusIcon met={Boolean(newPassword && newPassword !== currentPassword)} />
                    <span>{L('Not equal to the current password', 'لا تساوي كلمة السر الحالية')}</span>
                  </li>
                  <li className={Boolean(newPassword && newPassword === confirmPassword) ? 'is-met' : undefined}>
                    <RuleStatusIcon met={Boolean(newPassword && newPassword === confirmPassword)} />
                    <span>{L('Matches the confirm password field', 'تتطابق مع حقل تأكيد كلمة السر')}</span>
                  </li>
                </ul>
              </div>

              {formError ? (
                <div className="adm-set-inline-alert is-error" role="alert" aria-live="assertive">
                  {formError}
                </div>
              ) : null}

              {formSuccess ? (
                <div className="adm-set-inline-alert is-success" role="status" aria-live="polite">
                  {formSuccess}
                </div>
              ) : null}

              <div className="adm-set2-form-actions">
                <button
                  type="submit"
                  className="adm-set2-submit"
                  disabled={submitting || !currentPassword || !newPassword || !confirmPassword}
                >
                  <IconShieldCheck size={16} />
                  <span>{submitting ? L('Updating…', 'جاري التحديث…') : L('Update Password', 'تحديث كلمة السر')}</span>
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* 2) Active Sessions */}
        <section className="adm-set2-card" aria-labelledby="sec-sessions-heading">
          <div className="adm-set2-card-head">
            <div className="adm-set2-head-main">
              <span className="adm-set2-icon adm-set2-icon--danger" aria-hidden="true">
                <IconSignOut size={18} />
              </span>
              <div>
                <h2 id="sec-sessions-heading">{L('Active Sessions', 'الجلسات النشطة')}</h2>
                <p>
                  {L(
                    'Sign out from all browsers and devices currently signed into the admin dashboard, including this device.',
                    'تسجيل الخروج من جميع المتصفحات والأجهزة المسجّل دخولها حالياً إلى لوحة الإدارة، بما فيها هذا الجهاز.',
                  )}
                </p>
              </div>
            </div>
            <span className="adm-set2-meta-pill">
              {L('Active Session Version:', 'إصدار الجلسة النشط:')} #{meta?.security?.sessionVersion ?? 1}
            </span>
          </div>

          <div className="adm-set2-card-body">
            <button
              type="button"
              className="adm-set2-danger-btn"
              onClick={() => setRevokeDialogOpen(true)}
            >
              <IconSignOut size={15} />
              <span>{L('Sign Out of All Devices', 'تسجيل الخروج من كل الأجهزة')}</span>
            </button>
          </div>
        </section>

        {/* 3) Platform & Company Settings */}
        <section className="adm-set2-card" aria-labelledby="sec-platform-heading">
          <div className="adm-set2-card-head">
            <div className="adm-set2-head-main">
              <div>
                <h2 id="sec-platform-heading">{L('Platform & Company Settings', 'إعدادات المنصة والشركة')}</h2>
                <p>
                  {L(
                    'Manage public-facing company details and upcoming platform preferences.',
                    'إدارة بيانات الشركة الظاهرة للزوار وتفضيلات المنصة القادمة.',
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="adm-set2-card-body">
            <div className="adm-set2-platform-grid">
              <Link href="/admin/settings/company" className="adm-set2-tile adm-set2-tile--interactive">
                <div className="adm-set2-tile-left">
                  <span className="adm-set2-icon adm-set2-icon--brand" aria-hidden="true">
                    <IconBuilding size={18} />
                  </span>
                  <div className="adm-set2-tile-copy">
                    <h3>{L('Company & Contact Information', 'بيانات الشركة والتواصل')}</h3>
                    <p>
                      {L(
                        'Company name, address, phone & WhatsApp numbers, legal details, and public branding.',
                        'اسم الشركة والعنوان وأرقام التواصل والواتساب والبيانات القانونية ومعلومات الظهور العام.',
                      )}
                    </p>
                  </div>
                </div>
                <span className="adm-set2-manage-pill">
                  <span>{L('Manage', 'إدارة')}</span>
                  {isRtl ? <IconArrowLeft size={13} /> : <IconArrowRight size={13} />}
                </span>
              </Link>

              <div className="adm-set2-tile adm-set2-tile--soon" aria-disabled="true">
                <div className="adm-set2-tile-left">
                  <span className="adm-set2-icon adm-set2-icon--muted" aria-hidden="true">
                    <IconGlobe size={18} />
                  </span>
                  <div className="adm-set2-tile-copy">
                    <h3>{L('Language & Regional Preferences', 'اللغة والتفضيلات الإقليمية')}</h3>
                    <p>
                      {L(
                        `Default language, currency formatting (${meta?.environment?.storeCurrency || 'MYR'}), and display preferences.`,
                        `اللغة الافتراضية وتنسيق العملة (${meta?.environment?.storeCurrency || 'MYR'}) وإعدادات العرض.`,
                      )}
                    </p>
                  </div>
                </div>
                <span className="adm-set2-soon-pill">{L('Coming soon', 'قريباً')}</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={revokeDialogOpen}
        title={L('Sign out of all devices?', 'تسجيل الخروج من كل الأجهزة؟')}
        message={L(
          'Every active admin session across all browsers and devices (including this one) will be signed out immediately.',
          'سيتم إنهاء جميع جلسات لوحة الإدارة النشطة على كل المتصفحات والأجهزة (بما فيها هذا الجهاز) فوراً.',
        )}
        confirmLabel={L('Sign Out All Devices', 'تسجيل الخروج من الكل')}
        cancelLabel={L('Cancel', 'إلغاء')}
        busy={revoking}
        onConfirm={handleRevokeAll}
        onCancel={() => setRevokeDialogOpen(false)}
      />

      <Toast
        message={toast.message}
        tone={toast.tone}
        onDismiss={() => setToast({ message: '', tone: 'info' })}
      />
    </AdminShell>
  );
}
