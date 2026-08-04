/**
 * Display formatting. Centralised so currency and relative times look the same
 * everywhere, and so switching locale is a one-line change.
 */

const currencyFormatters = new Map<string, Intl.NumberFormat>();

/**
 * Formats an amount. Intl.NumberFormat construction is comparatively expensive
 * and this runs for every line in every cart render, so instances are cached.
 */
export function formatMoney(amount: number, currency = 'INR'): string {
  let formatter = currencyFormatters.get(currency);

  if (!formatter) {
    formatter = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    currencyFormatters.set(currency, formatter);
  }

  return formatter.format(amount);
}

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return timeFormatter.format(new Date(iso));
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return dateTimeFormatter.format(new Date(iso));
}

/**
 * "just now" / "4 min ago" / "2 days ago".
 *
 * Uses Intl.RelativeTimeFormat rather than a date library — it is built in, so
 * this costs nothing in bundle size.
 */
const relativeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

const RELATIVE_UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 31_536_000_000],
  ['month', 2_592_000_000],
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
];

export function formatRelative(iso: string | null | undefined): string {
  if (!iso) return '—';

  const elapsed = Date.now() - new Date(iso).getTime();

  if (Math.abs(elapsed) < 45_000) return 'just now';

  for (const [unit, ms] of RELATIVE_UNITS) {
    if (Math.abs(elapsed) >= ms) {
      return relativeFormatter.format(-Math.round(elapsed / ms), unit);
    }
  }

  return 'just now';
}

/** "12 min" / "1 hr 5 min" — for prep and countdown displays. */
export function formatDuration(seconds: number): string {
  if (seconds <= 0) return 'any moment';

  // Under a minute, count in seconds. Rounding to minutes first would show a
  // 30-second countdown as "1 min", which then sits at "1 min" and appears stuck.
  if (seconds < 60) return `${Math.round(seconds)} sec`;

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours} hr ${remainder} min` : `${hours} hr`;
}

/** Seconds until an ISO timestamp, clamped at zero. */
export function secondsUntil(iso: string | null | undefined): number {
  if (!iso) return 0;
  return Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 1000));
}

/** "AL" from "Ada Lovelace" — avatar fallback. */
export function initials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
