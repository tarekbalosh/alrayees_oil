/**
 * AL RAYEES SDN BHD — Shared Components
 * Injects navbar and footer into every page
 */

'use strict';

const NAV_HTML = `
<nav id="navbar" role="navigation" aria-label="Main navigation">
  <div class="container nav-inner">
    <a href="/" class="nav-logo" aria-label="Al Rayees SDN BHD Home">
      <img
        src="/assets/images/al_rayees_sdn_bhd_logo.png"
        alt="Al Rayees SDN BHD Logo"
        class="nav-logo-img"
      />
    </a>
    <ul class="nav-links" role="list">
      <li><a href="/" class="nav-link">Home</a></li>
      <li><a href="/about" class="nav-link">About Us</a></li>
      <li>
        <a href="/products" class="nav-link" aria-haspopup="true">
          Products <span class="nav-caret" aria-hidden="true">▾</span>
        </a>
        <div class="nav-dropdown" role="menu">
          <a href="/products" role="menuitem">
            <span class="dd-icon">🛒</span> Shop All Products
          </a>
          <a href="/vegetable-oils" role="menuitem">
            <span class="dd-icon">🫒</span> Vegetable Oils
          </a>
          <a href="/grains-foodstuffs" role="menuitem">
            <span class="dd-icon">🌾</span> Grains & Foodstuffs
          </a>
          <a href="/agricultural-inputs" role="menuitem">
            <span class="dd-icon">🌱</span> Agricultural Inputs
          </a>
        </div>
      </li>
      <li><a href="/contact" class="nav-link">Contact</a></li>
      <li>
        <a href="/cart" class="nav-cart" aria-label="Shopping cart"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6"/></svg><span class="nav-cart-count" data-cart-count hidden>0</span></a>
      </li>
      <li>
        <a href="/contact" class="nav-link nav-cta" aria-label="Get a quote">
          Get a Quote
        </a>
      </li>
    </ul>
    <a href="/cart" class="nav-cart nav-cart--mobile" aria-label="Shopping cart"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6"/></svg><span class="nav-cart-count" data-cart-count hidden>0</span></a>
    <button type="button" class="nav-hamburger" id="nav-hamburger" aria-label="Toggle menu" aria-expanded="false" aria-controls="nav-mobile">
      <span></span><span></span><span></span>
    </button>
  </div>
</nav>

<div id="nav-mobile-backdrop" class="nav-drawer-backdrop" aria-hidden="true"></div>
<aside id="nav-mobile" class="nav-mobile" role="dialog" aria-label="Mobile navigation" aria-modal="true" aria-hidden="true">
  <div class="nav-mobile-header">
    <a href="/" class="nav-mobile-brand" aria-label="Al Rayees SDN BHD Home">
      <img src="/assets/images/al_rayees_sdn_bhd_logo.png" alt="Al Rayees SDN BHD Logo" />
    </a>
    <button type="button" class="nav-mobile-close" id="nav-mobile-close" aria-label="Close navigation menu">
      <span aria-hidden="true">&times;</span>
    </button>
  </div>
  <nav class="nav-mobile-body" aria-label="Mobile menu">
    <a href="/" class="nav-mobile-link"><span class="nm-icon" aria-hidden="true">🏠</span> Home</a>
    <a href="/about" class="nav-mobile-link"><span class="nm-icon" aria-hidden="true">🏢</span> About Us</a>
    <div class="nav-mobile-group">
      <button type="button" class="nav-mobile-accordion" id="nav-mobile-products-toggle" aria-expanded="true" aria-controls="nav-mobile-products-list">
        <span class="nav-mobile-accordion-label"><span class="nm-icon" aria-hidden="true">📦</span> Products</span>
        <span class="nav-mobile-chevron" aria-hidden="true">▾</span>
      </button>
      <div id="nav-mobile-products-list" class="nav-mobile-sublinks">
        <a href="/products" class="nav-mobile-sublink"><span class="nm-icon" aria-hidden="true">🛒</span> Shop All Products</a>
        <a href="/vegetable-oils" class="nav-mobile-sublink"><span class="nm-icon" aria-hidden="true">🫒</span> Vegetable Oils</a>
        <a href="/grains-foodstuffs" class="nav-mobile-sublink"><span class="nm-icon" aria-hidden="true">🌾</span> Grains &amp; Foodstuffs</a>
        <a href="/agricultural-inputs" class="nav-mobile-sublink"><span class="nm-icon" aria-hidden="true">🌱</span> Agricultural Inputs</a>
      </div>
    </div>
    <a href="/contact" class="nav-mobile-link"><span class="nm-icon" aria-hidden="true">📞</span> Contact</a>
    <a href="/cart" class="nav-mobile-link"><span class="nm-icon" aria-hidden="true">🧺</span> Cart <span class="nav-cart-count nav-cart-count--inline" data-cart-count hidden>0</span></a>
  </nav>
  <div class="nav-mobile-footer">
    <a href="/contact" class="mobile-cta">📩 Get a Quote</a>
    <div class="nav-mobile-quick">
      <a href="https://wa.me/601168206810" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">💬 WhatsApp</a>
      <a href="mailto:info@alrayeesmy.com" aria-label="Email">✉ Email</a>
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
            alt="Al Rayees SDN BHD Logo"
            class="footer-logo-img"
          />
        </div>
        <p>Al Rayees SDN BHD is a global trading corporation specializing in agricultural commodities, vegetable oils, grains, fertilizers, and industrial raw materials — connecting producers worldwide with international markets.</p>
        <div class="footer-social">
          <a href="https://wa.me/601168206810" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="Chat on WhatsApp" class="footer-social-btn footer-social-btn--wa">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
              <path d="M9.5 9.2c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4 0 .6l-.4.5c-.1.2-.2.3-.1.5.3.6.9 1.3 1.6 1.7.2.1.4.1.5-.1l.6-.6c.2-.2.4-.2.6-.1l1.5.7c.3.1.4.3.4.5 0 .6-.3 1.2-.9 1.5-.5.2-1.2.3-2.1 0-1.1-.4-2.3-1.1-3.3-2.1s-1.7-2.1-2-3.2c-.2-.8-.1-1.6.3-2.1z" fill="currentColor" stroke="none"/>
            </svg>
          </a>
          <a href="mailto:info@alrayeesmy.com" aria-label="Email" title="Email Al Rayees" class="footer-social-btn">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2.5"/>
              <path d="m3.5 7 8.5 6 8.5-6"/>
            </svg>
          </a>
        </div>
      </div>
      <div class="footer-col">
        <h6>Products</h6>
        <ul>
          <li><a href="/vegetable-oils">Vegetable Oils</a></li>
          <li><a href="/grains-foodstuffs">Grains &amp; Foodstuffs</a></li>
          <li><a href="/agricultural-inputs">Agricultural Inputs</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h6>Company</h6>
        <ul>
          <li><a href="/about">About Us</a></li>
          <li><a href="/#global">Global Reach</a></li>
          <li><a href="/#ssm">Company Registration</a></li>
          <li><a href="/contact">Contact Us</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h6>Contact</h6>
        <div class="footer-contact-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </span>
          <span>B6-M, Jalan Selaman 1, Dataran Palma, 68000 Ampang, Selangor, Malaysia</span>
        </div>
        <div class="footer-contact-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/>
            </svg>
          </span>
          <span><a href="tel:+601168206810">+60 11 6820 6810</a></span>
        </div>
        <div class="footer-contact-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 6 2 18 2 18 9"/>
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
              <rect x="6" y="14" width="12" height="8" rx="1"/>
            </svg>
          </span>
          <span>+60 3 4266 2961</span>
        </div>
        <div class="footer-contact-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2.5"/>
              <path d="m3.5 7 8.5 6 8.5-6"/>
            </svg>
          </span>
          <span><a href="mailto:info@alrayeesmy.com">info@alrayeesmy.com</a></span>
        </div>
        <div class="footer-contact-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="2" y1="12" x2="22" y2="12"/>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
            </svg>
          </span>
          <span><a href="https://www.alrayeesmy.com">www.alrayeesmy.com</a></span>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <p>© 2026 <strong>Al Rayees SDN BHD</strong>. All rights reserved. | Reg. No. 202501016344 (1618413-W) | Payments powered by <strong>Fiuu</strong> (MYR · Cards · FPX)</p>
      <div class="footer-legal">
        <a href="/refund-policy">Refund Policy</a>
        <a href="/terms">Terms &amp; Conditions</a>
        <a href="/privacy">Privacy Policy</a>
        <a href="/sitemap.xml">Sitemap</a>
      </div>
    </div>
  </div>
</footer>
`;

