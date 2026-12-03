'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import AdminShell from './AdminShell';
import Toast from './ui/Toast';
import { useAdminI18n } from './AdminI18nProvider';
import {
  IconAlert,
  IconArrowLeft,
  IconArrowRight,
  IconBuilding,
  IconCheck,
  IconClock,
  IconExternal,
  IconFileText,
  IconMapPin,
  IconPhone,
  IconRefresh,
  IconShare,
} from './ui/AdminIcons';

const COUNTRY_CODES = [
  { code: '+60', labelEn: 'Malaysia (+60)', labelAr: 'ماليزيا (+60)' },
  { code: '+971', labelEn: 'UAE (+971)', labelAr: 'الإمارات (+971)' },
  { code: '+966', labelEn: 'Saudi Arabia (+966)', labelAr: 'السعودية (+966)' },
  { code: '+65', labelEn: 'Singapore (+65)', labelAr: 'سنغافورة (+65)' },
  { code: '+974', labelEn: 'Qatar (+974)', labelAr: 'قطر (+974)' },
  { code: '+965', labelEn: 'Kuwait (+965)', labelAr: 'الكويت (+965)' },
  { code: '+962', labelEn: 'Jordan (+962)', labelAr: 'الأردن (+962)' },
  { code: '+20', labelEn: 'Egypt (+20)', labelAr: 'مصر (+20)' },
  { code: '+90', labelEn: 'Turkey (+90)', labelAr: 'تركيا (+90)' },
  { code: '+44', labelEn: 'UK (+44)', labelAr: 'المملكة المتحدة (+44)' },
  { code: '+1', labelEn: 'US / Canada (+1)', labelAr: 'أمريكا / كندا (+1)' },
];

const LOGO_PRESETS = {
  primary: [
    { labelEn: 'Main Brand Logo', labelAr: 'الشعار الرئيسي', value: '/assets/images/al_rayees_sdn_bhd_logo.png' },
    { labelEn: 'App Icon 512', labelAr: 'أيقونة 512', value: '/assets/images/icon-512.png' },
  ],
  dark: [
    { labelEn: 'Main Brand Logo', labelAr: 'الشعار الرئيسي', value: '/assets/images/al_rayees_sdn_bhd_logo.png' },
    { labelEn: 'App Icon 192', labelAr: 'أيقونة 192', value: '/assets/images/icon-192.png' },
  ],
  favicon: [
    { labelEn: 'Default Favicon', labelAr: 'الأيقونة الافتراضية', value: '/assets/images/favicon_icon.png' },
    { labelEn: 'Icon 192', labelAr: 'أيقونة 192', value: '/assets/images/icon-192.png' },
  ],
};

