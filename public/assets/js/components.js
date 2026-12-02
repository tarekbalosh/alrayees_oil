/**
 * AL RAYEES SDN BHD — Shared Components
 * Injects navbar and footer into every page.
 * Localised: strings come from messages/*.json ("shell" namespace) via the
 * #i18n-shell JSON blob rendered by RootShell; links get the /ar prefix in Arabic.
 */

'use strict';

const I18N = (function () {
  try { return JSON.parse(document.getElementById('i18n-shell').textContent); }
  catch (e) { return { locale: 'en', shell: {} }; }
})();
const LOCALE = I18N.locale === 'ar' ? 'ar' : 'en';
const T = (k) => (I18N.shell && I18N.shell[k]) || k;
// Locale-aware internal path: English stays on root, Arabic lives under /ar.
const P = (path) => {
  if (LOCALE !== 'ar') return path;
  if (path === '/') return '/ar';
  return '/ar' + (path.charAt(0) === '/' ? path : '/' + path);
};
const stripLocale = (pathname) => pathname.replace(/^\/ar(?=\/|$)/, '') || '/';
const otherLocale = LOCALE === 'ar' ? 'en' : 'ar';
function switchHref() {
  const base = stripLocale(location.pathname);
  const target = otherLocale === 'ar' ? (base === '/' ? '/ar' : '/ar' + base) : base;
  return target + location.search + location.hash;
}
// Language switcher shows the OTHER language in its own script (العربية / English).
function LANG_LINK(cls) {
  return `<a href="${switchHref()}" class="${cls}" data-lang-switch="${otherLocale}" hreflang="${otherLocale}" lang="${otherLocale}" aria-label="${T('switchAria')}">${T('switchLabel')}</a>`;
}


const NAV_HTML = `
<nav id="navbar" role="navigation" aria-label="${T('mainNav')}">
  <div class="container nav-inner">
    <a href="${P('/')}" class="nav-logo" aria-label="${T('homeAria')}">
      <img
        src="/assets/images/al_rayees_sdn_bhd_logo.png"
        alt="${T('logoAlt')}"
        class="nav-logo-img"
      />
    </a>
    <ul class="nav-links" role="list">
      <li><a href="${P('/')}" class="nav-link">${T('home')}</a></li>
      <li><a href="${P('/about')}" class="nav-link">${T('about')}</a></li>
      <li>
        <a href="${P('/products')}" class="nav-link" aria-haspopup="true">
          ${T('products')} <span class="nav-caret" aria-hidden="true">▾</span>
        </a>
        <div class="nav-dropdown" role="menu">
          <a href="${P('/products')}" role="menuitem">
            <span class="dd-icon">🛒</span> ${T('shopAll')}
          </a>
          <a href="${P('/vegetable-oils')}" role="menuitem">
            <span class="dd-icon">🫒</span> ${T('vegOils')}
          </a>
          <a href="${P('/grains-foodstuffs')}" role="menuitem">
            <span class="dd-icon">🌾</span> ${T('grains')}
          </a>
          <a href="${P('/agricultural-inputs')}" role="menuitem">
            <span class="dd-icon">🌱</span> ${T('agri')}
          </a>
        </div>
      </li>
      <li><a href="${P('/contact')}" class="nav-link">${T('contact')}</a></li>
    </ul>
    <div class="nav-actions">
      <div class="nav-lang-item">${LANG_LINK("nav-lang")}</div>
      <a href="${P('/cart')}" class="nav-cart" aria-label="${T('cartAria')}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6"/></svg><span class="nav-cart-count" data-cart-count hidden>0</span></a>
      <a href="${P('/contact')}" class="nav-link nav-cta" aria-label="${T('getQuote')}">
        ${T('getQuote')}
      </a>
    </div>
    <a href="${P('/cart')}" class="nav-cart nav-cart--mobile" aria-label="${T('cartAria')}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6"/></svg><span class="nav-cart-count" data-cart-count hidden>0</span></a>
    <button type="button" class="nav-hamburger" id="nav-hamburger" aria-label="${T('toggleMenu')}" aria-expanded="false" aria-controls="nav-mobile">
      <span></span><span></span><span></span>
    </button>
  </div>
</nav>

<div id="nav-mobile-backdrop" class="nav-drawer-backdrop" aria-hidden="true"></div>
<aside id="nav-mobile" class="nav-mobile" role="dialog" aria-label="${T('mobileNav')}" aria-modal="true" aria-hidden="true">
  <div class="nav-mobile-header">
    <a href="${P('/')}" class="nav-mobile-brand" aria-label="${T('homeAria')}">
      <img src="/assets/images/al_rayees_sdn_bhd_logo.png" alt="${T('logoAlt')}" />
    </a>
    <button type="button" class="nav-mobile-close" id="nav-mobile-close" aria-label="${T('closeNav')}">
      <span aria-hidden="true">&times;</span>
    </button>
  </div>
  <nav class="nav-mobile-body" aria-label="${T('mobileMenu')}">
    <a href="${P('/')}" class="nav-mobile-link"><span class="nm-icon" aria-hidden="true">🏠</span> ${T('home')}</a>
    <a href="${P('/about')}" class="nav-mobile-link"><span class="nm-icon" aria-hidden="true">🏢</span> ${T('about')}</a>
    <div class="nav-mobile-group">
      <button type="button" class="nav-mobile-accordion" id="nav-mobile-products-toggle" aria-expanded="true" aria-controls="nav-mobile-products-list">
        <span class="nav-mobile-accordion-label"><span class="nm-icon" aria-hidden="true">📦</span> ${T('products')}</span>
        <span class="nav-mobile-chevron" aria-hidden="true">▾</span>
      </button>
      <div id="nav-mobile-products-list" class="nav-mobile-sublinks">
        <a href="${P('/products')}" class="nav-mobile-sublink"><span class="nm-icon" aria-hidden="true">🛒</span> ${T('shopAll')}</a>
        <a href="${P('/vegetable-oils')}" class="nav-mobile-sublink"><span class="nm-icon" aria-hidden="true">🫒</span> ${T('vegOils')}</a>
        <a href="${P('/grains-foodstuffs')}" class="nav-mobile-sublink"><span class="nm-icon" aria-hidden="true">🌾</span> ${T('grains')}</a>
        <a href="${P('/agricultural-inputs')}" class="nav-mobile-sublink"><span class="nm-icon" aria-hidden="true">🌱</span> ${T('agri')}</a>
      </div>
    </div>
    <a href="${P('/contact')}" class="nav-mobile-link"><span class="nm-icon" aria-hidden="true">📞</span> ${T('contact')}</a>
    <a href="${P('/cart')}" class="nav-mobile-link"><span class="nm-icon" aria-hidden="true">🧺</span> ${T('cart')} <span class="nav-cart-count nav-cart-count--inline" data-cart-count hidden>0</span></a>
  </nav>
  <div class="nav-mobile-footer">
    <a href="${P('/contact')}" class="mobile-cta">📩 ${T('getQuote')}</a>
    <div class="nav-mobile-lang">${LANG_LINK("nav-lang nav-lang--mobile")}</div>
    <div class="nav-mobile-quick">
      <a href="https://wa.me/601168206810" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">💬 WhatsApp</a>
      <a href="mailto:info@alrayeesmy.com" aria-label="${T('email')}">✉ ${T('emailShort')}</a>
    </div>
  </div>
</aside>
`;

