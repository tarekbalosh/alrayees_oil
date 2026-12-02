import crypto from 'node:crypto';
import { getCountry } from '../../data/countries.js';
import {
  CURRENCY, KG_PER_MT, MAX_CONTAINERS, MAX_WEIGHT_KG,
  isPackFromProduct, calcTotals, toOrderItem, round2, kgToMt, mtToKg, lineKey,
} from '../storeClient.js';
import { getProductsBySlugs } from '../productsDb.js';
import { getFiuuConfig } from './config.js';
import { computeVcode, formatAmount } from './crypto.js';
import { orderRepository } from '../orders/repository.js';
import { LEGAL_POLICIES_VERSION } from '../../config/legal.js';

const TERMS_REQUIRED_MESSAGE =
  'You must read and agree to the Refund & Return Policy, Terms & Conditions and Privacy Policy before placing your order.';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9\s\-().]{7,20}$/;

// Unique order_number format: AR-YYYYMMDD-XXXXXX
export function generateServerOrderNumber() {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6);
  return `AR-${stamp}-${rand}`;
}

export function validateCheckoutCustomerAndCountry(body) {
  const errors = {};
  const customer = body?.customer && typeof body.customer === 'object' ? body.customer : {};
  const countryCode = String(body?.country || '').trim().toUpperCase();

  const fullName = String(customer.fullName || '').trim();
  const company = String(customer.company || '').trim();
  const email = String(customer.email || '').trim();
  const phone = String(customer.phone || '').trim();
  const address = String(customer.address || '').trim();
  const city = String(customer.city || '').trim();
  const postalCode = String(customer.postalCode || '').trim();
  const notes = String(customer.notes || '').trim();

  if (fullName.length < 2) errors.fullName = 'Please enter your full name.';
  if (!email || !EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  if (!phone || !PHONE_RE.test(phone) || phone.replace(/\D/g, '').length < 7) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (address.length < 5) errors.address = 'Please enter the delivery address.';
  if (city.length < 2) errors.city = 'Please enter the city.';

  const country = getCountry(countryCode);
  if (!country) errors.country = 'Select a valid destination country.';
  else if (country.restricted) errors.country = 'We cannot ship to this country.';

  return {
    errors,
    country,
    customer: { fullName, company, email, phone, address, city, postalCode, notes },
  };
}

// Validates cart items and recalculates prices strictly against live PostgreSQL `products` records.
// Ignores any client-supplied price/total. Enforces is_active, stock_status != 'out', min_order_qty, and container_sizes_l.
export function validateAndPriceItems(rawItems, dbProducts) {
  const bySlug = new Map(dbProducts.map((p) => [p.slug, p]));
  const merged = new Map();
  const itemErrors = [];

  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { ok: false, error: 'Your cart is empty.', items: [] };
  }

  for (const entry of rawItems) {
    const slug = typeof entry?.slug === 'string' ? entry.slug.trim() : '';
    const product = bySlug.get(slug);
    if (!product || !product.isActive) {
      itemErrors.push(`Product "${slug || 'unknown'}" is unavailable or inactive.`);
      continue;
    }
    if (product.stockStatus === 'out') {
      itemErrors.push(`Product "${product.name}" is currently out of stock.`);
      continue;
    }
    const price = Number(product.price);
    if (!Number.isFinite(price) || price <= 0) {
      itemErrors.push(`Product "${product.name}" has no valid price.`);
      continue;
    }

    if (isPackFromProduct(product)) {
      const size = Number(entry.size);
      const qty = Number(entry.qty);
      const minQty = Math.max(1, Number(product.minQty || product.minOrderQty || 1));
      if (!product.packSizes.includes(size)) {
        itemErrors.push(`Invalid container size for "${product.name}".`);
        continue;
      }
      if (!Number.isFinite(qty) || !Number.isInteger(qty) || qty < minQty || qty > MAX_CONTAINERS) {
        itemErrors.push(`Invalid container quantity for "${product.name}" (min ${minQty}).`);
        continue;
      }
      const key = lineKey(slug, size);
      const prev = merged.get(key);
      const nextQty = Math.min(MAX_CONTAINERS, (prev ? prev.qty : 0) + qty);
      const totalLiters = size * nextQty;
      merged.set(key, {
        key,
        slug,
        kind: 'pack',
        size,
        qty: nextQty,
        qtyKg: null,
        totalLiters,
        unitLabel: 'L',
        product,
        price,
        lineTotal: round2(price * totalLiters),
      });
    } else {
      const rawKg = entry.qtyKg != null ? Number(entry.qtyKg) : mtToKg(entry.qty);
      const qtyKg = Math.round(rawKg);
      const minKg = Math.max(1, Number(product.minQtyKg || Math.round(Number(product.minOrderQty || 1) * KG_PER_MT)));
      if (!Number.isFinite(qtyKg) || qtyKg < minKg || qtyKg > MAX_WEIGHT_KG) {
        itemErrors.push(`Invalid weight for "${product.name}" (min ${minKg} kg).`);
        continue;
      }
      const key = lineKey(slug, null);
      const prev = merged.get(key);
      const nextKg = Math.min(MAX_WEIGHT_KG, (prev ? prev.qtyKg : 0) + qtyKg);
      const qtyMt = kgToMt(nextKg);
      merged.set(key, {
        key,
        slug,
        kind: 'weight',
        size: null,
        qty: qtyMt,
        qtyKg: nextKg,
        totalLiters: null,
        unitLabel: 'MT',
        product,
        price,
        lineTotal: round2(price * qtyMt),
      });
    }
  }

  if (itemErrors.length > 0) {
    return { ok: false, error: itemErrors[0], items: [] };
  }

  const items = [...merged.values()];
  if (!items.length) {
    return { ok: false, error: 'Your cart contains no valid items.', items: [] };
  }
  return { ok: true, error: '', items };
}

