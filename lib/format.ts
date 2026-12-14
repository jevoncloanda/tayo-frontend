// TAYO operates on Indonesian local time (WIB / Asia/Jakarta), so timestamps
// render in a fixed zone rather than the visitor's browser zone.
const LOCALE = "en-GB";
const IDR_LOCALE = "id-ID";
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
  hour12: false,
  timeZone: TIME_ZONE,
});

const currency = new Intl.NumberFormat(IDR_LOCALE, {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** "Mon, 20 Jul · 15:00 WIB" */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return `${dayAndMonth.format(date)} · ${timeOnly.format(date)} WIB`;
}

/** "20 Jul 2026" */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return dateOnly.format(date);
}

/** "Mon, 20 Jul" */
export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return dayAndMonth.format(date);
}

/** "15:00" */
export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return timeOnly.format(date);
}

/** "15:00 WIB" */
export function formatTimeWIB(iso: string): string {
  const t = formatTime(iso);
  return t === "—" ? t : `${t} WIB`;
}

/** "Rp 150.000" */
export function formatPrice(amount: number | string): string {
  const value = typeof amount === "number" ? amount : Number(amount);
  return Number.isFinite(value) ? currency.format(value).replace(/\s/g, " ") : "—";
}

/** Whole-hour-and-minute gap between two timestamps, e.g. "4h 30m". */
export function formatDuration(startIso: string, endIso: string): string {
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  const minutes = Math.round(ms / 60000);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/** Short scannable booking reference derived deterministically from booking UUID. */
export function formatBookingCode(id: string): string {
  const clean = id.replace(/-/g, "").slice(0, 8).toUpperCase();
  return `TYO-${clean}`;
}

const KNOWN_CITY_CODES: Record<string, string> = {
  jakarta: "JKT",
  bandung: "BDG",
  surabaya: "SBY",
  yogyakarta: "YOG",
  jogja: "YOG",
  semarang: "SMG",
  solo: "SOC",
  surakarta: "SOC",
  malang: "MLG",
  cirebon: "CBN",
  bekasi: "BKS",
  bogor: "BGR",
  depok: "DPK",
  tangerang: "TNG",
  serang: "SRG",
  purwokerto: "PWT",
  tasikmalaya: "TSM",
  garut: "GRT",
  sukabumi: "SKB",
  pekalongan: "PKL",
  tegal: "TGL",
  magelang: "MGL",
  madiun: "MDN",
  kediri: "KDR",
  jember: "JBR",
  banyuwangi: "BWX",
  denpasar: "DPS",
  bali: "DPS",
  palembang: "PLM",
  lampung: "LPG",
  medan: "MDN",
};

/** Derives a crisp 3-letter transit station code from city or terminal name. */
export function deriveStationCode(name?: string | null, city?: string | null): string {
  const cityKey = (city ?? "").trim().toLowerCase();
  for (const [k, code] of Object.entries(KNOWN_CITY_CODES)) {
    if (cityKey.includes(k)) return code;
  }
  const nameKey = (name ?? "").trim().toLowerCase();
  for (const [k, code] of Object.entries(KNOWN_CITY_CODES)) {
    if (nameKey.includes(k)) return code;
  }
  const source = (city || name || "TRM")
    .replace(/^(terminal|stasiun|pool|agen|halte)\s+/i, "")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase();
  return (source.slice(0, 3) || "TRM").padEnd(3, "X");
}

export interface QuickDateItem {
  iso: string;
  weekday: string;
  day: string;
  month: string;
  isToday: boolean;
}

/** Generates the next `count` calendar days in Asia/Jakarta time for the quick date strip. */
export function getQuickDates(count = 7): QuickDateItem[] {
  const now = new Date();
  // Format today's YYYY-MM-DD in Asia/Jakarta so date strip matches backend departure_time::date.
  const partsFmt = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TIME_ZONE,
  });
  const wdFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: TIME_ZONE });
  const monFmt = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: TIME_ZONE });

  const items: QuickDateItem[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getTime() + i * 86_400_000);
    const iso = partsFmt.format(d); // YYYY-MM-DD
    const day = iso.slice(8, 10);
    items.push({
      iso,
      weekday: i === 0 ? "Today" : wdFmt.format(d),
      day,
      month: monFmt.format(d),
      isToday: i === 0,
    });
  }
  return items;
}
