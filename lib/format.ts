// TAYO operates on Indonesian local time, so timestamps are rendered in a fixed
// zone rather than the visitor's — a passenger abroad must still read the
// departure time printed on their ticket.
const LOCALE = "id-ID";
const TIME_ZONE = "Asia/Jakarta";

const dayAndMonth = new Intl.DateTimeFormat(LOCALE, {
  weekday: "short",
  day: "2-digit",
  month: "short",
  timeZone: TIME_ZONE,
});

const dateOnly = new Intl.DateTimeFormat(LOCALE, {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const timeOnly = new Intl.DateTimeFormat(LOCALE, {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

const currency = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** "Sen, 20 Jul · 15.00" */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return `${dayAndMonth.format(date)} · ${timeOnly.format(date)}`;
}

/** "20 Jul 2026" */
export function formatDate(iso: string): string {
  return dateOnly.format(new Date(iso));
}

/** "15.00" */
export function formatTime(iso: string): string {
  return timeOnly.format(new Date(iso));
}

/** "Rp 150.000" */
export function formatPrice(amount: number | string): string {
  const value = typeof amount === "number" ? amount : Number(amount);
  return Number.isFinite(value) ? currency.format(value).replace(/\s/g, " ") : "—";
}

/** Whole-hour-and-minute gap between two timestamps, e.g. "4j 30m". */
export function formatDuration(startIso: string, endIso: string): string {
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  const minutes = Math.round(ms / 60000);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}j` : `${hours}j ${rest}m`;
}
