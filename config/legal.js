import { CURRENCY } from '../data/pricing.js';

/**
 * Single source of truth for all legal policy company details, version tracking,
 * and configurable policy timelines.
 *
 * - Bump `LEGAL_POLICIES_VERSION` and `LEGAL_LAST_UPDATED_ISO` whenever policy text changes.
 * - Never hardcode company details, SSM numbers, emails, phone numbers, addresses,
 *   currency codes, or durations inside policy page components.
 * - Any required company field that is empty/missing renders as `[TODO: ...]` in
 *   development and blocks production builds via `assertLegalConfigReady()`.
 * - All suggested durations/timelines are marked `review: true` (`[REVIEW]`) until
 *   confirmed by management & legal counsel.
 */

export const LEGAL_POLICIES_VERSION = '2026-11-27-v1';
export const LEGAL_LAST_UPDATED_ISO = '2026-11-27';
export const LEGAL_LAST_UPDATED = Object.freeze({
  en: '27 November 2026',
  ar: '27 نوفمبر 2026',
});

const CURRENCY_META = {
  MYR: {
    code: 'MYR',
    nameEn: 'Malaysian Ringgit (MYR)',
    nameAr: 'الرينغيت الماليزي (MYR)',
  },
  USD: {
    code: 'USD',
    nameEn: 'United States Dollar (USD)',
    nameAr: 'الدولار الأمريكي (USD)',
  },
  SGD: {
    code: 'SGD',
    nameEn: 'Singapore Dollar (SGD)',
    nameAr: 'الدولار السنغافوري (SGD)',
  },
};

function readEnv(key, fallback = '') {
  const val = typeof process !== 'undefined' && process.env ? process.env[key] : undefined;
  if (typeof val === 'string' && val.trim().length > 0) {
    return val.trim();
  }
  return fallback;
}

export function getCurrencyMeta(code = CURRENCY) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) {
    return { code: '', nameEn: '', nameAr: '' };
  }
  return (
    CURRENCY_META[normalized] || {
      code: normalized,
      nameEn: normalized,
      nameAr: normalized,
    }
  );
}

export function buildCompanyLegalConfig(overrides = {}) {
  const currencyCode = overrides.currencyCode ?? readEnv('COMPANY_CURRENCY', CURRENCY);
  const currencyMeta = getCurrencyMeta(currencyCode);

  const primaryEmail = overrides.email ?? readEnv('COMPANY_EMAIL', 'info@alrayeesmy.com');
  const refundEmailEnv = readEnv('COMPANY_REFUND_EMAIL', '');
  const privacyEmailEnv = readEnv('COMPANY_PRIVACY_EMAIL', '');
  const dpoNameEnv = readEnv('COMPANY_DPO_NAME', '');

  return {
    companyName: overrides.companyName ?? readEnv('COMPANY_LEGAL_NAME', 'Al Rayees SDN BHD'),
    storeName: overrides.storeName ?? readEnv('COMPANY_STORE_NAME', 'Al Rayees SDN BHD'),
    ssmNumber: overrides.ssmNumber ?? readEnv('COMPANY_SSM_NUMBER', '202401023963 (1569812-A)'),
    email: primaryEmail,
    refundEmail: overrides.refundEmail ?? (refundEmailEnv || primaryEmail),
    refundEmailNeedsReview: !refundEmailEnv,
    privacyEmail: overrides.privacyEmail ?? (privacyEmailEnv || primaryEmail),
    privacyEmailNeedsReview: !privacyEmailEnv,
    dpoNameEn: overrides.dpoNameEn ?? (dpoNameEnv || 'Data Protection Officer'),
    dpoNameAr: overrides.dpoNameAr ?? (dpoNameEnv || 'مسؤول حماية البيانات الشخصية'),
    dpoNameNeedsReview: !dpoNameEnv,
    phone: overrides.phone ?? readEnv('COMPANY_PHONE', '+60 11 6820 6810'),
    phoneHref: overrides.phoneHref ?? readEnv('COMPANY_PHONE_HREF', '+601168206810'),
    fax: overrides.fax ?? readEnv('COMPANY_FAX', '+60 3 4266 2961'),
    whatsappUrl: overrides.whatsappUrl ?? readEnv('COMPANY_WHATSAPP_URL', 'https://wa.me/601168206810'),
    address:
      overrides.address ??
      readEnv(
        'COMPANY_REGISTERED_ADDRESS',
        'B6-M, Jalan Selaman 1, Dataran Palma, 68000 Ampang, Selangor, Malaysia',
      ),
    websiteUrl: overrides.websiteUrl ?? readEnv('COMPANY_WEBSITE_URL', 'https://www.alrayeesmy.com'),
    websiteDisplay: overrides.websiteDisplay ?? readEnv('COMPANY_WEBSITE_DISPLAY', 'www.alrayeesmy.com'),
    businessHoursEn:
      overrides.businessHoursEn ??
      'Monday–Friday: 8:00 AM – 6:00 PM MYT; Saturday: 9:00 AM – 1:00 PM MYT (Closed Sundays & Malaysian Public Holidays)',
    businessHoursAr:
      overrides.businessHoursAr ??
      'الإثنين – الجمعة: 8:00 صباحًا – 6:00 مساءً بتوقيت ماليزيا؛ السبت: 9:00 صباحًا – 1:00 ظهرًا بتوقيت ماليزيا (مغلق يوم الأحد والعطلات الرسمية في ماليزيا)',
    governingCountryEn: overrides.governingCountryEn ?? 'Malaysia',
    governingCountryAr: overrides.governingCountryAr ?? 'ماليزيا',
    currencyCode: currencyMeta.code,
    currencyNameEn: currencyMeta.nameEn,
    currencyNameAr: currencyMeta.nameAr,
  };
}

