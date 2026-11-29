// Shared client-safe password validation rules & strength estimator for Admin Settings.
// Never logs, stores, or echoes any password value.

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;

const COMMON_PASSWORDS = new Set([
  'password1234',
  'password12345',
  'password123456',
  '123456789012',
  '1234567890123',
  'qwertyuiop12',
  'qwerty123456',
  'admin1234567',
  'admin12345678',
  'administrator1',
  'letmein12345',
  'welcome12345',
  'alrayees2025',
  'alrayees2026',
  'alrayeesadmin',
  'alrayees1234',
  'changeme1234',
  'iloveyou1234',
  'abc123456789',
  '000000000000',
  '111111111111',
  'aaaaaaaaaaaa',
  'p@ssw0rd1234',
  'passw0rd1234',
]);

export function evaluatePasswordStrength(password = '') {
  const s = String(password || '');
  const hasLower = /[a-z]/.test(s);
  const hasUpper = /[A-Z]/.test(s);
  const hasDigit = /[0-9]/.test(s);
  const hasSymbol = /[^A-Za-z0-9\s]/.test(s);
  const classes = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;

  let score = 0;
  if (s.length >= MIN_PASSWORD_LENGTH) score += 1;
  if (s.length >= 16) score += 1;
  if (classes >= 3) score += 1;
  if (classes === 4 && s.length >= 14) score += 1;

  const lowered = s.toLowerCase().replace(/\s+/g, '');
  if (COMMON_PASSWORDS.has(lowered) || /(.)\1{4,}/.test(s)) {
    score = Math.min(score, 1);
  }

  const labels = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];
  const tones = ['red', 'red', 'amber', 'green', 'green'];
  return {
    score,
    label: s.length === 0 ? '' : labels[score],
    tone: tones[score],
    checks: {
      minLength: s.length >= MIN_PASSWORD_LENGTH,
      hasLower,
      hasUpper,
      hasDigit,
      hasSymbol,
      classesCount: classes,
    },
  };
}

export function validatePasswordChangeInput({ currentPassword, newPassword, confirmPassword }) {
  const errors = {};
  const cur = typeof currentPassword === 'string' ? currentPassword : '';
  const next = typeof newPassword === 'string' ? newPassword : '';
  const conf = typeof confirmPassword === 'string' ? confirmPassword : '';

  if (!cur) {
    errors.currentPassword = 'Current password is required.';
  }

  if (next.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  } else if (next.length > MAX_PASSWORD_LENGTH) {
    errors.newPassword = `New password must be at most ${MAX_PASSWORD_LENGTH} characters.`;
  } else if (cur && next === cur) {
    errors.newPassword = 'New password must be different from the current password.';
  } else {
    const lowered = next.toLowerCase().replace(/\s+/g, '');
    if (COMMON_PASSWORDS.has(lowered) || lowered.includes('alrayees123') || lowered.includes('password123')) {
      errors.newPassword = 'This password is too common. Choose a stronger, unique password.';
    } else if (/(.)\1{5,}/.test(next)) {
      errors.newPassword = 'Avoid repeating the same character many times.';
    } else {
      const strength = evaluatePasswordStrength(next);
      if (strength.checks.classesCount < 3) {
        errors.newPassword = 'Include at least 3 of: uppercase, lowercase, numbers, and symbols.';
      }
    }
  }

  if (!conf) {
    errors.confirmPassword = 'Please confirm the new password.';
  } else if (next !== conf) {
    errors.confirmPassword = 'Password confirmation does not match.';
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
  };
}