const FOOTER_HTML = `
<footer class="site-footer" role="contentinfo">
  <div class="container">
    <div class="footer-top">
      <div class="footer-brand">
        <!-- Same PNG logo as navbar, displayed on a silver card so it matches exactly -->
        <div class="footer-logo-card">
          <img
            src="/assets/images/al_rayees_sdn_bhd_logo.png"
            alt="${T('logoAlt')}"
            class="footer-logo-img"
          />
        </div>
        <p>${T('footerBlurb')}</p>
        <div class="footer-social">
          <a href="https://wa.me/601168206810" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="${T('chatWhatsApp')}" class="footer-social-btn footer-social-btn--wa">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
              <path d="M9.5 9.2c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4 0 .6l-.4.5c-.1.2-.2.3-.1.5.3.6.9 1.3 1.6 1.7.2.1.4.1.5-.1l.6-.6c.2-.2.4-.2.6-.1l1.5.7c.3.1.4.3.4.5 0 .6-.3 1.2-.9 1.5-.5.2-1.2.3-2.1 0-1.1-.4-2.3-1.1-3.3-2.1s-1.7-2.1-2-3.2c-.2-.8-.1-1.6.3-2.1z" fill="currentColor" stroke="none"/>
            </svg>
          </a>
          <a href="mailto:info@alrayeesmy.com" aria-label="${T('email')}" title="${T('emailUs')}" class="footer-social-btn">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2.5"/>
              <path d="m3.5 7 8.5 6 8.5-6"/>
            </svg>
          </a>
        </div>
      </div>
      <div class="footer-col">
        <h6>${T('products')}</h6>
        <ul>
          <li><a href="${P('/vegetable-oils')}">${T('vegOils')}</a></li>
          <li><a href="${P('/grains-foodstuffs')}">${T('grains')}</a></li>
          <li><a href="${P('/agricultural-inputs')}">${T('agri')}</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h6>${T('company')}</h6>
        <ul>
          <li><a href="${P('/about')}">${T('about')}</a></li>
          <li><a href="${P('/#global')}">${T('globalReach')}</a></li>
          <li><a href="${P('/#ssm')}">${T('companyReg')}</a></li>
          <li><a href="${P('/contact')}">${T('contactUs')}</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h6>${T('contact')}</h6>
        <div class="footer-contact-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </span>
          <span>${T('address')}</span>
        </div>
        <div class="footer-contact-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/>
            </svg>
          </span>
          <span><a href="tel:+601168206810" dir="ltr">+60 11 6820 6810</a></span>
        </div>
        <div class="footer-contact-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 6 2 18 2 18 9"/>
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
              <rect x="6" y="14" width="12" height="8" rx="1"/>
            </svg>
          </span>
          <span dir="ltr">+60 3 4266 2961</span>
        </div>
        <div class="footer-contact-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2.5"/>
              <path d="m3.5 7 8.5 6 8.5-6"/>
            </svg>
          </span>
          <span><a href="mailto:info@alrayeesmy.com" dir="ltr">info@alrayeesmy.com</a></span>
        </div>
        <div class="footer-contact-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="2" y1="12" x2="22" y2="12"/>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
            </svg>
          </span>
          <span><a href="https://www.alrayeesmy.com" dir="ltr">www.alrayeesmy.com</a></span>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <p>${T('copyright')}</p>
      <div class="footer-legal">
        <a href="${P('/refund-policy')}">${T('refundPolicy')}</a>
        <a href="${P('/terms')}">${T('terms')}</a>
        <a href="${P('/privacy')}">${T('privacy')}</a>
        <a href="/sitemap.xml">${T('sitemap')}</a>
      </div>
    </div>
  </div>
</footer>
`;

