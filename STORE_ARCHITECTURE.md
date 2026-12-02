# Project inspection & storefront architecture (Phase 1)

## Existing project (found before changes)
- Next.js 16 App Router, React 19, plain JS, no Tailwind, no lint/test scripts.
- Each page is a route group (`app/(about)`, `(vegetable-oils)`, ...) whose layout uses `components/RootShell.js` (shared head, CSS, scripts).
- Nav/footer are injected by `public/assets/js/components.js`; behaviour in `public/assets/js/main.js`.
- Design system: CSS variables in `public/assets/css/variables.css`; fonts Outfit/Inter/Cormorant.
- Products were hardcoded JSX on three category pages (vegetable-oils, grains-foodstuffs, agricultural-inputs).
- Untouched: all existing pages, `/success`, `config/payment.js`, `PaymentButton.js`.

## Added
- `app/(store)/` routes: `/products`, `/products/[slug]`, `/cart`, `/checkout`, `/order-confirmation`.
- `components/store/*` UI + `CartProvider` (context, localStorage `alrayees_cart_v1`, toast).
- `data/products.js` (content), `data/pricing.js` (sample prices — single place), `data/countries.js` (extensible per-country shipping/tax/restricted).
- `lib/store.js` helpers; `public/assets/css/store.css` (`.st-` scoped).

## Shared files modified (minimal)
- `components.js`: cart icon + badge, "Shop All Products" links, badge sync script.
- `main.js`: one array extended for active-tab highlighting.
- `nav-footer.css`: appended cart-icon styles.

## Out of scope / demo only
No payment gateway, database or accounts. Orders are stored in the browser only.

## Localisation
Product content in PostgreSQL (`Product.details` JSON column) supports per-locale overrides under `details.i18n.<locale>`, e.g. `details.i18n.ar`:

```json
{
  "i18n": {
    "ar": {
      "name": "زيت فول الصويا",
      "description": "...",
      "scientific": "Glycine max — مكرر / خام",
      "specs": [{ "label": "الأحماض الدهنية الحرة (FFA)", "value": "≤ 0.1%" }],
      "applications": ["الطهي"],
      "packaging": ["صهاريج سائبة"],
      "certification": "معتمد وفق معيار ISO 9001",
      "imageAlt": "زيت فول الصويا في عبوة"
    }
  }
}
```

- `mapProductRow` (`lib/productsDb.js`) exposes `i18n: details.i18n || {}` on every product object.
- `localizeProduct(product, locale)` and `localizeProducts(list, locale)` (`lib/localizeProduct.js`) overlay Arabic fields in priority order: `product.i18n.ar` (DB) → `data/productsAr.js[slug]` (static catalogue) → English field fallback. For `en` (or any non-`ar` locale), the product is returned unchanged.
- Storefront UI strings live in `messages/src/{store,shopPage,productPage,cartPage,checkoutPage,confirmationPage}/{en,ar}.json`.