const FLOATS_HTML = `
<a href="https://wa.me/601168206810?text=Hello%20Al%20Rayees%2C%20I%20am%20interested%20in%20your%20products."
   id="whatsapp-float"
   target="_blank"
   rel="noopener"
   aria-label="Chat on WhatsApp"
   title="WhatsApp us">💬</a>
<button id="back-to-top" aria-label="Back to top" title="Back to top">↑</button>
`;

/* ── App-like PWA chrome: bottom tab bar, product sheet,
      offline banner, install prompt (mobile-first) ──────── */
const BOTTOM_NAV_HTML = `
<nav id="bottom-nav" class="bottom-nav" aria-label="Primary">
  <a href="/" class="bn-item" data-nav="home">
    <span class="bn-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg></span>
    <span class="bn-label">Home</span>
  </a>
  <button type="button" class="bn-item" data-action="products" aria-haspopup="dialog" aria-expanded="false">
    <span class="bn-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg></span>
    <span class="bn-label">Products</span>
  </button>
  <a href="/contact" class="bn-item" data-nav="contact">
    <span class="bn-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg></span>
    <span class="bn-label">Contact</span>
  </a>
  <button type="button" class="bn-item" data-action="menu" aria-haspopup="menu" aria-expanded="false">
    <span class="bn-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></svg></span>
    <span class="bn-label">Menu</span>
  </button>
</nav>`;

