// Days as "YYYY-MM-DD" strings: the user's local days, as the servers report them. They are
// counted in UTC so no browser time zone shifts a day.

export const addDays = (day: string, n: number): string => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** The first day of the month `n` months away. */
export const addMonths = (day: string, n: number): string => {
  const d = new Date(`${day.slice(0, 7)}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
};

export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
export const dayOfMonth = (day: string) => Number(day.slice(8, 10));
export const startOfMonth = (day: string) => `${day.slice(0, 7)}-01`;
/** `weekStart`: 0 for Sunday, 1 for Monday. */
export const startOfWeek = (day: string, weekStart: number) => addDays(day, -((weekday(day) - weekStart + 7) % 7));
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400_000);

/** Today in the user's time zone (not the browser's). */
export function today(tz: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/** The UTC instant at which a local day starts in a time zone. */
export function zonedMidnight(day: string, tz: string): Date {
  const guess = Date.parse(`${day}T00:00:00Z`);
  const offset = (t: number) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
        .formatToParts(new Date(t))
        .map((x) => [x.type, x.value]),
    );
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - t;
  };
  let t = guess - offset(guess);
  t = guess - offset(t);
  return new Date(t);
}

/** Formats for days ("YYYY-MM-DD"), read at noon UTC so no zone shifts the day. */
export function dayFormats(locale: string) {
  const asDate = (day: string) => new Date(`${day}T12:00:00Z`);
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" });
  const short = fmt({ day: "numeric", month: "short" });
  const medium = fmt({ day: "numeric", month: "short", year: "numeric" });
  const monthYear = fmt({ month: "long", year: "numeric" });
  const weekdayShort = fmt({ weekday: "short" });
  return {
    /** "3 Mar". */
    shortDate: (day: string) => short.format(asDate(day)),
    /** "3 Mar 2026". */
    mediumDate: (day: string) => medium.format(asDate(day)),
    /** "March 2026". */
    monthYearLong: (day: string) => monthYear.format(asDate(day)),
    /** Two letters for month grids ("lu", "Mo"). */
    weekdayMini: (day: string) => weekdayShort.format(asDate(day)).replace(".", "").slice(0, 2),
  };
}
