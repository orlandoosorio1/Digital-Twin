/**
 * Date rules from the data dictionary. Dates are calendar days in America/New_York,
 * so they are handled as plain YYYY-MM-DD strings and as UTC midnights for arithmetic,
 * never as local times that could shift across a time zone.
 */

/** A period includes its start date and excludes its end date; a blank end has no scheduled end. */
export function coversDate(start: string, end: string | null, date: string): boolean {
  return start <= date && (end === null || end > date);
}

const DAY_MS = 86_400_000;

function toUtc(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) throw new Error(`Invalid date "${date}".`);
  return Date.UTC(year, month - 1, day);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

export function addDays(date: string, days: number): string {
  return new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** The last day of a period whose end date is excluded. */
export function lastDay(end: string): string {
  return addDays(end, -1);
}

/** Whole years and months from one date to another, e.g. "4 years 2 months". */
export function duration(from: string, to: string): string {
  const [fy, fm, fd] = from.split("-").map(Number) as [number, number, number];
  const [ty, tm, td] = to.split("-").map(Number) as [number, number, number];
  let months = (ty - fy) * 12 + (tm - fm) - (td < fd ? 1 : 0);
  if (months < 0) months = 0;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  if (rest > 0 || years === 0) parts.push(`${rest} ${rest === 1 ? "month" : "months"}`);
  return parts.join(" ");
}

const dateFormat = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
const longDateFormat = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", timeZone: "UTC" });

/** "Dec 31, 2026" */
export function formatDate(date: string | null): string {
  return date === null ? "—" : dateFormat.format(toUtc(date));
}

/** "December 31, 2026" */
export function formatLongDate(date: string): string {
  return longDateFormat.format(toUtc(date));
}

/** "December 2026" */
export function formatMonth(date: string): string {
  return monthFormat.format(toUtc(date));
}
