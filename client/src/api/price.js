// Prices can be typed as 45,00,000, 45 L, 1.2 cr or 1 cr 20 L. The same code is
// in client/src/api/price.js and server/lib/price.js; change them together.
const UNITS = { __proto__: null, k: 1e3, thousand: 1e3, l: 1e5, lac: 1e5, lacs: 1e5, lakh: 1e5, lakhs: 1e5, cr: 1e7, crs: 1e7, crore: 1e7, crores: 1e7 };
const NUMBER = String.raw`(\d+\.?\d*|\.\d+)`;

// The amount in rupees, or null for anything that isn't a price.
export function priceOf(text) {
  const typed = String(text).toLowerCase().replace(/[₹,\s]/g, '');
  if (new RegExp(`^${NUMBER}$`).test(typed)) return Number.isFinite(Number(typed)) ? Number(typed) : null;
  const parts = [...typed.matchAll(new RegExp(String.raw`${NUMBER}([a-z]+)\.?`, 'g'))];
  if (!parts.length || parts.map((part) => part[0]).join('') !== typed) return null;
  // Each unit must be known and smaller than the one before it.
  const units = parts.map((part) => UNITS[part[2]]);
  if (units.some((unit, i) => !unit || unit >= units[i - 1])) return null;
  const amount = Math.round(parts.reduce((sum, part, i) => sum + Number(part[1]) * units[i], 0) * 100) / 100;
  return Number.isFinite(amount) ? amount : null;
}

// With Indian commas: 45,00,000.
const inFigures = (amount) => amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const formatPrice = (amount) => `₹${inFigures(amount)}`;
// What a price box shows once you leave it. Text that isn't a price is left alone.
export const tidyPrice = (text) => {
  const amount = priceOf(text);
  return amount === null ? String(text) : inFigures(amount);
};
