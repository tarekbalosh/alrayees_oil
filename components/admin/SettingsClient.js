'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AdminShell from './AdminShell';
import FormField from './ui/FormField';
import StatusBadge from './ui/StatusBadge';
import ConfirmDialog from './ui/ConfirmDialog';
import Toast from './ui/Toast';
import {
  IconClock,
  IconCopy,
  IconEye,
  IconKey,
  IconRefresh,
  IconShieldCheck,
  IconSignOut,
} from './ui/AdminIcons';
import {
  MIN_PASSWORD_LENGTH,
  evaluatePasswordStrength,
  validatePasswordChangeInput,
} from '../../lib/adminPasswordPolicy.js';

const AUDIT_LABELS = {
  login_success: { label: 'Sign-in', tone: 'green' },
  login_failed: { label: 'Failed attempt', tone: 'red' },
  login_locked: { label: 'Login locked', tone: 'red' },
  password_changed: { label: 'Password changed', tone: 'green' },
  password_change_failed: { label: 'Failed attempt', tone: 'amber' },
  password_change_locked: { label: 'Change locked', tone: 'red' },
  sessions_revoked: { label: 'All signed out', tone: 'gray' },
};

function fmtFullDateTime(iso) {
  if (!iso) return 'Never changed';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

function fmtRelativeTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const ts = d.getTime();
  if (Number.isNaN(ts)) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86400 * 30) return `${Math.floor(diffSec / 86400)}d ago`;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function RuleIcon({ met }) {
  if (met) {
    return (
      <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true" className="adm-rule-ico is-met">
        <circle cx="8" cy="8" r="7" fill="rgba(44, 125, 82, 0.14)" stroke="#2c7d52" strokeWidth="1.2" />
        <path d="M5 8.2 7 10.2 11.2 6" stroke="#1f6342" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true" className="adm-rule-ico">
      <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.25" />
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
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Password form state (always independent from meta fetch; never prefilled)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // One-time generated password notice (cleared on dismiss/submit)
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
        setLoadError(json.error || 'Could not load session status and security log.');
        return;
      }
      setMeta(json);
      if (json.partialError) {
        setLoadError(json.partialError);
      }
    } catch {
      setLoadError('Network error while loading session status and audit logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
    return () => clearTimeout(toastTimer.current);
  }, [loadSettings]);

  const strength = useMemo(() => evaluatePasswordStrength(newPassword), [newPassword]);
  const strengthLabel = useMemo(() => {
    if (!newPassword) return '';
    if (strength.score <= 1) return 'Weak';
    if (strength.score === 2) return 'Good';
    return 'Strong';
  }, [newPassword, strength.score]);
  const strengthPct = useMemo(() => {
    if (!newPassword) return 0;
    return Math.min(100, Math.max(18, (strength.score / 4) * 100));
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
      showToast('Copied to clipboard', 'success');
    } catch {
      showToast('Copy failed — select and copy manually', 'error');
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
        setFormError(json.error || 'Could not update password.');
        return;
      }

      // Immediately clear sensitive values from UI memory
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setGeneratedOnce('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setFormSuccess('Password updated. Other active sessions were signed out; your current session remains active.');
      showToast('Admin password updated', 'success');
      loadSettings();
    } catch {
      setFormError('Network error while updating password. Please try again.');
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
      showToast(json.error || 'Could not sign out all devices', 'error');
      setRevokeDialogOpen(false);
    } catch {
      showToast('Network error while signing out devices', 'error');
      setRevokeDialogOpen(false);
    } finally {
      setRevoking(false);
    }
  };

  return (
    <AdminShell
      title="Settings"
      subtitle="Admin security, active sessions, and workspace preferences"
    >
      <div className="adm-set-shell">
        {/* 1) Primary centered card: Security — Change Admin Password (always available independently) */}
        <section className="adm-set-card adm-set-card--primary" aria-labelledby="sec-password-heading">
          <div className="adm-set-card-head">
            <div>
              <div className="adm-set-title-row">
                <h2 id="sec-password-heading">Security — Change Admin Password</h2>
                <span
                  className="adm-set-chip"
                  title="Salted scrypt password hashing with timing-safe comparison and CSRF protection"
                >
                  scrypt · CSRF
                </span>
              </div>
              <p>Stored as a salted hash and never viewable or recoverable.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="adm-set-form">
            <FormField
              id="adm-cur-pw"
              label="Current Password"
              required
              error={errors.currentPassword}
            >
              <div className="adm-set-pw-wrap">
                <input
                  id="adm-cur-pw"
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="adm-set-input"
                  aria-invalid={Boolean(errors.currentPassword)}
                  aria-describedby={errors.currentPassword ? 'adm-cur-pw-err' : undefined}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (errors.currentPassword) setErrors((p) => ({ ...p, currentPassword: undefined }));
                  }}
                  disabled={submitting}
                />
                <button
                  type="button"
                  className="adm-set-eye"
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                  aria-pressed={showCurrent}
                  onClick={() => setShowCurrent((v) => !v)}
                >
                  <IconEye visible={showCurrent} size={16} />
                </button>
              </div>
            </FormField>

            <div className="adm-field">
              <div className="adm-set-label-row">
                <label htmlFor="adm-new-pw">
                  New Password<span className="adm-req" aria-hidden="true"> *</span>
                </label>
                <button
                  type="button"
                  className="adm-set-gen-btn"
                  onClick={handleGenerate}
                  disabled={submitting}
                >
                  <IconKey size={13} />
                  <span>Generate strong password</span>
                </button>
              </div>

              <div className="adm-set-pw-wrap">
                <input
                  id="adm-new-pw"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="adm-set-input"
                  aria-invalid={Boolean(errors.newPassword)}
                  aria-describedby={errors.newPassword ? 'adm-new-pw-err adm-pw-rules' : 'adm-pw-rules'}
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
                  className="adm-set-eye"
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  aria-pressed={showNew}
                  onClick={() => setShowNew((v) => !v)}
                >
                  <IconEye visible={showNew} size={16} />
                </button>
              </div>

              {errors.newPassword ? (
                <p id="adm-new-pw-err" className="adm-err" role="alert">{errors.newPassword}</p>
              ) : null}

              {/* Slim 4px strength indicator */}
              {newPassword ? (
                <div className="adm-set-strength" aria-live="polite">
                  <div className="adm-set-strength-track">
                    <div
                      className={`adm-set-strength-fill is-${strength.tone}`}
                      style={{ width: `${strengthPct}%` }}
                    />
                  </div>
                  <span className={`adm-set-strength-txt is-${strength.tone}`}>{strengthLabel}</span>
                </div>
              ) : null}

              {/* One-time generated password notice */}
              {generatedOnce ? (
                <div className="adm-set-gen-note" role="region" aria-label="Generated password notice">
                  <div className="adm-set-gen-top">
                    <span>Save it now in a password manager — shown once.</span>
                    <button
                      type="button"
                      className="adm-set-link-btn"
                      onClick={() => setGeneratedOnce('')}
                    >
                      Dismiss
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
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Compact live requirements checklist */}
              <ul id="adm-pw-rules" className="adm-set-rules" aria-label="Password requirements">
                <li className={strength.checks.minLength ? 'is-met' : undefined}>
                  <RuleIcon met={strength.checks.minLength} />
                  <span>{MIN_PASSWORD_LENGTH}+ characters</span>
                </li>
                <li className={strength.checks.classesCount >= 3 ? 'is-met' : undefined}>
                  <RuleIcon met={strength.checks.classesCount >= 3} />
                  <span>3+ character types</span>
                </li>
                <li className={Boolean(newPassword && newPassword !== currentPassword) ? 'is-met' : undefined}>
                  <RuleIcon met={Boolean(newPassword && newPassword !== currentPassword)} />
                  <span>Different from current</span>
                </li>
                <li className={Boolean(newPassword && newPassword === confirmPassword) ? 'is-met' : undefined}>
                  <RuleIcon met={Boolean(newPassword && newPassword === confirmPassword)} />
                  <span>Confirmation matches</span>
                </li>
              </ul>
            </div>

            <FormField
              id="adm-conf-pw"
              label="Confirm New Password"
              required
              error={errors.confirmPassword}
            >
              <div className="adm-set-pw-wrap">
                <input
                  id="adm-conf-pw"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="adm-set-input"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={errors.confirmPassword ? 'adm-conf-pw-err' : undefined}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: undefined }));
                  }}
                  disabled={submitting}
                />
                <button
                  type="button"
                  className="adm-set-eye"
                  aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                  aria-pressed={showConfirm}
                  onClick={() => setShowConfirm((v) => !v)}
                >
                  <IconEye visible={showConfirm} size={16} />
                </button>
              </div>
            </FormField>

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

            <div className="adm-set-form-foot">
              <button
                type="submit"
                className="adm-set-submit"
                disabled={submitting || !currentPassword || !newPassword || !confirmPassword}
              >
                <IconShieldCheck size={15} />
                <span>{submitting ? 'Updating…' : 'Update Admin Password'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* 2) Secondary cards in a calm 2-column grid (Sessions + Audit Log) */}
        <div className="adm-set-grid">
          <section className="adm-set-card" aria-labelledby="sec-sessions-heading">
            <div className="adm-set-card-head">
              <div>
                <h3 id="sec-sessions-heading">Sessions &amp; Credential Status</h3>
                <p>Manage active admin sign-ins across browsers</p>
              </div>
              {loadError ? (
                <button
                  type="button"
                  className="adm-set-mini-btn"
                  onClick={loadSettings}
                  disabled={loading}
                >
                  <IconRefresh size={13} />
                  <span>Retry</span>
                </button>
              ) : null}
            </div>

            {loadError ? (
              <div className="adm-set-inline-alert is-warn" role="alert">
                <span>{loadError}</span>
              </div>
            ) : null}

            {loading && !meta ? (
              <div className="adm-set-skel-stack" aria-busy="true">
                <span className="adm-skel adm-skel--cell" />
                <span className="adm-skel adm-skel--cell" style={{ width: '62%' }} />
              </div>
            ) : meta ? (
              <div className="adm-set-rows">
                <div className="adm-set-row">
                  <div className="adm-set-row-main">
                    <strong>{meta.security.currentDevice || 'Current browser'}</strong>
                    <span className="adm-set-meta">
                      Session v{meta.security.sessionVersion ?? 1} · {meta.security.storageSource === 'database' ? 'Database credentials' : 'Env seed pending'}
                    </span>
                  </div>
                  <StatusBadge label="Current" tone="green" dot />
                </div>

                <div className="adm-set-row">
                  <div className="adm-set-row-main">
                    <span>Last password change</span>
                    <span className="adm-set-meta" title={fmtFullDateTime(meta.security.passwordChangedAt)}>
                      {meta.security.passwordChangedAt
                        ? `${fmtRelativeTime(meta.security.passwordChangedAt)} (${fmtFullDateTime(meta.security.passwordChangedAt)})`
                        : 'Never changed since initial setup'}
                    </span>
                  </div>
                </div>

                <div className="adm-set-row">
                  <div className="adm-set-row-main">
                    <span>Store environment</span>
                    <span className="adm-set-meta">
                      {meta.environment.storeCurrency} · Fiuu {meta.environment.fiuuEnv}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="adm-set-card-foot">
              <button
                type="button"
                className="adm-set-danger-outline"
                onClick={() => setRevokeDialogOpen(true)}
              >
                <IconSignOut size={14} />
                <span>Sign out of all devices</span>
              </button>
            </div>
          </section>

          <section className="adm-set-card" aria-labelledby="sec-audit-heading">
            <div className="adm-set-card-head">
              <div>
                <h3 id="sec-audit-heading">Security Audit Log</h3>
                <p>Recent sign-ins &amp; password events (masked IP)</p>
              </div>
              <button
                type="button"
                className="adm-set-mini-btn"
                onClick={loadSettings}
                disabled={loading}
                aria-label="Refresh security audit log"
              >
                <IconRefresh size={13} />
                <span>Refresh</span>
              </button>
            </div>

            {loading && !meta ? (
              <div className="adm-set-skel-stack" aria-busy="true">
                <span className="adm-skel adm-skel--cell" />
                <span className="adm-skel adm-skel--cell" />
                <span className="adm-skel adm-skel--cell" style={{ width: '70%' }} />
              </div>
            ) : meta?.auditLogs && meta.auditLogs.length > 0 ? (
              <div className="adm-set-audit-wrap">
                <table className="adm-set-audit-table" aria-label="Security audit log">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>IP</th>
                      <th style={{ textAlign: 'end' }}>When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {meta.auditLogs.slice(0, 8).map((log) => {
                      const info = AUDIT_LABELS[log.action] || { label: log.action, tone: 'gray' };
                      return (
                        <tr key={log.id}>
                          <td>
                            <span className={`adm-set-tag adm-set-tag--${info.tone}`}>{info.label}</span>
                          </td>
                          <td className="adm-mono adm-set-audit-ip">{log.maskedIp}</td>
                          <td
                            style={{ textAlign: 'end' }}
                            className="adm-set-audit-time"
                            title={fmtFullDateTime(log.createdAt)}
                          >
                            {fmtRelativeTime(log.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="adm-set-empty" role="status">
                <span className="adm-set-empty-ico" aria-hidden="true">
                  <IconClock size={17} />
                </span>
                <span>No security events recorded yet</span>
              </div>
            )}
          </section>
        </div>

        {/* 3) Future Settings cards (Coming soon — quiet dashed border, dark green 15px heading) */}
        <div className="adm-set-grid" aria-label="Upcoming settings">
          <section className="adm-set-card adm-set-card--soon">
            <div className="adm-set-title-row">
              <h3>Company Profile &amp; Legal Identity</h3>
              <span className="adm-set-soon-pill">Coming soon</span>
            </div>
            <p className="adm-set-soon-desc">
              Registered SSM details, export address, support contact, and legal policy versions.
            </p>
            <p className="adm-set-soon-note">
              Currently configured in <code>config/legal.js</code> and environment variables.
            </p>
          </section>

          <section className="adm-set-card adm-set-card--soon">
            <div className="adm-set-title-row">
              <h3>Currency, Regional &amp; Alert Preferences</h3>
              <span className="adm-set-soon-pill">Coming soon</span>
            </div>
            <p className="adm-set-soon-desc">
              Currency display preferences, timezone, and owner email or WhatsApp security alerts.
            </p>
            <p className="adm-set-soon-note">
              Store currency is locked to <strong>{meta?.environment?.storeCurrency || 'MYR'}</strong> in <code>config/currency.js</code>.
            </p>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={revokeDialogOpen}
        title="Sign out of all devices?"
        message="Every active admin session across all browsers and devices (including this one) will be signed out immediately."
        confirmLabel="Sign Out All Devices"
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
