/* All times are shown in campus time (IST), formatted on the server so client and server agree. */

const TZ = "Asia/Kolkata";
const IST_OFFSET = 5.5 * 60 * 60 * 1000;
export const DAY = 24 * 60 * 60 * 1000;

const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: TZ, ...opts });

const dayMonthFmt = fmt({ day: "numeric", month: "short" });
const clockFmt = fmt({ hour: "numeric", minute: "2-digit", hour12: true });
const partsFmt = fmt({ day: "2-digit", month: "short", weekday: "short" });

/** "14 Nov" */
export const dayMonth = (ms: number) => dayMonthFmt.format(ms);

/** "4:12 pm" */
export const clock = (ms: number) => clockFmt.format(ms).toLowerCase();

/** Start of the IST day containing `ms`, as epoch ms. */
export const istMidnight = (ms: number) => Math.floor((ms + IST_OFFSET) / DAY) * DAY - IST_OFFSET;

/** Whole IST days from now until `ms` (0 = today, negative = past). */
export const daysAway = (ms: number, now = Date.now()) =>
  Math.round((istMidnight(ms) - istMidnight(now)) / DAY);

/** { month: "Nov", day: "21", weekday: "Sat" } for the ticket stub */
export function eventParts(ms: number) {
  const parts = Object.fromEntries(partsFmt.formatToParts(ms).map((p) => [p.type, p.value]));
  return { month: parts.month, day: parts.day, weekday: parts.weekday };
}

/** "Mon 16 Nov" */
export function todayLabel(now = Date.now()) {
  const p = eventParts(now);
  return `${p.weekday} ${Number(p.day)} ${p.month}`;
}

/** "Just now", "38m ago", "2h ago", "Yesterday", "3d ago", then a date. */
export function ago(ms: number, now = Date.now()) {
  const s = Math.max(0, now - ms) / 1000;
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 172800) return "Yesterday";
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return dayMonth(ms);
}

/** Chat timestamps: a clock time today, "Yesterday", otherwise a date. */
export function chatTime(ms: number, now = Date.now()) {
  const d = daysAway(ms, now);
  if (d === 0) return clock(ms);
  if (d === -1) return "Yesterday";
  return dayMonth(ms);
}

const isoDateFmt = fmt({ year: "numeric", month: "2-digit", day: "2-digit" });

/** "2026-11-17", the IST calendar date containing `ms`. */
export function istDate(ms: number) {
  const p = Object.fromEntries(isoDateFmt.formatToParts(ms).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** Noon IST on an ISO date, as epoch ms. Noon keeps arithmetic clear of midnight edges. */
export const istNoon = (iso: string) => Date.parse(`${iso}T12:00:00+05:30`);

/** 0 = Sunday … 6 = Saturday, for an ISO date in IST. */
export const istWeekday = (iso: string) => new Date(istNoon(iso)).getUTCDay();

/** "Mon 16 Nov" for an ISO date. */
export const isoLabel = (iso: string) => todayLabel(istNoon(iso));

/** "₹62,500" */
export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
