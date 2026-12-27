/**
 * Safe currency formatting and integer minor-unit (poisha) conversion utilities.
 * 1 BDT = 100 minor units (poisha).
 * All financial calculations operate strictly on integers to prevent floating-point drift.
 */

export const DEFAULT_CURRENCY_CODE = 'BDT';
export const DEFAULT_CURRENCY_SYMBOL = '৳';

/**
 * Parses a decimal string or number into integer minor units (e.g. "450.50" -> 45050).
 * Uses string splitting rather than floating-point multiplication to avoid precision issues.
 */
export function parseToMinorUnits(value: string | number): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0;
    return parseToMinorUnits(value.toFixed(2));
  }

  const cleaned = value.replace(/[৳,\s]/g, '').trim();
  if (!cleaned) return 0;

  const isNegative = cleaned.startsWith('-');
  const unsigned = isNegative ? cleaned.slice(1) : cleaned;

  if (!/^\d+(\.\d*)?$/.test(unsigned)) {
    return NaN;
  }

  const [wholePart, fracPart = ''] = unsigned.split('.');
  const paddedFrac = (fracPart + '00').slice(0, 2);
  const minor = parseInt(wholePart || '0', 10) * 100 + parseInt(paddedFrac, 10);

  return isNegative ? -minor : minor;
}

/**
 * Converts integer minor units to a plain decimal string for form inputs (e.g., 45050 -> "450.50", 500000 -> "5000").
 */
export function minorToInputString(minor: number): string {
  const abs = Math.abs(Math.trunc(minor));
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  const sign = minor < 0 ? '-' : '';
  if (frac === 0) return `${sign}${whole}`;
  return `${sign}${whole}.${frac.toString().padStart(2, '0')}`;
}

/**
 * Formats integer minor units into display currency (e.g. 500000 -> "৳5,000", 45050 -> "৳450.50", -50000 -> "-৳500").
 * Uses standard Bangladeshi/international comma grouping or en-US grouping for clean readability.
 */
export function formatCurrency(
  minor: number,
  symbol: string = DEFAULT_CURRENCY_SYMBOL,
  options?: { showDecimalsWhenZero?: boolean }
): string {
  const safeMinor = Math.trunc(Number.isFinite(minor) ? minor : 0);
  const isNegative = safeMinor < 0;
  const abs = Math.abs(safeMinor);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;

  const formattedWhole = whole.toLocaleString('en-US');
  const showDecimals = options?.showDecimalsWhenZero || frac !== 0;
  const formattedFrac = showDecimals ? `.${frac.toString().padStart(2, '0')}` : '';

  return `${isNegative ? '-' : ''}${symbol}${formattedWhole}${formattedFrac}`;
}
