/** Decimal-safe money. No floating-point dollars ever enter the data model. */

/** Parse what a person types ("1,250.5", "$40") into cents. Null when it is not money. */
export function parseMoney(input: string): number | null {
  const s = input.trim().replace(/[$\s]/g, '').replace(/,(?=\d{3}(\D|$))/g, '');
  const m = /^(\d{1,10})?(?:\.(\d{0,2}))?$/.exec(s);
  if (!m || (!m[1] && !m[2])) return null;
  return Number(m[1] ?? 0) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

export function centsToInput(c: number | null | undefined): string {
  if (c == null) return '';
  const a = Math.abs(c);
  const frac = a % 100;
  return `${c < 0 ? '-' : ''}${Math.floor(a / 100)}${frac ? '.' + String(frac).padStart(2, '0') : ''}`;
}

let currency = 'USD';
export const setCurrency = (c: string) => { currency = c; };
export const currencySign = () => (({ EUR: '€', GBP: '£' }) as Record<string, string>)[currency] ?? '$';

/** Hides amounts on screen only. Documents, exports and calculations always use the real figure. */
let masked = false;
export const setMasked = (on: boolean) => { masked = on; };
export const isMasked = () => masked;
export const MASK = '••••••';

/** For paper, files and messages that are stored: never hidden. */
export function fmtExact(c: number, opts: { whole?: boolean } = {}): string {
  const whole = opts.whole && c % 100 === 0;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(c / 100);
}
export const fmtMoney = (c: number, opts: { whole?: boolean } = {}): string => (masked ? MASK : fmtExact(c, opts));
export function fmtCompact(c: number): string {
  if (masked) return '•••';
  if (Math.abs(c) < 100_000) return fmtExact(c, { whole: true });
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 }).format(c / 100);
}

/** quantity × unit price, rounded half-up to the cent. Quantity keeps 3 decimals. */
export const lineTotal = (quantity: number, unitCents: number) =>
  Math.floor((Math.round(quantity * 1000) * unitCents + 500) / 1000);

/** percent of an amount, rounded half-up. Percent keeps 2 decimals. */
export const percentOf = (cents: number, percent: number) =>
  Math.floor((cents * Math.round(percent * 100) + 5000) / 10000);

/** A ratio as a percentage, or null when it would be NaN or Infinity. */
export const ratio = (part: number, whole: number): number | null => (whole === 0 ? null : (part / whole) * 100);

export function fmtPct(v: number | null, digits = 0): string {
  return v == null || !Number.isFinite(v) ? '—' : `${v.toFixed(digits)}%`;
}
export const sum = <T,>(xs: readonly T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
