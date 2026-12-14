// The date range a page shows, kept in the query string: a named range (?range=last_7_days) or
// explicit days (?from=…&to=…, `to` included). Each app picks its default range.

import { addDays, addMonths, dayFormats, daysBetween, startOfMonth, startOfWeek, today } from "./dates.ts";
import type { Translate } from "./i18n.ts";
import type { UiStringKey } from "./strings.ts";

export const RANGES: { id: string; label: UiStringKey; key?: string }[] = [
  { id: "today", label: "today", key: "T" },
  { id: "yesterday", label: "yesterday" },
  { id: "week", label: "thisWeek", key: "W" },
  { id: "last_week", label: "lastWeek" },
  { id: "last_7_days", label: "last7", key: "7" },
  { id: "last_30_days", label: "last30", key: "3" },
  { id: "month", label: "thisMonth", key: "M" },
  { id: "last_month", label: "lastMonth" },
  { id: "year", label: "thisYear", key: "Y" },
  { id: "last_12_months", label: "last12Months", key: "1" },
  { id: "all_time", label: "allTime", key: "A" },
];

/** The user's calendar: their time zone, and the first day of their week (0 Sunday, 1 Monday). */
export interface RangeUser {
  timezone: string;
  weekStart: number;
}

export interface RangeQuery {
  range?: string;
  from?: string;
  to?: string;
}

export type Query = Record<string, string>;

const isDay = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** The API query for the current range: either a named range or explicit days (to inclusive). */
export function rangeParams(q: Query, defaultRange = "last_30_days"): RangeQuery {
  if (isDay(q.from) && isDay(q.to)) return { from: q.from, to: q.to };
  return { range: RANGES.some((r) => r.id === q.range) ? q.range : defaultRange };
}

/** The current range as days, `to` inclusive. All time has no fixed start: it's reported as null. */
export function rangeDays(q: Query, user: RangeUser, defaultRange?: string): { from: string | null; to: string } {
  const p = rangeParams(q, defaultRange);
  if (p.from && p.to) return { from: p.from, to: p.to };
  const t = today(user.timezone);
  switch (p.range) {
    case "today":
      return { from: t, to: t };
    case "yesterday":
      return { from: addDays(t, -1), to: addDays(t, -1) };
    case "week":
      return { from: startOfWeek(t, user.weekStart), to: t };
    case "last_week": {
      const s = startOfWeek(t, user.weekStart);
      return { from: addDays(s, -7), to: addDays(s, -1) };
    }
    case "last_7_days":
      return { from: addDays(t, -6), to: t };
    case "month":
      return { from: startOfMonth(t), to: t };
    case "last_month":
      return { from: addMonths(t, -1), to: addDays(startOfMonth(t), -1) };
    case "year":
      return { from: `${t.slice(0, 4)}-01-01`, to: t };
    case "last_12_months":
      return { from: addDays(t, -364), to: t };
    case "all_time":
      return { from: null, to: t };
    default:
      return { from: addDays(t, -29), to: t };
  }
}

/**
 * The period before or after the current one, as explicit days. Whole months and years move by
 * month or year; anything else by its length in days. Null when it would only reach the future.
 */
export function shiftRange(q: Query, user: RangeUser, dir: 1 | -1, defaultRange?: string): { from: string; to: string } | null {
  const { from, to } = rangeDays(q, user, defaultRange);
  if (!from) return null;
  const t = today(user.timezone);
  let next: { from: string; to: string };
  const wholeMonth = from === startOfMonth(from) && (addDays(to, 1) === startOfMonth(addDays(to, 1)) || (to === t && from === startOfMonth(t)));
  const wholeYear = from.slice(5) === "01-01" && (to.slice(5) === "12-31" || (to === t && from.slice(0, 4) === t.slice(0, 4)));
  if (wholeYear) {
    const y = Number(from.slice(0, 4)) + dir;
    next = { from: `${y}-01-01`, to: `${y}-12-31` };
  } else if (wholeMonth && from.slice(0, 7) === to.slice(0, 7)) {
    const start = addMonths(from, dir);
    next = { from: start, to: addDays(addMonths(start, 1), -1) };
  } else {
    const n = daysBetween(from, to) + 1;
    next = { from: addDays(from, n * dir), to: addDays(to, n * dir) };
  }
  if (next.from > t) return null;
  if (next.to > t) next.to = t;
  return next;
}

/** "Last 7 days", or "3 Mar – 9 Mar 2026" for explicit days. */
export function rangeLabel(q: Query, t: Translate<UiStringKey>, locale: string, defaultRange?: string): string {
  const p = rangeParams(q, defaultRange);
  const f = dayFormats(locale);
  if (p.from && p.to) return p.from === p.to ? f.mediumDate(p.from) : `${f.shortDate(p.from)} – ${f.mediumDate(p.to)}`;
  return t(RANGES.find((r) => r.id === p.range)!.label);
}

/** The range that comes right before `from`–`to` (`to` excluded), as days, to compare against. */
export function previousRange(from: string, to: string): { from: string; to: string } {
  const days = daysBetween(from, to);
  return { from: addDays(from, -days), to: addDays(from, -1) };
}
