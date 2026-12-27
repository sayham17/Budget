import { addMonths, format, getDaysInMonth, parse, subMonths } from 'date-fns';

export const DEFAULT_TIMEZONE = 'Asia/Dhaka';

/**
 * Returns today's date in YYYY-MM-DD format in the specified timezone (default Asia/Dhaka).
 */
export function getTodayDateString(timeZone: string = DEFAULT_TIMEZONE): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback to local date if Intl timezone is unsupported
  }
  return format(new Date(), 'yyyy-MM-dd');
}

/**
 * Returns the current month key (YYYY-MM) in Asia/Dhaka timezone.
 */
export function getCurrentMonthKey(timeZone: string = DEFAULT_TIMEZONE): string {
  return getTodayDateString(timeZone).slice(0, 7);
}

/**
 * Extracts YYYY-MM from a YYYY-MM-DD date string.
 */
export function dateToMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

/**
 * Formats YYYY-MM as "December 2026".
 */
export function formatMonthLabel(monthKey: string): string {
  try {
    const parsed = parse(monthKey, 'yyyy-MM', new Date());
    return format(parsed, 'MMMM yyyy');
  } catch {
    return monthKey;
  }
}

/**
 * Formats YYYY-MM as short label "Dec 2026".
 */
export function formatMonthShort(monthKey: string): string {
  try {
    const parsed = parse(monthKey, 'yyyy-MM', new Date());
    return format(parsed, 'MMM yyyy');
  } catch {
    return monthKey;
  }
}

/**
 * Formats YYYY-MM-DD as "24 Dec 2026" (Bangladesh friendly format).
 */
export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const isoPart = dateStr.slice(0, 10);
    const parsed = parse(isoPart, 'yyyy-MM-dd', new Date());
    return format(parsed, 'd MMM yyyy');
  } catch {
    return dateStr;
  }
}

/**
 * Steps to previous or next month from a YYYY-MM key.
 */
export function shiftMonthKey(monthKey: string, delta: number): string {
  const parsed = parse(monthKey, 'yyyy-MM', new Date());
  const shifted = delta >= 0 ? addMonths(parsed, delta) : subMonths(parsed, Math.abs(delta));
  return format(shifted, 'yyyy-MM');
}

/**
 * Returns how many days to divide by for average daily spending in a given month.
 * For the current month, uses days elapsed so far (at least 1).
 * For past/future months, uses total days in that month.
 */
export function getActiveDaysInMonth(monthKey: string, timeZone: string = DEFAULT_TIMEZONE): number {
  const todayStr = getTodayDateString(timeZone);
  const currentMonth = todayStr.slice(0, 7);
  const parsed = parse(monthKey, 'yyyy-MM', new Date());
  const totalDays = getDaysInMonth(parsed);

  if (monthKey === currentMonth) {
    const dayOfMonth = parseInt(todayStr.slice(8, 10), 10);
    return Math.max(1, Math.min(dayOfMonth, totalDays));
  }
  return totalDays;
}