function fmtUpdatedAt(iso, lang) {
  if (!iso) return lang === 'ar' ? 'لم يُحفظ بعد' : 'Not saved yet';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function buildWhatsAppTestUrl(countryCode, rawNumber) {
  const digits = String(rawNumber || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  const ccDigits = String(countryCode || '').replace(/[^\d]/g, '');
  const full = digits.startsWith(ccDigits) ? digits : `${ccDigits}${digits.replace(/^0+/, '')}`;
  return `https://wa.me/${full}`;
}

export default function CompanySettingsClient({
  initialSettings,
  initialUpdatedAt,
  initialUpdatedBy,
}) {
  const { lang, isRtl, L } = useAdminI18n();
  const [savedSnapshot, setSavedSnapshot] = useState(initialSettings);
  const [form, setForm] = useState(initialSettings);
  const [updatedAt, setUpdatedAt] = useState(initialUpdatedAt);
  const [updatedBy, setUpdatedBy] = useState(initialUpdatedBy || 'admin');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [toast, setToast] = useState({ message: '', tone: 'info' });
  const toastTimer = useRef(null);

  const showToast = useCallback((message, tone = 'info') => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast({ message: '', tone: 'info' }), 3800);
  }, []);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(savedSnapshot),
    [form, savedSnapshot],
  );

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (formError) setFormError('');
  };

  const handleReset = () => {
    setForm(savedSnapshot);
    setErrors({});
    setFormError('');
    showToast(L('Unsaved changes discarded', 'تم التراجع عن التغييرات غير المحفوظة'), 'info');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrors({});
    setFormError('');

    try {
      const res = await fetch('/api/admin/settings/company', {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          'x-admin-csrf': '1',
        },
        body: JSON.stringify(form),
      });

      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }

      const json = await res.json();
      if (!res.ok || !json.ok) {
        if (json.errors) setErrors(json.errors);
        setFormError(json.error || L('Could not save company settings.', 'تعذر حفظ بيانات الشركة.'));
        showToast(json.error || L('Validation failed', 'يرجى تصحيح الحقول المطلوبة'), 'error');
        return;
      }

      setForm(json.settings);
      setSavedSnapshot(json.settings);
      setUpdatedAt(json.updatedAt);
      setUpdatedBy(json.updatedBy || 'admin');
      showToast(L('Company & contact settings saved', 'تم حفظ بيانات الشركة والتواصل بنجاح'), 'success');
    } catch {
      setFormError(L('Network error while saving settings. Please try again.', 'خطأ في الشبكة أثناء حفظ الإعدادات. يرجى المحاولة مرة أخرى.'));
      showToast(L('Network error while saving settings', 'خطأ في الشبكة أثناء الحفظ'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const primaryWaUrl = buildWhatsAppTestUrl(form.whatsappCountryCode, form.whatsappNumber);
  const salesWaUrl = buildWhatsAppTestUrl(form.salesWhatsappCountryCode, form.salesWhatsappNumber);

  return (
    <AdminShell
      title={L('Company & Contact Information', 'بيانات الشركة والتواصل')}
      subtitle={L(
        'Edit brand identity, contact channels, address, business hours, social links, and legal details',
        'عدّل هوية العلامة التجارية وقنوات التواصل والعنوان وساعات العمل والروابط الاجتماعية والبيانات القانونية',
      )}
      topbarActions={
        <span className="adm-set2-meta-pill">
          <IconClock size={13} />
          <span>
            {L('Last updated:', 'آخر تحديث:')} {fmtUpdatedAt(updatedAt, lang)}
            {updatedBy ? ` (${updatedBy})` : ''}
          </span>
        </span>
      }
    >
      <form onSubmit={handleSave} noValidate className="adm-co-shell">
        <div className="adm-co-top-nav">
          <Link href="/admin/settings" className="adm-co-back-link">
            {isRtl ? <IconArrowRight size={15} /> : <IconArrowLeft size={15} />}
            <span>{L('Back to Settings', 'العودة إلى الإعدادات')}</span>
          </Link>
        </div>

        <div className="adm-co-info-banner" role="note">
          <IconAlert size={15} />
          <span>
            {L(
              'Payment gateway keys, database URLs, and API secrets are never edited here — they remain protected in environment variables only.',
              'لا تُعرض هنا أي أسرار من مفاتيح الدفع أو قواعد البيانات — تبقى محمية في متغيرات البيئة فقط.',
            )}
          </span>
        </div>

        {formError ? (
          <div className="adm-set-inline-alert is-error" role="alert">
            {formError}
          </div>
        ) : null}

        {/* 1) Identity */}
        <section className="adm-set2-card" aria-labelledby="co-identity-heading">
          <div className="adm-set2-card-head">
            <div className="adm-set2-head-main">
              <span className="adm-set2-icon adm-set2-icon--brand" aria-hidden="true">
                <IconBuilding size={18} />
              </span>
              <div>
                <h2 id="co-identity-heading">{L('Identity', 'الهوية')}</h2>
                <p>
                  {L(
                    'Brand name in both languages, short description, and logo & favicon asset paths.',
                    'اسم العلامة التجارية باللغتين، والوصف المختصر، ومسارات الشعار والأيقونة.',
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="adm-set2-card-body adm-co-stack">
            <div className="adm-co-grid-2">
              <div className="adm-set2-field">
                <label htmlFor="co-brand-en" className="adm-set2-label">
                  {L('Brand Name (English)', 'اسم العلامة (بالإنجليزية)')} <span className="adm-req">*</span>
                </label>
                <input
                  id="co-brand-en"
                  type="text"
                  dir="ltr"
                  className="adm-co-input"
                  value={form.brandNameEn}
                  onChange={(e) => setField('brandNameEn', e.target.value)}
                  aria-invalid={Boolean(errors.brandNameEn)}
                  placeholder="Al Rayees SDN BHD"
                />
                {errors.brandNameEn ? <p className="adm-err">{errors.brandNameEn}</p> : null}
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-brand-ar" className="adm-set2-label">
                  {L('Brand Name (Arabic)', 'اسم العلامة (بالعربية)')} <span className="adm-req">*</span>
                </label>
                <input
                  id="co-brand-ar"
                  type="text"
                  dir="rtl"
                  className="adm-co-input adm-co-input--ar"
                  value={form.brandNameAr}
                  onChange={(e) => setField('brandNameAr', e.target.value)}
                  aria-invalid={Boolean(errors.brandNameAr)}
                  placeholder="الريس للتجارة الدولية"
                />
                {errors.brandNameAr ? <p className="adm-err">{errors.brandNameAr}</p> : null}
              </div>
            </div>

            <div className="adm-set2-field">
              <label htmlFor="co-desc-en" className="adm-set2-label">
                {L('Short Description (English)', 'الوصف المختصر (بالإنجليزية)')}
              </label>
              <textarea
                id="co-desc-en"
                rows={3}
                dir="ltr"
                className="adm-co-textarea"
                value={form.shortDescEn}
                onChange={(e) => setField('shortDescEn', e.target.value)}
              />
            </div>

            <div className="adm-set2-field">
              <label htmlFor="co-desc-ar" className="adm-set2-label">
                {L('Short Description (Arabic)', 'الوصف المختصر (بالعربية)')}
              </label>
              <textarea
                id="co-desc-ar"
                rows={3}
                dir="rtl"
                className="adm-co-textarea adm-co-input--ar"
                value={form.shortDescAr}
                onChange={(e) => setField('shortDescAr', e.target.value)}
              />
            </div>

            <div className="adm-co-grid-3">
              <div className="adm-set2-field">
                <label htmlFor="co-logo-primary" className="adm-set2-label">
                  {L('Primary Logo Path (Header)', 'مسار الشعار الرئيسي (Header)')}
                </label>
                <input
                  id="co-logo-primary"
                  type="text"
                  dir="ltr"
                  className="adm-co-input adm-mono"
                  value={form.logoPrimaryPath}
                  onChange={(e) => setField('logoPrimaryPath', e.target.value)}
                  aria-invalid={Boolean(errors.logoPrimaryPath)}
                />
                <div className="adm-co-presets">
                  {LOGO_PRESETS.primary.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      className={`adm-co-preset-btn${form.logoPrimaryPath === p.value ? ' is-active' : ''}`}
                      onClick={() => setField('logoPrimaryPath', p.value)}
                    >
                      {lang === 'ar' ? p.labelAr : p.labelEn}
                    </button>
                  ))}
                </div>
                <div className="adm-co-preview adm-co-preview--light">
                  {form.logoPrimaryPath ? (
                    <img src={form.logoPrimaryPath} alt="Primary logo preview" />
                  ) : (
                    <span>{L('No logo', 'بدون شعار')}</span>
                  )}
                </div>
                {errors.logoPrimaryPath ? <p className="adm-err">{errors.logoPrimaryPath}</p> : null}
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-logo-dark" className="adm-set2-label">
                  {L('Dark Background Logo (Footer)', 'مسار الشعار على الخلفية الداكنة (Footer)')}
                </label>
                <input
                  id="co-logo-dark"
                  type="text"
                  dir="ltr"
                  className="adm-co-input adm-mono"
                  value={form.logoDarkPath}
                  onChange={(e) => setField('logoDarkPath', e.target.value)}
                  aria-invalid={Boolean(errors.logoDarkPath)}
                />
                <div className="adm-co-presets">
                  {LOGO_PRESETS.dark.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      className={`adm-co-preset-btn${form.logoDarkPath === p.value ? ' is-active' : ''}`}
                      onClick={() => setField('logoDarkPath', p.value)}
                    >
                      {lang === 'ar' ? p.labelAr : p.labelEn}
                    </button>
                  ))}
                </div>
                <div className="adm-co-preview adm-co-preview--dark">
                  {form.logoDarkPath ? (
                    <img src={form.logoDarkPath} alt="Dark logo preview" />
                  ) : (
                    <span>{L('No logo', 'بدون شعار')}</span>
                  )}
                </div>
                {errors.logoDarkPath ? <p className="adm-err">{errors.logoDarkPath}</p> : null}
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-favicon" className="adm-set2-label">
                  {L('Site Favicon Path', 'مسار أيقونة الموقع (Favicon)')}
                </label>
                <input
                  id="co-favicon"
                  type="text"
                  dir="ltr"
                  className="adm-co-input adm-mono"
                  value={form.faviconPath}
                  onChange={(e) => setField('faviconPath', e.target.value)}
                  aria-invalid={Boolean(errors.faviconPath)}
                />
                <div className="adm-co-presets">
                  {LOGO_PRESETS.favicon.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      className={`adm-co-preset-btn${form.faviconPath === p.value ? ' is-active' : ''}`}
                      onClick={() => setField('faviconPath', p.value)}
                    >
                      {lang === 'ar' ? p.labelAr : p.labelEn}
                    </button>
                  ))}
                </div>
                <div className="adm-co-preview adm-co-preview--favicon">
                  {form.faviconPath ? (
                    <img src={form.faviconPath} alt="Favicon preview" />
                  ) : (
                    <span>{L('No icon', 'بدون أيقونة')}</span>
                  )}
                </div>
                {errors.faviconPath ? <p className="adm-err">{errors.faviconPath}</p> : null}
              </div>
            </div>
          </div>
        </section>

        {/* 2) Contact */}
        <section className="adm-set2-card" aria-labelledby="co-contact-heading">
          <div className="adm-set2-card-head">
            <div className="adm-set2-head-main">
              <span className="adm-set2-icon adm-set2-icon--brand" aria-hidden="true">
                <IconPhone size={18} />
              </span>
              <div>
                <h2 id="co-contact-heading">{L('Contact', 'التواصل')}</h2>
                <p>
                  {L(
                    'WhatsApp numbers, general phone line, and official email addresses.',
                    'أرقام الواتساب والهاتف العام وعناوين البريد الإلكتروني.',
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="adm-set2-card-body adm-co-stack">
            <div className="adm-co-grid-2">
              <div className="adm-set2-field">
                <label htmlFor="co-wa-primary" className="adm-set2-label">
                  {L('Customer WhatsApp Number', 'رقم واتساب العملاء')}
                </label>
                <div className="adm-co-phone-row">
                  <select
                    aria-label={L('Customer WhatsApp country code', 'رمز دولة واتساب العملاء')}
                    className="adm-co-select"
                    value={form.whatsappCountryCode}
                    onChange={(e) => setField('whatsappCountryCode', e.target.value)}
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {lang === 'ar' ? c.labelAr : c.labelEn}
                      </option>
                    ))}
                  </select>
                  <input
                    id="co-wa-primary"
                    type="tel"
                    dir="ltr"
                    className="adm-co-input adm-mono"
                    value={form.whatsappNumber}
                    onChange={(e) => setField('whatsappNumber', e.target.value)}
                    placeholder="+601168206810"
                  />
                  {primaryWaUrl ? (
                    <a
                      href={primaryWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="adm-co-test-btn"
                      title={L('Open WhatsApp chat in a new tab', 'اختبار رابط الواتساب في نافذة جديدة')}
                    >
                      <IconExternal size={13} />
                      <span>{L('Test', 'اختبار')}</span>
                    </a>
                  ) : null}
                </div>
                <p className="adm-co-help">
                  {L(
                    'Used for customer inquiries and primary WhatsApp buttons across the storefront.',
                    'يُستخدم لاستفسارات العملاء وأزرار الواتساب الرئيسية في الموقع.',
                  )}
                </p>
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-wa-sales" className="adm-set2-label">
                  {L('Sales / Export WhatsApp (Optional)', 'رقم واتساب المبيعات والتصدير (اختياري)')}
                </label>
                <div className="adm-co-phone-row">
                  <select
                    aria-label={L('Sales WhatsApp country code', 'رمز دولة واتساب المبيعات')}
                    className="adm-co-select"
                    value={form.salesWhatsappCountryCode}
                    onChange={(e) => setField('salesWhatsappCountryCode', e.target.value)}
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {lang === 'ar' ? c.labelAr : c.labelEn}
                      </option>
                    ))}
                  </select>
                  <input
                    id="co-wa-sales"
                    type="tel"
                    dir="ltr"
                    className="adm-co-input adm-mono"
                    value={form.salesWhatsappNumber}
                    onChange={(e) => setField('salesWhatsappNumber', e.target.value)}
                    placeholder="+601168206810"
                  />
                  {salesWaUrl ? (
                    <a
                      href={salesWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="adm-co-test-btn"
                      title={L('Open Sales WhatsApp chat in a new tab', 'اختبار رابط واتساب المبيعات')}
                    >
                      <IconExternal size={13} />
                      <span>{L('Test', 'اختبار')}</span>
                    </a>
                  ) : null}
                </div>
                <p className="adm-co-help">
                  {L(
                    'Optional dedicated number for bulk export & wholesale trade inquiries.',
                    'رقم مخصص اختياري لاستفسارات التصدير وطلبات الجملة.',
                  )}
                </p>
              </div>
            </div>

            <div className="adm-co-grid-2">
              <div className="adm-set2-field">
                <label htmlFor="co-phone" className="adm-set2-label">
                  {L('General Phone Number', 'رقم الهاتف العام')}
                </label>
                <div className="adm-co-phone-row">
                  <select
                    aria-label={L('General phone country code', 'رمز دولة الهاتف العام')}
                    className="adm-co-select"
                    value={form.phoneCountryCode}
                    onChange={(e) => setField('phoneCountryCode', e.target.value)}
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {lang === 'ar' ? c.labelAr : c.labelEn}
                      </option>
                    ))}
                  </select>
                  <input
                    id="co-phone"
                    type="tel"
                    dir="ltr"
                    className="adm-co-input adm-mono"
                    value={form.phoneNumber}
                    onChange={(e) => setField('phoneNumber', e.target.value)}
                    placeholder="+601168206810"
                  />
                </div>
                <p className="adm-co-help">
                  {L('International E.164 format (e.g. +601168206810).', 'صيغة دولية E.164 (مثل ‎+601168206810).')}
                </p>
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-email" className="adm-set2-label">
                  {L('General Email Address', 'البريد الإلكتروني العام')} <span className="adm-req">*</span>
                </label>
                <input
                  id="co-email"
                  type="email"
                  dir="ltr"
                  className="adm-co-input"
                  value={form.generalEmail}
                  onChange={(e) => setField('generalEmail', e.target.value)}
                  aria-invalid={Boolean(errors.generalEmail)}
                  placeholder="info@alrayeesmy.com"
                />
                {errors.generalEmail ? <p className="adm-err">{errors.generalEmail}</p> : null}
              </div>
            </div>

            <div className="adm-co-grid-2">
              <div className="adm-set2-field">
                <label htmlFor="co-privacy-email" className="adm-set2-label">
                  {L('Privacy / PDPA Contact Email (Optional)', 'بريد التواصل لشؤون الخصوصية / PDPA (اختياري)')}
                </label>
                <input
                  id="co-privacy-email"
                  type="email"
                  dir="ltr"
                  className="adm-co-input"
                  value={form.privacyEmail}
                  onChange={(e) => setField('privacyEmail', e.target.value)}
                  aria-invalid={Boolean(errors.privacyEmail)}
                  placeholder="info@alrayeesmy.com"
                />
                {errors.privacyEmail ? <p className="adm-err">{errors.privacyEmail}</p> : null}
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-refund-email" className="adm-set2-label">
                  {L('Refund & Claims Email (Optional)', 'بريد الاسترجاع والمطالبات (اختياري)')}
                </label>
                <input
                  id="co-refund-email"
                  type="email"
                  dir="ltr"
                  className="adm-co-input"
                  value={form.refundEmail}
                  onChange={(e) => setField('refundEmail', e.target.value)}
                  aria-invalid={Boolean(errors.refundEmail)}
                  placeholder="info@alrayeesmy.com"
                />
                {errors.refundEmail ? <p className="adm-err">{errors.refundEmail}</p> : null}
              </div>
            </div>
          </div>
        </section>

        {/* 3) Address & Location */}
        <section className="adm-set2-card" aria-labelledby="co-address-heading">
          <div className="adm-set2-card-head">
            <div className="adm-set2-head-main">
              <span className="adm-set2-icon adm-set2-icon--brand" aria-hidden="true">
                <IconMapPin size={18} />
              </span>
              <div>
                <h2 id="co-address-heading">{L('Address & Location', 'العنوان والموقع')}</h2>
                <p>
                  {L(
                    'Full office address in English & Arabic, city, state, country, Google Maps URL, and coordinates.',
                    'العنوان باللغتين، المدينة والولاية والدولة، ورابط خرائط Google والإحداثيات الاختيارية.',
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="adm-set2-card-body adm-co-stack">
            <div className="adm-set2-field">
              <label htmlFor="co-addr-en" className="adm-set2-label">
                {L('Full Address (English)', 'العنوان الكامل (بالإنجليزية)')}
              </label>
              <textarea
                id="co-addr-en"
                rows={2}
                dir="ltr"
                className="adm-co-textarea"
                value={form.addressEn}
                onChange={(e) => setField('addressEn', e.target.value)}
              />
            </div>

            <div className="adm-set2-field">
              <label htmlFor="co-addr-ar" className="adm-set2-label">
                {L('Full Address (Arabic)', 'العنوان الكامل (بالعربية)')}
              </label>
              <textarea
                id="co-addr-ar"
                rows={2}
                dir="rtl"
                className="adm-co-textarea adm-co-input--ar"
                value={form.addressAr}
                onChange={(e) => setField('addressAr', e.target.value)}
              />
            </div>

            <div className="adm-co-grid-3">
              <div className="adm-set2-field">
                <label htmlFor="co-city" className="adm-set2-label">{L('City', 'المدينة')}</label>
                <input
                  id="co-city"
                  type="text"
                  className="adm-co-input"
                  value={form.city}
                  onChange={(e) => setField('city', e.target.value)}
                />
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-state" className="adm-set2-label">{L('State / Region', 'الولاية / المنطقة')}</label>
                <input
                  id="co-state"
                  type="text"
                  className="adm-co-input"
                  value={form.state}
                  onChange={(e) => setField('state', e.target.value)}
                />
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-country" className="adm-set2-label">{L('Country', 'الدولة')}</label>
                <input
                  id="co-country"
                  type="text"
                  className="adm-co-input"
                  value={form.country}
                  onChange={(e) => setField('country', e.target.value)}
                />
              </div>
            </div>

            <div className="adm-co-grid-maps">
              <div className="adm-set2-field">
                <label htmlFor="co-maps" className="adm-set2-label">{L('Google Maps URL', 'رابط خرائط Google Maps')}</label>
                <input
                  id="co-maps"
                  type="url"
                  dir="ltr"
                  className="adm-co-input adm-mono"
                  value={form.googleMapsUrl}
                  onChange={(e) => setField('googleMapsUrl', e.target.value)}
                  aria-invalid={Boolean(errors.googleMapsUrl)}
                  placeholder="https://www.google.com/maps/..."
                />
                {errors.googleMapsUrl ? <p className="adm-err">{errors.googleMapsUrl}</p> : null}
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-lat" className="adm-set2-label">{L('Latitude (-90 to 90)', 'خط العرض Latitude (‎-90 إلى 90)')}</label>
                <input
                  id="co-lat"
                  type="text"
                  dir="ltr"
                  className="adm-co-input adm-mono"
                  value={form.latitude}
                  onChange={(e) => setField('latitude', e.target.value)}
                  aria-invalid={Boolean(errors.latitude)}
                  placeholder="3.1579"
                />
                {errors.latitude ? <p className="adm-err">{errors.latitude}</p> : null}
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-lng" className="adm-set2-label">{L('Longitude (-180 to 180)', 'خط الطول Longitude (‎-180 إلى 180)')}</label>
                <input
                  id="co-lng"
                  type="text"
                  dir="ltr"
                  className="adm-co-input adm-mono"
                  value={form.longitude}
                  onChange={(e) => setField('longitude', e.target.value)}
                  aria-invalid={Boolean(errors.longitude)}
                  placeholder="101.7517"
                />
                {errors.longitude ? <p className="adm-err">{errors.longitude}</p> : null}
              </div>
            </div>
          </div>
        </section>

        {/* 4) Business Hours */}
        <section className="adm-set2-card" aria-labelledby="co-hours-heading">
          <div className="adm-set2-card-head">
            <div className="adm-set2-head-main">
              <span className="adm-set2-icon adm-set2-icon--brand" aria-hidden="true">
                <IconClock size={18} />
              </span>
              <div>
                <h2 id="co-hours-heading">{L('Business Hours', 'ساعات العمل')}</h2>
                <p>
                  {L(
                    'Displayed on the contact page and structured metadata — enter one schedule line per row.',
                    'تظهر في صفحة التواصل والبيانات المهيكلة — سطر واحد لكل جدول زمني.',
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="adm-set2-card-body adm-co-stack">
            <div className="adm-set2-field">
              <label htmlFor="co-hours-en" className="adm-set2-label">
                {L('Business Hours (English)', 'ساعات العمل (بالإنجليزية)')}
              </label>
              <textarea
                id="co-hours-en"
                rows={3}
                dir="ltr"
                className="adm-co-textarea"
                value={form.businessHoursEn}
                onChange={(e) => setField('businessHoursEn', e.target.value)}
              />
            </div>

            <div className="adm-set2-field">
              <label htmlFor="co-hours-ar" className="adm-set2-label">
                {L('Business Hours (Arabic)', 'ساعات العمل (بالعربية)')}
              </label>
              <textarea
                id="co-hours-ar"
                rows={3}
                dir="rtl"
                className="adm-co-textarea adm-co-input--ar"
                value={form.businessHoursAr}
                onChange={(e) => setField('businessHoursAr', e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* 5) Social Links */}
        <section className="adm-set2-card" aria-labelledby="co-social-heading">
          <div className="adm-set2-card-head">
            <div className="adm-set2-head-main">
              <span className="adm-set2-icon adm-set2-icon--brand" aria-hidden="true">
                <IconShare size={18} />
              </span>
              <div>
                <h2 id="co-social-heading">{L('Social Links', 'الروابط الاجتماعية')}</h2>
                <p>
                  {L(
                    'Official HTTPS links. Only populated links appear in the website footer.',
                    'روابط HTTPS رسمية. الروابط المملوءة فقط تظهر في تذييل الموقع.',
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="adm-set2-card-body adm-co-grid-2">
            {[
              { id: 'co-fb', key: 'facebookUrl', labelEn: 'Facebook URL', labelAr: 'رابط Facebook', placeholder: 'https://facebook.com/alrayeesmy' },
              { id: 'co-ig', key: 'instagramUrl', labelEn: 'Instagram URL', labelAr: 'رابط Instagram', placeholder: 'https://instagram.com/alrayeesmy' },
              { id: 'co-x', key: 'twitterUrl', labelEn: 'X / Twitter URL', labelAr: 'رابط X / Twitter', placeholder: 'https://x.com/alrayeesmy' },
              { id: 'co-tt', key: 'tiktokUrl', labelEn: 'TikTok URL', labelAr: 'رابط TikTok', placeholder: 'https://tiktok.com/@alrayeesmy' },
              { id: 'co-yt', key: 'youtubeUrl', labelEn: 'YouTube URL', labelAr: 'رابط YouTube', placeholder: 'https://youtube.com/@alrayeesmy' },
              { id: 'co-li', key: 'linkedinUrl', labelEn: 'LinkedIn URL', labelAr: 'رابط LinkedIn', placeholder: 'https://linkedin.com/company/alrayees' },
            ].map((item) => (
              <div key={item.key} className="adm-set2-field">
                <label htmlFor={item.id} className="adm-set2-label">
                  {lang === 'ar' ? item.labelAr : item.labelEn}
                </label>
                <input
                  id={item.id}
                  type="url"
                  dir="ltr"
                  className="adm-co-input"
                  value={form[item.key] || ''}
                  onChange={(e) => setField(item.key, e.target.value)}
                  aria-invalid={Boolean(errors[item.key])}
                  placeholder={item.placeholder}
                />
                {errors[item.key] ? <p className="adm-err">{errors[item.key]}</p> : null}
              </div>
            ))}
          </div>
        </section>

        {/* 6) Legal Information */}
        <section className="adm-set2-card" aria-labelledby="co-legal-heading">
          <div className="adm-set2-card-head">
            <div className="adm-set2-head-main">
              <span className="adm-set2-icon adm-set2-icon--amber" aria-hidden="true">
                <IconFileText size={18} />
              </span>
              <div>
                <h2 id="co-legal-heading">{L('Legal Information', 'البيانات القانونية')}</h2>
                <p>
                  {L(
                    'Displayed on Terms & Conditions, Privacy Policy, Refund Policy, and PDPA disclosures.',
                    'تظهر في صفحات الشروط والخصوصية والإرجاع والبيانات القانونية وسياسة PDPA.',
                  )}
                </p>
              </div>
            </div>
            <span className="adm-set2-meta-pill">
              {L('Policy Version:', 'إصدار السياسات الحالي:')} {form.legalVersion || '2026-11-27-v1'}
            </span>
          </div>

          <div className="adm-set2-card-body adm-co-stack">
            <div className="adm-co-legal-callout" role="note">
              <IconAlert size={16} />
              <div>
                <strong>{L('Review Legal Disclosures After Changes', 'أهمية مراجعة البيانات القانونية')}</strong>
                <p>
                  {L(
                    'Updating the registered legal company name, SSM registration number, or office address may require reviewing your Terms, Refund, and Privacy policies.',
                    'تغيير البيانات القانونية (الاسم القانوني أو رقم السجل التجاري أو العنوان المسجل) قد يتطلب مراجعة النصوص القانونية وصفحات الشروط والخصوصية.',
                  )}
                </p>
              </div>
            </div>

            <div className="adm-co-grid-2">
              <div className="adm-set2-field">
                <label htmlFor="co-legal-name" className="adm-set2-label">
                  {L('Registered Legal Company Name', 'الاسم القانوني المسجل للشركة')} <span className="adm-req">*</span>
                </label>
                <input
                  id="co-legal-name"
                  type="text"
                  dir="ltr"
                  className="adm-co-input"
                  value={form.legalCompanyName}
                  onChange={(e) => setField('legalCompanyName', e.target.value)}
                  aria-invalid={Boolean(errors.legalCompanyName)}
                />
                {errors.legalCompanyName ? <p className="adm-err">{errors.legalCompanyName}</p> : null}
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-ssm" className="adm-set2-label">
                  {L('SSM Registration Number', 'رقم السجل التجاري (SSM)')} <span className="adm-req">*</span>
                </label>
                <input
                  id="co-ssm"
                  type="text"
                  dir="ltr"
                  className="adm-co-input adm-mono"
                  value={form.ssmNumber}
                  onChange={(e) => setField('ssmNumber', e.target.value)}
                  aria-invalid={Boolean(errors.ssmNumber)}
                />
                {errors.ssmNumber ? <p className="adm-err">{errors.ssmNumber}</p> : null}
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-dpo-en" className="adm-set2-label">
                  {L('Data Protection Officer (English)', 'مسؤول حماية البيانات (بالإنجليزية)')}
                </label>
                <input
                  id="co-dpo-en"
                  type="text"
                  dir="ltr"
                  className="adm-co-input"
                  value={form.dpoNameEn}
                  onChange={(e) => setField('dpoNameEn', e.target.value)}
                />
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-dpo-ar" className="adm-set2-label">
                  {L('Data Protection Officer (Arabic)', 'مسؤول حماية البيانات (بالعربية)')}
                </label>
                <input
                  id="co-dpo-ar"
                  type="text"
                  dir="rtl"
                  className="adm-co-input adm-co-input--ar"
                  value={form.dpoNameAr}
                  onChange={(e) => setField('dpoNameAr', e.target.value)}
                />
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-web" className="adm-set2-label">
                  {L('Official Website URL', 'رابط الموقع الرسمي')}
                </label>
                <input
                  id="co-web"
                  type="url"
                  dir="ltr"
                  className="adm-co-input adm-mono"
                  value={form.websiteUrl}
                  onChange={(e) => setField('websiteUrl', e.target.value)}
                  aria-invalid={Boolean(errors.websiteUrl)}
                />
                {errors.websiteUrl ? <p className="adm-err">{errors.websiteUrl}</p> : null}
              </div>

              <div className="adm-set2-field">
                <label htmlFor="co-fax" className="adm-set2-label">
                  {L('Fax Number (Optional)', 'رقم الفاكس (اختياري)')}
                </label>
                <input
                  id="co-fax"
                  type="text"
                  dir="ltr"
                  className="adm-co-input adm-mono"
                  value={form.faxNumber}
                  onChange={(e) => setField('faxNumber', e.target.value)}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Sticky Save Bar */}
        <div className="adm-co-savebar">
          <div className="adm-co-savebar-status">
            {isDirty ? (
              <span className="adm-co-dirty-dot">{L('You have unsaved changes', 'لديك تعديلات غير محفوظة')}</span>
            ) : (
              <span className="adm-co-clean-txt">{L('All changes saved', 'جميع التغييرات محفوظة')}</span>
            )}
          </div>
          <div className="adm-co-savebar-actions">
            <button
              type="button"
              className="adm-co-reset-btn"
              onClick={handleReset}
              disabled={!isDirty || saving}
            >
              <IconRefresh size={14} />
              <span>{L('Reset', 'تراجع')}</span>
            </button>
            <button
              type="submit"
              className="adm-set2-submit"
              disabled={!isDirty || saving}
            >
              <IconCheck size={15} />
              <span>{saving ? L('Saving…', 'جاري الحفظ…') : L('Save Company Settings', 'حفظ بيانات الشركة')}</span>
            </button>
          </div>
        </div>
      </form>

      <Toast
        message={toast.message}
        tone={toast.tone}
        onDismiss={() => setToast({ message: '', tone: 'info' })}
      />
    </AdminShell>
  );
}