/**
 * Editable policy timelines and numeric thresholds.
 * Every value below is marked `review: true` (`[REVIEW]`) as a provisional template
 * suggestion — verify and adjust with company operations & legal counsel before go-live.
 */
export const POLICY_TIMELINES = Object.freeze({
  damageReportHours: Object.freeze({
    value: 48,
    unitEn: 'hours',
    unitAr: 'ساعة',
    review: true,
    note: 'Deadline after receipt/delivery to report visible damage, leakage, shortage, or wrong items.',
  }),
  returnClaimDays: Object.freeze({
    value: 7,
    unitEn: 'calendar days',
    unitAr: 'أيام تقويمية',
    review: true,
    note: 'Maximum window from delivery to submit eligible non-perishable defect/wrong-item return claims.',
  }),
  cancellationBeforeDispatchHours: Object.freeze({
    value: 24,
    unitEn: 'hours',
    unitAr: 'ساعة',
    review: true,
    note: 'Suggested window after payment (and strictly before dispatch/loading) to request cancellation.',
  }),
  refundProcessingBusinessDays: Object.freeze({
    value: '7–14',
    unitEn: 'business days',
    unitAr: 'يوم عمل',
    review: true,
    note: 'Processing time after refund approval to return funds to original payment method or bank account.',
  }),
  orderVerificationBusinessDays: Object.freeze({
    value: '1–3',
    unitEn: 'business days',
    unitAr: 'أيام عمل',
    review: true,
    note: 'Order verification, compliance screening, and dispatch/export scheduling lead time.',
  }),
  domesticDeliveryBusinessDays: Object.freeze({
    value: '3–7',
    unitEn: 'business days',
    unitAr: 'أيام عمل',
    review: true,
    note: 'Estimated domestic delivery timeframe within Malaysia after dispatch.',
  }),
  internationalShippingDays: Object.freeze({
    value: '14–45',
    unitEn: 'calendar days',
    unitAr: 'يومًا تقويميًا',
    review: true,
    note: 'Estimated international export transit window depending on destination port, freight mode, and customs.',
  }),
  dataRetentionYears: Object.freeze({
    value: 7,
    unitEn: 'years',
    unitAr: 'سنوات',
    review: true,
    note: 'Commercial, tax, and transaction record retention period under Malaysian statutory requirements.',
  }),
  pdpaResponseDays: Object.freeze({
    value: 21,
    unitEn: 'calendar days',
    unitAr: 'يومًا تقويميًا',
    review: true,
    note: 'Response timeframe for Personal Data Access / Correction requests under Malaysia PDPA 2010 (ss. 31 & 35).',
  }),
});

export const REQUIRED_COMPANY_FIELDS = Object.freeze([
  'companyName',
  'ssmNumber',
  'email',
  'phone',
  'address',
  'websiteUrl',
  'currencyCode',
]);

function isMissingOrTodo(value) {
  if (value == null) return true;
  const s = String(value).trim();
  return s.length === 0 || s.includes('[TODO');
}

export function formatLegalField(config, key, label = key) {
  const val = config?.[key];
  if (isMissingOrTodo(val)) {
    return `[TODO: ${label}]`;
  }
  return String(val).trim();
}

export function validateLegalConfig(config = buildCompanyLegalConfig(), timelines = POLICY_TIMELINES) {
  const missingFields = [];
  for (const key of REQUIRED_COMPANY_FIELDS) {
    if (isMissingOrTodo(config?.[key])) {
      missingFields.push(key);
    }
  }

  const reviewItems = [];
  for (const [key, entry] of Object.entries(timelines)) {
    if (entry?.review) {
      reviewItems.push({ key, value: entry.value, unit: entry.unitEn, note: entry.note });
    }
  }
  if (config?.dpoNameNeedsReview) {
    reviewItems.push({
      key: 'dpoName',
      value: config.dpoNameEn,
      unit: 'contact',
      note: 'Confirm named Data Protection Officer or keep generic designation (set COMPANY_DPO_NAME to override).',
    });
  }
  if (config?.refundEmailNeedsReview) {
    reviewItems.push({
      key: 'refundEmail',
      value: config.refundEmail,
      unit: 'email',
      note: 'Using primary company email for refund claims (set COMPANY_REFUND_EMAIL to use a dedicated mailbox).',
    });
  }
  if (config?.privacyEmailNeedsReview) {
    reviewItems.push({
      key: 'privacyEmail',
      value: config.privacyEmail,
      unit: 'email',
      note: 'Using primary company email for PDPA requests (set COMPANY_PRIVACY_EMAIL to use a dedicated mailbox).',
    });
  }

  return {
    ok: missingFields.length === 0,
    missingFields,
    reviewItems,
  };
}

/**
 * Guard invoked by legal pages so blank/TODO required company fields cannot be
 * silently shipped to production.
 */
export function assertLegalConfigReady(
  config = buildCompanyLegalConfig(),
  { nodeEnv = process.env.NODE_ENV, timelines = POLICY_TIMELINES } = {},
) {
  const report = validateLegalConfig(config, timelines);
  if (!report.ok && nodeEnv === 'production') {
    throw new Error(
      `[LegalConfig] Refusing to render/build legal pages in production with missing required company field(s): ${report.missingFields.join(', ')}. Populate config/legal.js or the corresponding COMPANY_* environment variables.`,
    );
  }
  return report;
}

export const COMPANY_LEGAL_CONFIG = Object.freeze(buildCompanyLegalConfig());
