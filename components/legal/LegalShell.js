import { getLocale, getTranslations } from 'next-intl/server';
import Hero from '../store/Hero';
import LegalLangView from './LegalLangView';
import {
  COMPANY_LEGAL_CONFIG,
  LEGAL_LAST_UPDATED,
  LEGAL_POLICIES_VERSION,
  assertLegalConfigReady,
  formatLegalField,
} from '../../config/legal.js';

export function LegalValue({ field, label }) {
  const value = formatLegalField(COMPANY_LEGAL_CONFIG, field, label || field);
  if (value.startsWith('[TODO:')) {
    return <span className="lg-todo-pill">{value}</span>;
  }
  return value;
}

export function LegalContactCard({ lang = 'en', emailField = 'email', includeDpo = false }) {
  const c = COMPANY_LEGAL_CONFIG;
  const emailValue = formatLegalField(c, emailField, emailField);
  const phoneValue = formatLegalField(c, 'phone', 'phone');
  const websiteValue = formatLegalField(c, 'websiteDisplay', 'website');

  if (lang === 'ar') {
    return (
      <dl className="lg-contact-card">
        <div>
          <dt>الاسم القانوني للشركة</dt>
          <dd><LegalValue field="companyName" label="Company Name" /></dd>
        </div>
        <div>
          <dt>رقم تسجيل الشركة (SSM)</dt>
          <dd><span dir="ltr"><LegalValue field="ssmNumber" label="SSM Registration Number" /></span></dd>
        </div>
        {includeDpo ? (
          <div>
            <dt>مسؤول حماية البيانات</dt>
            <dd><LegalValue field="dpoNameAr" label="Data Protection Officer" /></dd>
          </div>
        ) : null}
        <div>
          <dt>البريد الإلكتروني</dt>
          <dd>
            {emailValue.startsWith('[TODO:') ? (
              <span className="lg-todo-pill">{emailValue}</span>
            ) : (
              <a href={`mailto:${emailValue}`} dir="ltr">{emailValue}</a>
            )}
          </dd>
        </div>
        <div>
          <dt>الهاتف / واتساب</dt>
          <dd>
            {phoneValue.startsWith('[TODO:') ? (
              <span className="lg-todo-pill">{phoneValue}</span>
            ) : (
              <>
                <a href={`tel:${c.phoneHref}`} dir="ltr">{phoneValue}</a>
                {' · '}
                <a href={c.whatsappUrl} target="_blank" rel="noopener noreferrer">واتساب</a>
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>الموقع الإلكتروني</dt>
          <dd>
            <a href={c.websiteUrl} target="_blank" rel="noopener noreferrer" dir="ltr">{websiteValue}</a>
          </dd>
        </div>
        <div className="lg-span-full">
          <dt>العنوان المسجّل</dt>
          <dd><span dir="ltr"><LegalValue field="address" label="Registered Address" /></span></dd>
        </div>
        <div className="lg-span-full">
          <dt>ساعات العمل</dt>
          <dd>{c.businessHoursAr}</dd>
        </div>
      </dl>
    );
  }

  return (
    <dl className="lg-contact-card">
      <div>
        <dt>Legal Entity</dt>
        <dd><LegalValue field="companyName" label="Company Name" /></dd>
      </div>
      <div>
        <dt>SSM Registration No.</dt>
        <dd><LegalValue field="ssmNumber" label="SSM Registration Number" /></dd>
      </div>
      {includeDpo ? (
        <div>
          <dt>Data Protection Contact</dt>
          <dd><LegalValue field="dpoNameEn" label="Data Protection Officer" /></dd>
        </div>
      ) : null}
      <div>
        <dt>Email</dt>
        <dd>
          {emailValue.startsWith('[TODO:') ? (
            <span className="lg-todo-pill">{emailValue}</span>
          ) : (
            <a href={`mailto:${emailValue}`}>{emailValue}</a>
          )}
        </dd>
      </div>
      <div>
        <dt>Telephone / WhatsApp</dt>
        <dd>
          {phoneValue.startsWith('[TODO:') ? (
            <span className="lg-todo-pill">{phoneValue}</span>
          ) : (
            <>
              <a href={`tel:${c.phoneHref}`}>{phoneValue}</a>
              {' · '}
              <a href={c.whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            </>
          )}
        </dd>
      </div>
      <div>
        <dt>Website</dt>
        <dd>
          <a href={c.websiteUrl} target="_blank" rel="noopener noreferrer">{websiteValue}</a>
        </dd>
      </div>
      <div className="lg-span-full">
        <dt>Registered Address</dt>
        <dd><LegalValue field="address" label="Registered Address" /></dd>
      </div>
      <div className="lg-span-full">
        <dt>Business Hours</dt>
        <dd>{c.businessHoursEn}</dd>
      </div>
    </dl>
  );
}

export function LegalMetaBar({ lang = 'en' }) {
  const c = COMPANY_LEGAL_CONFIG;
  if (lang === 'ar') {
    return (
      <div className="lg-meta">
        <span><strong>آخر تحديث:</strong> {LEGAL_LAST_UPDATED.ar}</span>
        <span><strong>رقم الإصدار:</strong> <code className="st-mono" dir="ltr">{LEGAL_POLICIES_VERSION}</code></span>
        <span><strong>الجهة:</strong> <LegalValue field="companyName" label="Company Name" /> (<span dir="ltr">SSM: <LegalValue field="ssmNumber" label="SSM" /></span>)</span>
      </div>
    );
  }
  return (
    <div className="lg-meta">
      <span><strong>Last updated:</strong> {LEGAL_LAST_UPDATED.en}</span>
      <span><strong>Policy version:</strong> <code>{LEGAL_POLICIES_VERSION}</code></span>
      <span><strong>Entity:</strong> <LegalValue field="companyName" label="Company Name" /> (SSM: {c.ssmNumber})</span>
    </div>
  );
}

export default async function LegalShell({ pageKey, title, subtitle, crumbLabel, activeHref, content, enContent, arContent }) {
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: 'legal' });
  const report = assertLegalConfigReady(COMPANY_LEGAL_CONFIG);
  const showDevTodoAlert = process.env.NODE_ENV !== 'production' && !report.ok;

  const resolvedTitle = title ?? t(`${pageKey}.heroTitle`);
  const resolvedSubtitle = subtitle ?? t(`${pageKey}.heroSubtitle`);
  const resolvedCrumb = crumbLabel ?? t(`${pageKey}.meta.tab`);
  const resolvedContent = content ?? (locale === 'ar' ? arContent : enContent);

  return (
    <main id="main-content">
      <Hero
        compact
        title={resolvedTitle}
        subtitle={resolvedSubtitle}
        crumbs={[{ label: resolvedCrumb }]}
      />
      <section className="lg-section">
        <div className="container">
          <div className="lg-shell">
            {showDevTodoAlert ? (
              <div className="lg-dev-alert" role="alert">
                <strong>[TODO] Incomplete legal configuration (development warning):</strong>{' '}
                Missing required company field(s): <code>{report.missingFields.join(', ')}</code>.
                Populate <code>config/legal.js</code> before building for production.
              </div>
            ) : null}

            <LegalLangView activeHref={activeHref}>
              {resolvedContent}
            </LegalLangView>
          </div>
        </div>
      </section>
    </main>
  );
}
