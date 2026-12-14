// A month of days to pick a day or a range from (the range menu's custom range).

import { useEffect, useState } from "react";
import { addDays, addMonths, dayFormats, startOfWeek, today as todayIn } from "../lib/dates.ts";
import { useUiSettings } from "../lib/settings.tsx";
import { ChevronLeft, ChevronRight } from "./icons.tsx";

export interface DayRange {
  from: string;
  /** Included. */
  to: string;
}

export interface MonthGridProps {
  /** The highlighted range (or single day). */
  range: DayRange | null;
  /** Range mode: the first click picks the start, the second the end. */
  onPickRange?: (r: DayRange) => void;
  onPickDay?: (day: string) => void;
  /** Days after this can't be picked. */
  max?: string;
  /** The user's time zone (for today) and first day of the week (0 Sunday, 1 Monday). */
  timezone: string;
  weekStart: number;
}

export function MonthGrid({ range, onPickRange, onPickDay, max, timezone, weekStart }: MonthGridProps) {
  const { f } = useUiSettings();
  const days = dayFormats(f.locale);
  const today = todayIn(timezone);
  const [month, setMonth] = useState(() => (range?.to ?? today).slice(0, 7) + "-01");
  // Follow the range when it changes elsewhere (‹ ›, the range menu).
  useEffect(() => {
    if (range) setMonth(range.to.slice(0, 7) + "-01");
  }, [range?.to]); // eslint-disable-line react-hooks/exhaustive-deps

  const [start, setStart] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const gridStart = startOfWeek(month, weekStart);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));

  // While picking a range, preview it from the first click to the hovered day.
  const end = hover ?? start;
  const shown: DayRange | null = start && end ? (start < end ? { from: start, to: end } : { from: end, to: start }) : range;
  const inRange = (d: string) => !!shown && d >= shown.from && d <= shown.to;

  const pick = (d: string) => {
    if (onPickDay) return onPickDay(d);
    if (!onPickRange) return;
    if (!start) {
      setStart(d);
      return;
    }
    const [a, b] = start <= d ? [start, d] : [d, start];
    setStart(null);
    onPickRange({ from: a, to: b });
  };

  return (
    <div className="mini-month" onPointerLeave={() => setHover(null)}>
      <div className="mini-month-head">
        <span className="mini-month-title">{days.monthYearLong(month)}</span>
        <button type="button" className="icon-button small" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}>
          <ChevronLeft />
        </button>
        <button type="button" className="icon-button small" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}>
          <ChevronRight />
        </button>
      </div>
      <div className="mini-month-row">
        {cells.slice(0, 7).map((d) => (
          <span key={d} className="mini-weekday">
            {days.weekdayMini(d)}
          </span>
        ))}
      </div>
      {Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7)).map((week) => (
        <div key={week[0]} className="mini-month-row">
          {week.map((d, i) => {
            const on = inRange(d);
            const future = !!max && d > max;
            const classes = [
              "mini-day",
              d.slice(0, 7) !== month.slice(0, 7) && "outside",
              future && "future",
              on && "in-range",
              on && (i === 0 || !inRange(week[i - 1])) && "range-start",
              on && (i === 6 || !inRange(week[i + 1])) && "range-end",
              d === today && "today",
              d === start && "selected",
            ];
            return (
              <button
                type="button"
                key={d}
                className={classes.filter(Boolean).join(" ")}
                disabled={future}
                onPointerEnter={() => setHover(d)}
                onClick={() => pick(d)}
              >
                <span>{Number(d.slice(8))}</span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
