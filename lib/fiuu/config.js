// Server-side Fiuu (Razer Merchant Services) configuration loader & validator.
// IMPORTANT: Never import this file from a Client Component ('use client').
// Reads env vars lazily at request time (never throws during `next build`),
// and never logs or exposes secret values in errors.

const VALID_ENVS = new Set(['sandbox', 'production']);

const HPP_BASE = {
  sandbox: 'https://sandbox-payment.fiuu.com/RMS/pay',
  production: 'https://pay.fiuu.com/RMS/pay',
};

export function getFiuuConfig(envSource = process.env) {
  const merchantId = String(envSource.FIUU_MERCHANT_ID || '').trim();
  const verifyKey = String(envSource.FIUU_VERIFY_KEY || '').trim();
  const secretKey = String(envSource.FIUU_SECRET_KEY || '').trim();
  const env = String(envSource.FIUU_ENV || '').trim().toLowerCase();

  const missing = [];
  if (!merchantId) missing.push('FIUU_MERCHANT_ID');
  if (!verifyKey) missing.push('FIUU_VERIFY_KEY');
  if (!secretKey) missing.push('FIUU_SECRET_KEY');
  if (!env) missing.push('FIUU_ENV');

  if (missing.length > 0) {
    throw new Error(`Fiuu configuration error: missing required environment variable(s): ${missing.join(', ')}.`);
  }

  if (!VALID_ENVS.has(env)) {
    throw new Error('Fiuu configuration error: FIUU_ENV must be either "sandbox" or "production".');
  }

  const extendedVcode = String(envSource.FIUU_EXTENDED_VCODE ?? 'true').trim().toLowerCase() !== 'false';

  return Object.freeze({
    merchantId,
    verifyKey,
    secretKey,
    env,
    isSandbox: env === 'sandbox',
    extendedVcode,
    paymentUrl: `${HPP_BASE[env]}/${encodeURIComponent(merchantId)}/`,
  });
}

export function getFiuuPublicStatus(envSource = process.env) {
  try {
    const cfg = getFiuuConfig(envSource);
    return { configured: true, sandbox: cfg.isSandbox };
  } catch {
    return { configured: false, sandbox: true };
  }
}
