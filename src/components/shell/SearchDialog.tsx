// Ctrl+K / "/": the command palette. The app gives its results for a query; the settings pages are
// added once something is typed. Arrow keys to move, Enter to open, Esc to close.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useUiSettings } from "../../lib/settings.tsx";
import { Gear, Search } from "../icons.tsx";

export interface SearchResult {
  key: string;
  /** The section it's listed under (translated); results of a section come together. */
  section: string;
  title: string;
  /** Shown on the right (a date, a count). */
  extra?: string;
  icon?: ReactNode;
  run: () => void;
}

/** Accents and case ignored. */
export const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * The app's results. `query`: normalized (accents and case dropped, trimmed); `keep(text)`: whether a
 * text matches it (always, while nothing is typed); `raw`: what was typed, as typed (a pasted link…).
 */
export type SearchSource = (query: string, keep: (text: string) => boolean, raw: string) => SearchResult[];

/** Results fetched from the server (addresses…), asked for once typing pauses; listed after the app's. */
export type SearchLookup = (raw: string, signal: AbortSignal) => Promise<SearchResult[]>;

export function SearchDialog({
  source,
  lookup,
  placeholder,
  settingsPages,
  openSettings,
  onClose,
}: {
  source: SearchSource;
  lookup?: SearchLookup;
  placeholder?: string;
  settingsPages: { id: string; label: string }[];
  openSettings: (page: string) => void;
  onClose: () => void;
}) {
  const { t } = useUiSettings();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const q = normalize(query.trim());
  const [found, setFound] = useState<SearchResult[]>([]);

  useEffect(() => {
    if (!lookup) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      lookup(query, ctrl.signal).then(
        (r) => !ctrl.signal.aborted && setFound(r),
        () => !ctrl.signal.aborted && setFound([]),
      );
    }, 300);
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
  }, [query, lookup]);

  const results = useMemo(() => {
    const keep = (text: string) => !q || normalize(text).includes(q);
    const close = (r: SearchResult): SearchResult => ({
      ...r,
      run: () => {
        onClose();
        r.run();
      },
    });
    const out = [...source(q, keep, query), ...found].map(close);
    if (q) {
      for (const s of settingsPages.filter((s) => keep(s.label))) {
        out.push(close({ key: `settings:${s.id}`, section: t("settings"), title: s.label, icon: <Gear size={16} />, run: () => openSettings(s.id) }));
      }
    }
    return out;
  }, [q, query, source, found, settingsPages, openSettings, onClose, t]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(".search-result.active")?.scrollIntoView({ block: "nearest" });
  }, [active]);

  let lastSection: string | null = null;
  return (
    <div className="dialog-backdrop search-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="search-dialog" role="dialog" aria-label={t("search")}>
        <div className="search-input-row">
          <Search size={18} />
          <input
            autoFocus
            value={query}
            placeholder={placeholder ?? t("searchPlaceholder")}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") setActive((i) => Math.min(results.length - 1, i + 1));
              else if (e.key === "ArrowUp") setActive((i) => Math.max(0, i - 1));
              else if (e.key === "Enter" && results[active]) results[active].run();
              else return;
              e.preventDefault();
              e.stopPropagation();
            }}
          />
        </div>
        <div className="search-results" ref={listRef}>
          {results.length === 0 && <p className="search-empty">{t("noResults")}</p>}
          {results.map((r, i) => {
            const header = r.section !== lastSection ? <div className="search-section">{r.section}</div> : null;
            lastSection = r.section;
            return (
              <div key={r.key}>
                {header}
                <button className={`search-result${i === active ? " active" : ""}`} onMouseEnter={() => setActive(i)} onClick={r.run}>
                  <span className="search-result-icon">{r.icon}</span>
                  <span className="search-result-text">
                    <span className="search-result-title">{r.title}</span>
                  </span>
                  {r.extra && <span className="search-result-when">{r.extra}</span>}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
