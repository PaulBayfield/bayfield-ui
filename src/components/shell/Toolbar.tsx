// The top bar, the same in every app: [sidebar toggle when the sidebar is hidden] · title ·
// [spinner] · spacer · the app's actions · account menu · side panel toggle.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { refreshLive, useFetching } from "../../lib/hooks.ts";
import { useUiSettings } from "../../lib/settings.tsx";
import { Dropdown as Floating } from "../pickers.tsx";
import { PanelLeft, PanelRight, RefreshCw } from "../icons.tsx";
import { useShell } from "./context.ts";

export function Toolbar({ title, loading, actions, panel = true, panelBadge }: { title: ReactNode; loading?: boolean; actions?: ReactNode; panel?: boolean; panelBadge?: ReactNode }) {
  const { t } = useUiSettings();
  const { sidebarVisible, toggleSidebar, panelVisible, togglePanel } = useShell();
  return (
    <header className="toolbar">
      {!sidebarVisible && (
        <button className="icon-button" title={`${t("toggleSidebar")} (Ctrl+B)`} aria-label={t("toggleSidebar")} onClick={toggleSidebar}>
          <PanelLeft />
        </button>
      )}
      <h1 className="toolbar-title">{title}</h1>
      {loading && <span className="spinner" aria-label={t("loading")} />}
      <div className="toolbar-spacer" />
      {actions}
      {/* The profile last, right before the side panel toggle (as in every bayfield.dev app). */}
      <AccountMenu />
      {panel && (
        <button
          className={`icon-button panel-toggle${panelVisible ? " active" : ""}`}
          title={`${t("togglePanel")} (.)`}
          aria-label={t("togglePanel")}
          aria-pressed={panelVisible}
          onClick={togglePanel}
        >
          <PanelRight />
          {panelBadge && !panelVisible && <span className="panel-toggle-count">{panelBadge}</span>}
        </button>
      )}
    </header>
  );
}

export function AccountMenu() {
  const { t } = useUiSettings();
  const { user, openSettings, signOut } = useShell();
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  return (
    <div className="menu-anchor">
      <button ref={anchor} className="avatar" title={user.email ?? user.id} aria-haspopup="menu" onClick={() => setOpen(!open)}>
        {(user.name.trim()[0] ?? "?").toUpperCase()}
      </button>
      {open && (
        <Floating anchor={anchor} onClose={() => setOpen(false)} className="menu-floating">
          <div className="menu" role="menu">
            <div className="menu-label">{user.email ?? user.id}</div>
            <button
              onClick={() => {
                setOpen(false);
                openSettings();
              }}
            >
              <span>{t("settings")}</span>
              <span className="keys">
                <kbd>Ctrl</kbd> <kbd>,</kbd>
              </span>
            </button>
            <button onClick={signOut}>{t("signOut")}</button>
          </div>
        </Floating>
      )}
    </div>
  );
}

/** Refetches the live data (useApi(path, true)) now; spins while anything loads (a turn at least, when
 *  clicked). For the toolbar's actions; pair it with an R shortcut calling refreshLive(). */
export function RefreshButton() {
  const { t, f } = useUiSettings();
  const fetching = useFetching();
  const [clicked, setClicked] = useState(false);
  const [updated, setUpdated] = useState(() => new Date());
  useEffect(() => {
    if (!fetching) setUpdated(new Date());
  }, [fetching]);
  useEffect(() => {
    if (!clicked) return;
    const timer = window.setTimeout(() => setClicked(false), 700);
    return () => window.clearTimeout(timer);
  }, [clicked]);
  const busy = fetching || clicked;
  return (
    <button
      className={`icon-button refresh-button${busy ? " busy" : ""}`}
      title={`${t("refresh")} (R) · ${t("updatedAt", { time: f.time(updated) })}`}
      aria-label={t("refresh")}
      aria-busy={busy}
      onClick={() => {
        setClicked(true);
        refreshLive();
      }}
    >
      <RefreshCw size={16} />
    </button>
  );
}
