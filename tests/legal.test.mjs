import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRENCY } from '../data/pricing.js';
import {
  COMPANY_LEGAL_CONFIG,
  LEGAL_POLICIES_VERSION,
  POLICY_TIMELINES,
  assertLegalConfigReady,
  buildCompanyLegalConfig,
  formatLegalField,
  validateLegalConfig,
} from '../config/legal.js';

test('COMPANY_LEGAL_CONFIG stays synced with data/pricing.js currency and required company details', () => {
  assert.equal(COMPANY_LEGAL_CONFIG.currencyCode, CURRENCY);
  assert.equal(COMPANY_LEGAL_CONFIG.companyName, 'Al Rayees SDN BHD');
  assert.equal(COMPANY_LEGAL_CONFIG.ssmNumber, '202501016344 (1618413-W)');
  assert.ok(LEGAL_POLICIES_VERSION.length >= 8);

  const report = validateLegalConfig(COMPANY_LEGAL_CONFIG);
  assert.equal(report.ok, true);
  assert.deepEqual(report.missingFields, []);
  assert.ok(report.reviewItems.length > 0);
});

test('missing required legal fields render [TODO] in dev and throw in production', () => {
  const broken = buildCompanyLegalConfig({ ssmNumber: '', email: '[TODO: add email]' });
  assert.equal(formatLegalField(broken, 'ssmNumber', 'SSM Number'), '[TODO: SSM Number]');
  assert.equal(formatLegalField(broken, 'email', 'Email'), '[TODO: Email]');

  const devReport = assertLegalConfigReady(broken, { nodeEnv: 'development' });
  assert.equal(devReport.ok, false);
  assert.deepEqual(devReport.missingFields, ['ssmNumber', 'email']);

  assert.throws(
    () => assertLegalConfigReady(broken, { nodeEnv: 'production' }),
    /missing required company field\(s\): ssmNumber, email/,
  );
});

test('POLICY_TIMELINES centralizes all policy durations with [REVIEW] metadata', () => {
  for (const key of [
    'damageReportHours',
    'returnClaimDays',
    'cancellationBeforeDispatchHours',
    'refundProcessingBusinessDays',
    'orderVerificationBusinessDays',
    'domesticDeliveryBusinessDays',
    'internationalShippingDays',
    'dataRetentionYears',
    'pdpaResponseDays',
  ]) {
    assert.ok(POLICY_TIMELINES[key], `Missing timeline ${key}`);
    assert.ok(POLICY_TIMELINES[key].value != null);
    assert.equal(POLICY_TIMELINES[key].review, true);
  }
});