const FLOATS_HTML = `
<a href="https://wa.me/601168206810?text=${encodeURIComponent(T('waText'))}"
   id="whatsapp-float"
   target="_blank"
   rel="noopener"
   aria-label="${T('chatWhatsApp')}"
   title="${T('whatsAppUs')}">
  <svg viewBox="0 0 32 32" width="28" height="28" fill="currentColor" aria-hidden="true">
    <path d="M16.002 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.256.59 4.458 1.71 6.4L3.1 28.8l6.584-1.726A12.74 12.74 0 0 0 16.002 28.8c7.06 0 12.8-5.74 12.8-12.8s-5.74-12.8-12.8-12.8zm0 23.438c-1.912 0-3.786-.514-5.422-1.486l-.388-.23-3.908 1.024 1.044-3.81-.252-.402a10.58 10.58 0 0 1-1.636-5.734c0-5.87 4.776-10.644 10.646-10.644 2.842 0 5.514 1.108 7.524 3.12a10.575 10.575 0 0 1 3.116 7.524c0 5.87-4.776 10.638-10.724 10.638zm5.838-7.972c-.32-.16-1.894-.934-2.188-1.04-.294-.108-.508-.16-.72.16-.214.32-.826 1.04-1.014 1.254-.186.214-.374.24-.694.08-.32-.16-1.352-.498-2.574-1.588-.952-.85-1.594-1.898-1.78-2.218-.188-.32-.02-.494.14-.652.144-.144.32-.374.48-.56.16-.188.214-.32.32-.534.108-.214.054-.4-.026-.56-.08-.16-.72-1.734-.986-2.374-.26-.624-.524-.54-.72-.55l-.614-.01c-.214 0-.56.08-.854.4-.294.32-1.12 1.094-1.12 2.668s1.148 3.094 1.308 3.308c.16.214 2.258 3.448 5.47 4.834.764.33 1.36.526 1.826.674.768.244 1.466.21 2.018.128.616-.092 1.894-.774 2.16-1.522.268-.748.268-1.388.188-1.522-.08-.134-.294-.214-.614-.374z"/>
  </svg>
</a>
<button id="back-to-top" aria-label="${T('backToTop')}" title="${T('backToTop')}">↑</button>
`;

/* ── App-like PWA chrome: bottom tab bar, product sheet,
      offline banner, install prompt (mobile-first) ──────── */
const BOTTOM_NAV_HTML = `
<nav id="bottom-nav" class="bottom-nav" aria-label="${T('primary')}">
  <a href="${P('/')}" class="bn-item" data-nav="home">
    <span class="bn-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg></span>
    <span class="bn-label">${T('home')}</span>
  </a>
  <button type="button" class="bn-item" data-action="products" aria-haspopup="dialog" aria-expanded="false">
    <span class="bn-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg></span>
    <span class="bn-label">${T('products')}</span>
  </button>
  <a href="${P('/contact')}" class="bn-item" data-nav="contact">
    <span class="bn-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg></span>
    <span class="bn-label">${T('contact')}</span>
  </a>
  <button type="button" class="bn-item" data-action="menu" aria-haspopup="menu" aria-expanded="false">
    <span class="bn-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></svg></span>
    <span class="bn-label">${T('menu')}</span>
  </button>
</nav>`;