const PWA_UI_HTML = `
<div id="pwa-sheet-scrim" class="pwa-sheet-scrim" hidden></div>
<div id="products-sheet" class="pwa-sheet" role="dialog" aria-modal="true" aria-label="Product categories" hidden>
  <span class="pwa-sheet-handle" aria-hidden="true"></span>
  <h4 class="pwa-sheet-title">Our Products</h4>
  <a href="/products" class="pwa-sheet-link"><span class="pl-icon">🛒</span> Shop All Products <span class="pl-arrow" aria-hidden="true">›</span></a>
  <a href="/vegetable-oils" class="pwa-sheet-link"><span class="pl-icon">🫒</span> Vegetable Oils <span class="pl-arrow" aria-hidden="true">›</span></a>
  <a href="/grains-foodstuffs" class="pwa-sheet-link"><span class="pl-icon">🌾</span> Grains &amp; Foodstuffs <span class="pl-arrow" aria-hidden="true">›</span></a>
  <a href="/agricultural-inputs" class="pwa-sheet-link"><span class="pl-icon">🌱</span> Agricultural Inputs <span class="pl-arrow" aria-hidden="true">›</span></a>
</div>

<div id="install-pill" class="install-pill" role="dialog" aria-label="Install app" hidden>
  <img src="/assets/images/icon-192.png" alt="" class="ip-icon"/>
  <div class="ip-text">
    <strong>Install Al Rayees</strong>
    <span>Add to your home screen for quick access</span>
  </div>
  <button type="button" class="ip-install" id="install-accept">Install</button>
  <button type="button" class="ip-close" id="install-dismiss" aria-label="Dismiss install prompt">&times;</button>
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
    document.querySelectorAll('.nav-cart').forEach(a => a.setAttribute('aria-label', 'Shopping cart, ' + n + ' items'));
  }
  render();
  window.addEventListener('alrayees:cart-updated', render);
  window.addEventListener('storage', render);
  window.addEventListener('pageshow', render);
})();
