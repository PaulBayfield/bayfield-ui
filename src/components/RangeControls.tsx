// The toolbar's range controls, on pages that show a date range: the range menu (presets and a
// month grid), Today, and ‹ › to the previous and next period. The range lives in the query string
// (lib/range.ts); useRangeShortcuts adds the matching keys (T, J/K, W M Y A, 7 3 1).

import { useRef, useState } from "react";
import { today } from "../lib/dates.ts";
import { RANGES, rangeDays, rangeLabel, rangeParams, shiftRange, type Query, type RangeUser } from "../lib/range.ts";
import { useUiSettings } from "../lib/settings.tsx";
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "./icons.tsx";
import { MonthGrid } from "./MonthGrid.tsx";
import { Dropdown as Floating } from "./pickers.tsx";
import type { AppShortcut } from "./shell/shortcuts.tsx";

export interface RangeControlsProps {
  query: Query;
  /** Sets query values; undefined removes one. */
  setQuery: (patch: Record<string, string | undefined>) => void;
  user: RangeUser;
  /** The range shown when the query names none (default last_30_days). */
  defaultRange?: string;
}

const named = (id: string) => ({ range: id, from: undefined, to: undefined });

export function RangeControls(props: RangeControlsProps) {
  const { t } = useUiSettings();
  const { query, setQuery, user, defaultRange } = props;
  const prev = shiftRange(query, user, -1, defaultRange);
  const next = shiftRange(query, user, 1, defaultRange);
  return (
    <>
      <RangeMenu {...props} />
      <button className="text-button range-today" title={`${t("today")} (T)`} onClick={() => setQuery(named("today"))}>
        {t("today")}
      </button>
      <div className="button-group">
        <button className="icon-button" aria-label={t("previous")} title={`${t("previous")} (K)`} disabled={!prev} onClick={() => prev && setQuery({ range: undefined, ...prev })}>
          <ChevronLeft />
        </button>
        <button className="icon-button" aria-label={t("next")} title={`${t("next")} (J)`} disabled={!next} onClick={() => next && setQuery({ range: undefined, ...next })}>
          <ChevronRight />
        </button>
      </div>
    </>
  );
}

function RangeMenu({ query, setQuery, user, defaultRange }: RangeControlsProps) {
  const { t, f } = useUiSettings();
  const current = rangeParams(query, defaultRange);
  const [open, setOpen] = useState<"menu" | "custom" | null>(null);
  const anchor = useRef<HTMLButtonElement>(null);
  const days = rangeDays(query, user, defaultRange);

  return (
    <div className="menu-anchor range-menu">
      <button ref={anchor} className={`text-button${open ? " active" : ""}`} onClick={() => setOpen(open ? null : "menu")} aria-haspopup="menu">
        {rangeLabel(query, t, f.locale, defaultRange)} <ChevronDown size={14} />
      </button>
      {open === "menu" && (
        <Floating anchor={anchor} onClose={() => setOpen(null)} className="menu-floating">
          <div className="menu" role="menu">
            {RANGES.map((r) => (
              <button
                key={r.id}
                role="menuitemradio"
                aria-checked={current.range === r.id}
                className={current.range === r.id ? "active" : ""}
                onClick={() => {
                  setQuery(named(r.id));
                  setOpen(null);
                }}
              >
                <span>{t(r.label)}</span>
                {current.range === r.id ? <Check size={14} /> : r.key ? <kbd>{r.key}</kbd> : null}
              </button>
            ))}
            <div className="menu-separator" />
            <button className={current.from ? "active" : ""} onClick={() => setOpen("custom")}>
              <span>{t("customRange")}</span>
              {current.from && <Check size={14} />}
            </button>
          </div>
        </Floating>
      )}
      {open === "custom" && (
        <Floating anchor={anchor} onClose={() => setOpen(null)} className="picker-month">
          <div className="picker-hint">{t("pickRange")}</div>
          <MonthGrid
            range={days.from ? { from: days.from, to: days.to } : null}
            max={today(user.timezone)}
            timezone={user.timezone}
            weekStart={user.weekStart}
            onPickRange={(r) => {
              setQuery({ range: undefined, from: r.from, to: r.to });
              setOpen(null);
            }}
          />
        </Floating>
      )}
    </div>
  );
}

const RANGE_KEYS: Record<string, string> = { w: "week", m: "month", y: "year", a: "all_time", "7": "last_7_days", "3": "last_30_days", "1": "last_12_months" };

/** The range keys, for the shell's shortcuts; `enabled` on the pages that show a range. */
export function useRangeShortcuts({ query, setQuery, user, defaultRange }: RangeControlsProps, enabled: boolean): AppShortcut[] {
  const { t } = useUiSettings();
  const shift = (dir: 1 | -1) => {
    const next = shiftRange(query, user, dir, defaultRange);
    if (next) setQuery({ range: undefined, ...next });
  };
  return [
    { keys: ["T"], label: t("scToday"), key: "t", run: () => setQuery(named("today")), enabled },
    { keys: ["J", "K"], label: t("scNav"), key: ["j", "n", "arrowright", "k", "p", "arrowleft"], run: (k) => shift(k === "j" || k === "n" || k === "arrowright" ? 1 : -1), enabled },
    { keys: ["W", "M", "Y", "A"], label: t("scRanges"), key: ["w", "m", "y", "a"], run: (k) => setQuery(named(RANGE_KEYS[k])), enabled },
    { keys: ["7", "3", "1"], label: t("scLastDays"), key: ["7", "3", "1"], run: (k) => setQuery(named(RANGE_KEYS[k])), enabled },
  ];
}
