// The settings modal, the same in every app: pages on the left (grouped), the page on the right,
// the version at the bottom of the list (with a badge when an update is out: it opens About).

import { useEffect, useState, type ReactNode } from "react";
import { useUiSettings } from "../../lib/settings.tsx";
import { X } from "../icons.tsx";
import { useShell } from "../shell/context.ts";

export interface SettingsPageDef {
  id: string;
  /** Translated. */
  label: string;
  icon: ReactNode;
  render: () => ReactNode;
}

export interface SettingsGroup {
  /** Translated. */
  label: string;
  items: SettingsPageDef[];
}

export function SettingsDialog({ groups, page: initialPage, onClose }: { groups: SettingsGroup[]; page?: string; onClose: () => void }) {
  const { t } = useUiSettings();
  const { updates, version } = useShell();
  const all = groups.flatMap((g) => g.items);
  const [page, setPage] = useState(initialPage ?? all[0]?.id);
  const current = all.find((i) => i.id === page) ?? all[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector(".dialog") && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="settings-modal" role="dialog" aria-label={t("settings")}>
        <nav className="settings-nav">
          {groups.map((g, i) => (
            <div key={g.label} style={{ display: "contents" }}>
              <div className={`settings-nav-label${i > 0 ? " spaced" : ""}`}>{g.label}</div>
              {g.items.map((item) => (
                <button key={item.id} className={`settings-nav-item${current?.id === item.id ? " active" : ""}`} onClick={() => setPage(item.id)}>
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
          {all.some((i) => i.id === "about") && (
            <button className="settings-version" onClick={() => setPage("about")}>
              {t("version", { version })}
              {updates.status?.available && <span className="settings-version-update">{t("updateShort")}</span>}
            </button>
          )}
        </nav>
        <div className="settings-content">
          <button className="icon-button small settings-close" aria-label={t("close")} onClick={onClose}>
            <X />
          </button>
          {current && (
            <div className="settings-page" key={current.id}>
              {current.render()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