const PWA_UI_HTML = `
<div id="pwa-sheet-scrim" class="pwa-sheet-scrim" hidden></div>
<div id="products-sheet" class="pwa-sheet" role="dialog" aria-modal="true" aria-label="${T('productCategories')}" hidden>
  <span class="pwa-sheet-handle" aria-hidden="true"></span>
  <h4 class="pwa-sheet-title">${T('ourProducts')}</h4>
  <a href="${P('/products')}" class="pwa-sheet-link"><span class="pl-icon">🛒</span> ${T('shopAll')} <span class="pl-arrow" aria-hidden="true">›</span></a>
  <a href="${P('/vegetable-oils')}" class="pwa-sheet-link"><span class="pl-icon">🫒</span> ${T('vegOils')} <span class="pl-arrow" aria-hidden="true">›</span></a>
  <a href="${P('/grains-foodstuffs')}" class="pwa-sheet-link"><span class="pl-icon">🌾</span> ${T('grains')} <span class="pl-arrow" aria-hidden="true">›</span></a>
  <a href="${P('/agricultural-inputs')}" class="pwa-sheet-link"><span class="pl-icon">🌱</span> ${T('agri')} <span class="pl-arrow" aria-hidden="true">›</span></a>
</div>

<div id="install-pill" class="install-pill" role="dialog" aria-label="${T('installApp')}" hidden>
  <img src="/assets/images/icon-192.png" alt="" class="ip-icon"/>
  <div class="ip-text">
    <strong>${T('installTitle')}</strong>
    <span>${T('installText')}</span>
  </div>
  <button type="button" class="ip-install" id="install-accept">${T('install')}</button>
  <button type="button" class="ip-close" id="install-dismiss" aria-label="${T('dismissInstall')}">&times;</button>
</div>`;

// Inject into page
(function inject() {
  if (document.getElementById('navbar')) return;
  // Nav
  const navPlaceholder = document.getElementById('nav-placeholder');
  if (navPlaceholder) navPlaceholder.outerHTML = NAV_HTML;
  else document.body.insertAdjacentHTML('afterbegin', NAV_HTML);

  // Footer
  const footerPlaceholder = document.getElementById('footer-placeholder');
  if (footerPlaceholder) footerPlaceholder.outerHTML = FOOTER_HTML;
  else document.body.insertAdjacentHTML('beforeend', FOOTER_HTML);

  // Float buttons
  document.body.insertAdjacentHTML('beforeend', FLOATS_HTML);

  // App-like PWA chrome (bottom nav, sheet, offline banner, install pill)
  document.body.insertAdjacentHTML('beforeend', BOTTOM_NAV_HTML);
  document.body.insertAdjacentHTML('beforeend', PWA_UI_HTML);

  // Language switcher: recompute the exact counterpart URL at click time (client-side
  // navigations may have changed the path) and persist the choice for next-intl.
  document.querySelectorAll('[data-lang-switch]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const target = a.getAttribute('data-lang-switch');
      document.cookie = 'NEXT_LOCALE=' + target + '; path=/; max-age=31536000; samesite=lax';
      window.location.href = switchHref();
    });
  });
})();

/* ── Cart badge: reads the saved cart (localStorage) and keeps every
      [data-cart-count] in sync. Safe against missing/corrupt data. ───── */
(function cartBadge() {
  function readCount() {
    try {
      const raw = JSON.parse(localStorage.getItem('alrayees_cart_v3') || localStorage.getItem('alrayees_cart_v2'));
      const items = raw && Array.isArray(raw.items) ? raw.items : [];
      return items.filter(i => i && typeof i.slug === 'string' && (Number(i.qty) > 0 || Number(i.qtyKg) > 0)).length;
    } catch (e) { return 0; }
  }
  function render() {
    const n = readCount();
    document.querySelectorAll('[data-cart-count]').forEach(el => {
      el.textContent = n > 99 ? '99+' : String(n);
      el.hidden = n === 0;
    });
    document.querySelectorAll('.nav-cart').forEach(a => a.setAttribute('aria-label', T('cartCount').replace('{n}', n)));
  }
  render();
  window.addEventListener('alrayees:cart-updated', render);
  window.addEventListener('storage', render);
  window.addEventListener('pageshow', render);
})();