export async function createFiuuCheckout(
  body,
  { baseUrl, config = null, repo = orderRepository, productLookup = getProductsBySlugs } = {},
) {
  const cfg = config || getFiuuConfig();
  const baseCheck = validateCheckoutCustomerAndCountry(body);
  if (Object.keys(baseCheck.errors).length > 0) {
    return { ok: false, httpStatus: 400, errors: baseCheck.errors };
  }

  if (body?.accepted_terms !== true) {
    return {
      ok: false,
      httpStatus: 400,
      errors: { accepted_terms: TERMS_REQUIRED_MESSAGE },
      error: TERMS_REQUIRED_MESSAGE,
    };
  }

  const rawItems = Array.isArray(body?.items) ? body.items : [];
  const slugs = [...new Set(rawItems.map((i) => (typeof i?.slug === 'string' ? i.slug.trim() : '')).filter(Boolean))];
  if (!slugs.length) {
    return { ok: false, httpStatus: 400, errors: { items: 'Your cart contains no valid items.' } };
  }

  // Fetch authoritative prices, active flags, stock statuses, and limits directly from PostgreSQL `products`.
  const dbProducts = await productLookup(slugs, { activeOnly: false });
  const priced = validateAndPriceItems(rawItems, dbProducts);
  if (!priced.ok) {
    return { ok: false, httpStatus: 400, errors: { items: priced.error }, error: priced.error };
  }

  const totals = calcTotals(priced.items, baseCheck.country.code);
  if (!Number.isFinite(totals.total) || totals.total <= 0) {
    return { ok: false, httpStatus: 400, errors: { items: 'Order total must be greater than zero.' } };
  }

  const orderNumber = generateServerOrderNumber();
  const termsAcceptedAt = new Date();

  // Atomically create customer, order, order_items (price & name snapshot), and pending payment.
  await repo.createOrderWithPayment({
    orderNumber,
    env: cfg.env,
    currency: CURRENCY,
    customer: baseCheck.customer,
    country: { code: baseCheck.country.code, name: baseCheck.country.name },
    items: priced.items.map(toOrderItem),
    totals,
    termsAcceptedAt,
    termsVersion: LEGAL_POLICIES_VERSION,
  });

  const amount = formatAmount(totals.total);
  const vcode = computeVcode({
    amount,
    merchantId: cfg.merchantId,
    orderId: orderNumber,
    verifyKey: cfg.verifyKey,
    currency: CURRENCY,
    extended: cfg.extendedVcode,
  });

  const origin = String(baseUrl || '').replace(/\/+$/, '');
  const locale = body?.locale === 'ar' ? 'ar' : 'en';
  const desc = priced.items.map((i) => i.product.name).join(', ').slice(0, 200);

  const fields = {
    merchant_id: cfg.merchantId,
    amount,
    orderid: orderNumber,
    bill_name: baseCheck.customer.fullName,
    bill_email: baseCheck.customer.email,
    bill_mobile: baseCheck.customer.phone,
    bill_desc: `Al Rayees Order ${orderNumber}: ${desc}`,
    country: baseCheck.country.code,
    currency: CURRENCY,
    vcode,
    returnurl:
      locale === 'ar'
        ? `${origin}/api/fiuu/return?order=${encodeURIComponent(orderNumber)}&lang=ar`
        : `${origin}/api/fiuu/return?order=${encodeURIComponent(orderNumber)}`,
    callbackurl: `${origin}/api/fiuu/callback`,
    cancelurl:
      locale === 'ar'
        ? `${origin}/ar/order-confirmation?order=${encodeURIComponent(orderNumber)}&cancelled=1`
        : `${origin}/order-confirmation?order=${encodeURIComponent(orderNumber)}&cancelled=1`,
  };

  console.info(`[Fiuu:checkout] Created pending order=${orderNumber} amount=${amount} ${CURRENCY} env=${cfg.env}`);

  return {
    ok: true,
    httpStatus: 200,
    orderId: orderNumber,
    sandbox: cfg.isSandbox,
    paymentUrl: cfg.paymentUrl,
    fields,
  };
}
