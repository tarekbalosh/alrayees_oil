// Export destination countries.
// Each entry can later carry per-country rules without touching components:
//   shippingPerUnit — USD per unit (MT) added to the order   (0 = quoted separately)
//   taxRate         — fraction applied to the subtotal        (0.05 = 5%)
//   restricted      — true to block a destination at checkout
const RAW = [
  ['AE', 'United Arab Emirates'], ['AF', 'Afghanistan'], ['AU', 'Australia'], ['BD', 'Bangladesh'],
  ['BH', 'Bahrain'], ['BR', 'Brazil'], ['BN', 'Brunei'], ['CA', 'Canada'], ['CN', 'China'],
  ['DE', 'Germany'], ['DJ', 'Djibouti'], ['DZ', 'Algeria'], ['EG', 'Egypt'], ['ES', 'Spain'],
  ['ET', 'Ethiopia'], ['FR', 'France'], ['GB', 'United Kingdom'], ['GH', 'Ghana'], ['GR', 'Greece'],
  ['HK', 'Hong Kong'], ['ID', 'Indonesia'], ['IN', 'India'], ['IQ', 'Iraq'], ['IT', 'Italy'],
  ['JO', 'Jordan'], ['JP', 'Japan'], ['KE', 'Kenya'], ['KR', 'South Korea'], ['KW', 'Kuwait'],
  ['LB', 'Lebanon'], ['LK', 'Sri Lanka'], ['LY', 'Libya'], ['MA', 'Morocco'], ['MM', 'Myanmar'],
  ['MV', 'Maldives'], ['MX', 'Mexico'], ['MY', 'Malaysia'], ['NG', 'Nigeria'], ['NL', 'Netherlands'],
  ['NP', 'Nepal'], ['NZ', 'New Zealand'], ['OM', 'Oman'], ['PH', 'Philippines'], ['PK', 'Pakistan'],
  ['PS', 'Palestine'], ['QA', 'Qatar'], ['SA', 'Saudi Arabia'], ['SD', 'Sudan'], ['SG', 'Singapore'],
  ['SN', 'Senegal'], ['SO', 'Somalia'], ['SY', 'Syria'], ['TH', 'Thailand'], ['TN', 'Tunisia'],
  ['TR', 'Türkiye'], ['TZ', 'Tanzania'], ['UG', 'Uganda'], ['US', 'United States'], ['VN', 'Vietnam'],
  ['YE', 'Yemen'], ['ZA', 'South Africa'],
];

export const countries = RAW.map(([code, name]) => ({
  code,
  name,
  shippingPerUnit: 0,
  taxRate: 0,
  restricted: false,
})).sort((a, b) => a.name.localeCompare(b.name));

export function getCountry(code) {
  return countries.find((c) => c.code === code) || null;
}
