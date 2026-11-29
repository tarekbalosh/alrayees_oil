// Single centralized currency configuration & formatting helpers.
// Never converts amounts between currencies — always displays each record in its stored currency.

export const STORE_CURRENCY = 'MYR';

export const CURRENCY_META = Object.freeze({
  MYR: Object.freeze({ code: 'MYR', symbol: 'RM', locale: 'en-MY', name: 'Malaysian Ringgit' }),
  USD: Object.freeze({ code: 'USD', symbol: '$', locale: 'en-US', name: 'US Dollar' }),
  SGD: Object.freeze({ code: 'SGD', symbol: 'S$', locale: 'en-SG', name: 'Singapore Dollar' }),
  EUR: Object.freeze({ code: 'EUR', symbol: '€', locale: 'en-IE', name: 'Euro' }),
  GBP: Object.freeze({ code: 'GBP', symbol: '£', locale: 'en-GB', name: 'British Pound' }),
  AED: Object.freeze({ code: 'AED', symbol: 'AED', locale: 'en-AE', name: 'UAE Dirham' }),
  SAR: Object.freeze({ code: 'SAR', symbol: 'SAR', locale: 'en-SA', name: 'Saudi Riyal' }),
});

const numberFormatters = new Map();

function getNumberFormatter(locale = 'en-US') {
  if (!numberFormatters.has(locale)) {
    numberFormatters.set(
      locale,
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    );
  }
  return numberFormatters.get(locale);
}

export function normalizeCurrency(code) {
  const clean = String(code || '').trim().toUpperCase();
  return clean && /^[A-Z]{3}$/.test(clean) ? clean : STORE_CURRENCY;
}

export function getCurrencyInfo(code) {
  const norm = normalizeCurrency(code);
  return CURRENCY_META[norm] || { code: norm, symbol: norm, locale: 'en-US', name: norm };
}

/**
 * Formats an amount in its exact stored currency with thousands separators and 2 decimals.
 * Example: formatCurrency(1234.5, 'MYR') -> "RM 1,234.50"
 * Example: formatCurrency(1234.5, 'USD') -> "$1,234.50"
 */
export function formatCurrency(amount, currency = STORE_CURRENCY) {
  const num = Number(amount ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  const info = getCurrencyInfo(currency);
  const formatted = getNumberFormatter('en-US').format(Math.abs(safe));
  const sign = safe < 0 ? '-' : '';
  if (info.symbol === '$' || info.symbol === '€' || info.symbol === '£') {
    return `${sign}${info.symbol}${formatted}`;
  }
  return `${sign}${info.symbol} ${formatted}`;
}

export function formatInteger(value) {
  const num = Math.round(Number(value ?? 0));
  return Number.isFinite(num) ? num.toLocaleString('en-US') : '0';
}

export function formatDecimal(value, digits = 2) {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return (0).toFixed(digits);
  return num.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * Groups monetary rows strictly by their stored currency so multi-currency amounts
 * are NEVER summed into a single meaningless number.
 */
export function groupAmountsByCurrency(rows, getAmount = (r) => r.amount, getCurrency = (r) => r.currency) {
  const map = new Map();
  for (const row of rows || []) {
    const cur = normalizeCurrency(getCurrency(row));
    const amt = Number(getAmount(row) ?? 0);
    if (!Number.isFinite(amt)) continue;
    const prev = map.get(cur) || { currency: cur, total: 0, count: 0 };
    prev.total = Math.round((prev.total + amt + Number.EPSILON) * 100) / 100;
    prev.count += 1;
    map.set(cur, prev);
  }
  return [...map.values()]
    .map((entry) => ({
      ...entry,
      avg: entry.count > 0 ? Math.round((entry.total / entry.count + Number.EPSILON) * 100) / 100 : 0,
    }))
    .sort((a, b) => {
      if (a.currency === STORE_CURRENCY) return -1;
      if (b.currency === STORE_CURRENCY) return 1;
      return b.total - a.total;
    });
}
