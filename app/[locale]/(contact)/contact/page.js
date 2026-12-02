import { getTranslations } from 'next-intl/server';
import { Link } from '../../../../i18n/navigation';
import { buildMetadata } from '../../../../lib/i18nMetadata';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'contact.meta' });
  return buildMetadata({
    locale,
    path: '/contact',
    title: t('title'),
    description: t('description'),
    keywords: t('keywords'),
    ogTitle: t('ogTitle'),
    ogDescription: t('ogDescription'),
  });
}

// <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"> + <meta name="theme-color" content="#123c29">
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: "#123c29",
};

export default async function Page() {
  const t = await getTranslations('contact');
  return (
    <>
    <div id="page-loader" role="status" aria-label={t('loader.aria')}>
      <svg className="loader-logo" viewBox="0 0 1200 800" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="515" cy="255" r="70" fill="white" stroke="#123c29" strokeWidth="3"></circle>
        {" "}
        <path d="M450 255C470 235 560 235 580 255" stroke="#123c29" strokeWidth="2" opacity="0.5"></path>
        {" "}
        <path d="M450 275C470 295 560 295 580 275" stroke="#123c29" strokeWidth="2" opacity="0.5"></path>
        {" "}
        <path d="M515 185C495 220 495 290 515 325" stroke="#123c29" strokeWidth="2" opacity="0.5"></path>
        {" "}
        <path d="M365 315C470 180 670 180 775 255" stroke="#123c29" strokeWidth="18" strokeLinecap="round" fill="none"></path>
        {" "}
        <path d="M420 470L590 120L760 470H670L590 285L510 470H420Z" fill="#123c29"></path>
        {" "}
        <path d="M690 160H860C930 160 980 205 980 270C980 320 945 355 900 365L995 470H905L830 385H775V470H690V160ZM775 235V315H845C880 315 900 300 900 275C900 250 880 235 845 235H775Z" fill="#e8a317"></path>
        {" "}
        <text x="600" y="610" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="88" fontWeight="700" fill="#123c29">
          Al Rayees
        </text>
        {" "}
        <line x1="250" y1="675" x2="420" y2="675" stroke="#e8a317" strokeWidth="3"></line>
        {" "}
        <line x1="780" y1="675" x2="950" y2="675" stroke="#e8a317" strokeWidth="3"></line>
        {" "}
        <text x="600" y="695" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="42" letterSpacing="12" fill="#e8a317">
          SDN BHD
        </text>
      </svg>
      <div className="loader-bar-track">
        <div className="loader-bar-fill"></div>
      </div>
      <p className="loader-text">
        {t('loader.text')}
      </p>
    </div>
    <div id="nav-placeholder"></div>
    {/* PAGE HERO */}
    <header className="page-hero page-hero--motion" aria-labelledby="contact-h1">
      <div className="hero-motion" aria-hidden="true">
        <div className="hero-layer hero-layer-bg" data-depth="0.45">
          <img src="/assets/images/contact_us.jpg" alt="" className="page-hero-bg" loading="eager" />
        </div>
        <div className="hero-sweep"></div>
      </div>
      <div className="page-hero-deco"></div>
      <div className="container page-hero-inner">
        <nav className="page-hero-breadcrumb" aria-label={t('hero.breadcrumbAria')}>
          <Link href="/">
            {t('hero.home')}
          </Link>
          <span className="sep">
            ›
          </span>
          <span>
            {t('hero.current')}
          </span>
        </nav>
        <h1 id="contact-h1">
          {t('hero.title')}
        </h1>
        <p>
          {t('hero.subtitle')}
        </p>
      </div>
    </header>
    {/* CONTACT SECTION */}
    <main className="contact-section section" id="main-content">
      <div className="container contact-grid">
        {/* Info Sidebar */}
        <aside className="contact-info-card reveal reveal-left" aria-label={t('info.aria')}>
          <h3>
            {t('info.heading')}
          </h3>
          <p>
            {t('info.intro')}
          </p>
          <div className="contact-detail">
            <div className="contact-detail-icon" aria-hidden="true">
              📍
            </div>
            <div className="contact-detail-text">
              <label>
                {t('info.addressLabel')}
              </label>
              {" "}
              <span>
                {t('info.addressLine1')}
                <br />
                {t('info.addressLine2')}
                <br />
                {t('info.addressLine3')}
              </span>
            </div>
          </div>
          <div className="contact-detail">
            <div className="contact-detail-icon" aria-hidden="true">
              📞
            </div>
            <div className="contact-detail-text">
              <label>
                {t('info.phoneLabel')}
              </label>
              {" "}
              <a href="tel:+601168206810" dir="ltr">
                +60 11 6820 6810
              </a>
            </div>
          </div>
          <div className="contact-detail">
            <div className="contact-detail-icon" aria-hidden="true">
              📠
            </div>
            <div className="contact-detail-text">
              <label>
                {t('info.faxLabel')}
              </label>
              {" "}
              <span dir="ltr">
                +60 3 4266 2961
              </span>
            </div>
          </div>
          <div className="contact-detail">
            <div className="contact-detail-icon" aria-hidden="true">
              ✉
            </div>
            <div className="contact-detail-text">
              <label>
                {t('info.emailLabel')}
              </label>
              {" "}
              <a href="mailto:info@alrayeesmy.com" dir="ltr">
                info@alrayeesmy.com
              </a>
            </div>
          </div>
          <div className="contact-detail">
            <div className="contact-detail-icon" aria-hidden="true">
              🌐
            </div>
            <div className="contact-detail-text">
              <label>
                {t('info.websiteLabel')}
              </label>
              {" "}
              <a href="https://www.alrayeesmy.com" target="_blank" rel="noopener" dir="ltr">
                www.alrayeesmy.com
              </a>
            </div>
          </div>
          <div className="contact-hours">
            <h6>
              {t('info.hoursHeading')}
            </h6>
            <div className="hours-row">
              <span>
                {t('info.monFri')}
              </span>
              <span className="status">
                {t('info.monFriHours')}
              </span>
            </div>
            <div className="hours-row">
              <span>
                {t('info.saturday')}
              </span>
              <span className="status">
                {t('info.saturdayHours')}
              </span>
            </div>
            <div className="hours-row">
              <span>
                {t('info.sunday')}
              </span>
              <span className="closed">
                {t('info.closed')}
              </span>
            </div>
          </div>
          <div className="contact-quick-actions">
            <a href="https://wa.me/601168206810?text=Hello%20Al%20Rayees%2C%20I%20have%20a%20trading%20enquiry." target="_blank" rel="noopener" className="quick-action-btn whatsapp" id="whatsapp-btn" aria-label={t('info.whatsappAria')}>
              {" "}{t('info.whatsappBtn')}{" "}
            </a>
            {" "}
            <a href="tel:+601168206810" className="quick-action-btn phone" id="call-btn" aria-label={t('info.callAria')}>
              {" "}{t('info.callPrefix')}{" "}<span dir="ltr">+60 11 6820 6810</span>{" "}
            </a>
            {" "}
            <a href="mailto:info@alrayeesmy.com" className="quick-action-btn email" id="email-btn" aria-label={t('info.emailAria')}>
              {" "}✉ <span dir="ltr">info@alrayeesmy.com</span>{" "}
            </a>
          </div>
        </aside>
        {/* Contact Form */}
        <section className="contact-form-wrap reveal reveal-right" aria-labelledby="form-heading">
          <h3 id="form-heading">
            {t('form.heading')}
          </h3>
          <p>
            {t('form.intro')}
          </p>
          <form id="contact-form" noValidate aria-label={t('form.aria')}>
            {/* Honeypot anti-spam */}
            <input type="text" name="_honey" style={{ display: "none" }} tabIndex="-1" autoComplete="off" />
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="first-name">
                  {t('form.firstName')}{" "}
                  <span className="required" aria-hidden="true">
                    *
                  </span>
                </label>
                {" "}
                <input type="text" id="first-name" name="first_name" className="form-input" placeholder={t('form.firstNamePh')} required autoComplete="given-name" aria-required="true" />
              </div>
              <div className="form-group">
                <label htmlFor="last-name">
                  {t('form.lastName')}{" "}
                  <span className="required" aria-hidden="true">
                    *
                  </span>
                </label>
                {" "}
                <input type="text" id="last-name" name="last_name" className="form-input" placeholder={t('form.lastNamePh')} required autoComplete="family-name" aria-required="true" />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="company">
                {t('form.company')}{" "}
                <span className="required" aria-hidden="true">
                  *
                </span>
              </label>
              {" "}
              <input type="text" id="company" name="company" className="form-input" placeholder={t('form.companyPh')} required autoComplete="organization" aria-required="true" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="email">
                  {t('form.email')}{" "}
                  <span className="required" aria-hidden="true">
                    *
                  </span>
                </label>
                {" "}
                <input type="email" id="email" name="email" className="form-input" placeholder={t('form.emailPh')} required autoComplete="email" aria-required="true" />
              </div>
              <div className="form-group">
                <label htmlFor="phone">
                  {t('form.phone')}
                </label>
                {" "}
                <input type="tel" id="phone" name="phone" className="form-input" placeholder={t('form.phonePh')} autoComplete="tel" />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="country">
                {t('form.country')}{" "}
                <span className="required" aria-hidden="true">
                  *
                </span>
              </label>
              {" "}
              <select id="country" name="country" className="form-input" required aria-required="true">
                <option value="">
                  {t('form.countryPlaceholder')}
                </option>
                <option value="Malaysia">
                  {t('countries.malaysia')}
                </option>
                <option value="United Arab Emirates">
                  {t('countries.uae')}
                </option>
                <option value="Saudi Arabia">
                  {t('countries.saudiArabia')}
                </option>
                <option value="India">
                  {t('countries.india')}
                </option>
                <option value="China">
                  {t('countries.china')}
                </option>
                <option value="Indonesia">
                  {t('countries.indonesia')}
                </option>
                <option value="Pakistan">
                  {t('countries.pakistan')}
                </option>
                <option value="Bangladesh">
                  {t('countries.bangladesh')}
                </option>
                <option value="Egypt">
                  {t('countries.egypt')}
                </option>
                <option value="Nigeria">
                  {t('countries.nigeria')}
                </option>
                <option value="Turkey">
                  {t('countries.turkey')}
                </option>
                <option value="Philippines">
                  {t('countries.philippines')}
                </option>
                <option value="Vietnam">
                  {t('countries.vietnam')}
                </option>
                <option value="Kenya">
                  {t('countries.kenya')}
                </option>
                <option value="Germany">
                  {t('countries.germany')}
                </option>
                <option value="United Kingdom">
                  {t('countries.uk')}
                </option>
                <option value="Netherlands">
                  {t('countries.netherlands')}
                </option>
                <option value="Brazil">
                  {t('countries.brazil')}
                </option>
                <option value="South Africa">
                  {t('countries.southAfrica')}
                </option>
                <option value="Australia">
                  {t('countries.australia')}
                </option>
                <option value="Other">
                  {t('countries.other')}
                </option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="product-interest">
                {t('form.productInterest')}{" "}
                <span className="required" aria-hidden="true">
                  *
                </span>
              </label>
              {" "}
              <select id="product-interest" name="product_interest" className="form-input" required aria-required="true">
                <option value="">
                  {t('form.productPlaceholder')}
                </option>
                <optgroup label={t('productGroups.vegetableOils')}>
                  <option value="Soybean Oil">
                    {t('products.soybeanOil')}
                  </option>
                  <option value="Palm Oil (CPO / RBD)">
                    {t('products.palmOil')}
                  </option>
                  <option value="Sunflower Oil">
                    {t('products.sunflowerOil')}
                  </option>
                  <option value="Corn Oil">
                    {t('products.cornOil')}
                  </option>
                  <option value="Canola Oil">
                    {t('products.canolaOil')}
                  </option>
                  <option value="Olive Oil">
                    {t('products.oliveOil')}
                  </option>
                </optgroup>
                <optgroup label={t('productGroups.grainsFoodstuffs')}>
                  <option value="Rice">
                    {t('products.rice')}
                  </option>
                  <option value="Wheat">
                    {t('products.wheat')}
                  </option>
                  <option value="Beans">
                    {t('products.beans')}
                  </option>
                  <option value="Peas">
                    {t('products.peas')}
                  </option>
                  <option value="Lentils">
                    {t('products.lentils')}
                  </option>
                  <option value="Tea">
                    {t('products.tea')}
                  </option>
                  <option value="Coffee">
                    {t('products.coffee')}
                  </option>
                  <option value="Sugar (ICUMSA 45 / 150 / 600)">
                    {t('products.sugar')}
                  </option>
                  <option value="Salt">
                    {t('products.salt')}
                  </option>
                </optgroup>
                <optgroup label={t('productGroups.agriculturalInputs')}>
                  <option value="Chemical Fertilizers (Urea / DAP / NPK)">
                    {t('products.chemicalFertilizers')}
                  </option>
                  <option value="Organic Fertilizers">
                    {t('products.organicFertilizers')}
                  </option>
                  <option value="Liming Agents">
                    {t('products.limingAgents')}
                  </option>
                  <option value="Herbicides">
                    {t('products.herbicides')}
                  </option>
                  <option value="Insecticides">
                    {t('products.insecticides')}
                  </option>
                  <option value="Fungicides">
                    {t('products.fungicides')}
                  </option>
                </optgroup>
                <option value="general">
                  {t('products.general')}
                </option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="quantity">
                {t('form.quantity')}
              </label>
              {" "}
              <input type="text" id="quantity" name="quantity" className="form-input" placeholder={t('form.quantityPh')} />
            </div>
            <div className="form-group">
              <label htmlFor="message">
                {t('form.message')}{" "}
                <span className="required" aria-hidden="true">
                  *
                </span>
              </label>
              {" "}
              <textarea id="message" name="message" className="form-input" rows="5" required aria-required="true" placeholder={t('form.messagePh')} />
            </div>
            <div className="form-checkbox-group">
              <input type="checkbox" id="consent" name="consent" required aria-required="true" />
              {" "}
              <label htmlFor="consent">
                {t('form.consent')}
              </label>
            </div>
            <div id="form-success" className="form-success-msg" role="alert" aria-live="polite">
              {t('form.success')}
            </div>
            <button type="submit" className="form-submit-btn" id="submit-btn" aria-label={t('form.submitAria')}>
              <span>
                {t('form.submit')}
              </span>
              {" "}
              <span className="dir-arrow" aria-hidden="true">
                →
              </span>
            </button>
            <p className="form-note">
              {t('form.note')}
            </p>
          </form>
        </section>
      </div>
    </main>
    {/* OFFICE & MAP SECTION */}
    <section className="map-section section" style={{ paddingTop: "0" }} aria-labelledby="office-heading">
      <div className="container">
        <div className="office-section-header reveal">
          <span className="section-label">
            {t('office.label')}
          </span>
          <h2 id="office-heading">
            {t('office.heading')}
          </h2>
          <p>
            {t('office.intro')}
          </p>
        </div>
        <div className="office-map-grid">
          <figure className="office-photo-card reveal reveal-left">
            <img src="/assets/images/office_building.webp" alt={t('office.photoAlt')} loading="lazy" decoding="async" />
            <figcaption>
              <h5>
                {t('office.hqTitle')}
              </h5>
              <p>
                {t('office.hqSubtitle')}
              </p>
            </figcaption>
          </figure>
          <div className="map-container reveal reveal-right">
            <iframe src={"https://www.google.com/maps?q=Dataran%20Palma%2C%20Jalan%20Selaman%201%2C%2068000%20Ampang%2C%20Selangor%2C%20Malaysia&z=16&output=embed"} allowFullScreen="" loading="lazy" referrerPolicy="no-referrer-when-downgrade" title={t('office.mapTitle')} aria-label={t('office.mapAria')}></iframe>
            <div className="map-overlay-card">
              <h5>
                {t('office.overlayTitle')}
              </h5>
              <p>
                {t('office.overlayLine1')}
                <br />
                {t('office.overlayLine2')}
                <br />
                {t('office.overlayLine3')}
              </p>
              <a className="map-directions-btn" href={"https://www.google.com/maps/dir/?api=1&destination=Dataran+Palma,+Jalan+Selaman+1,+68000+Ampang,+Selangor,+Malaysia"} target="_blank" rel="noopener">
                {" "}{t('office.directions')}{" "}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
    {/* TRUST SECTION — SSM */}
    <section style={{ background: "var(--cream)", padding: "var(--space-16) 0" }} aria-labelledby="trust-heading">
      <div className="container" style={{ textAlign: "center" }}>
        <span className="section-label">
          {t('trust.label')}
        </span>
        <h2 id="trust-heading">
          {t('trust.heading')}
        </h2>
        <p style={{ maxWidth: "560px", margin: "var(--space-4) auto var(--space-8)" }}>
          {t('trust.line1')}
          <br />
          {" "}{t('trust.regNoLabel')}{" "}
          <strong style={{ color: "var(--navy-700)" }} dir="ltr">
            202501016344 (1618413-W)
          </strong>
        </p>
        <a href="/assets/images/al_rayess_ssm.png" target="_blank" rel="noopener" className="btn btn-navy">
          {" "}{t('trust.viewDoc')}{" "}
        </a>
      </div>
    </section>
    <div id="footer-placeholder"></div>
    </>
  );
}
