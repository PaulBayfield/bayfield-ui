// The top bar, the same in every app: [sidebar toggle when the sidebar is hidden] · title ·
// [spinner] · spacer · the app's actions · account menu · side panel toggle.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { refreshLive, useFetching } from "../../lib/hooks.ts";
import { useUiSettings } from "../../lib/settings.tsx";
import { Dropdown as Floating } from "../pickers.tsx";
import { Avatar } from "../common.tsx";
import { PanelLeft, PanelRight, RefreshCw } from "../icons.tsx";
import { useShell } from "./context.ts";

export function Toolbar({
  title,
  lead,
  loading,
  actions,
  panel = true,
  panelBadge,
  windowControls,
  focusBar,
}: {
  title: ReactNode;
  lead?: ReactNode;
  loading?: boolean;
  actions?: ReactNode;
  panel?: boolean;
  panelBadge?: ReactNode;
  windowControls?: ReactNode;
  /** Focus mode: the toolbar holds only this (the way out), and the window buttons. */
  focusBar?: ReactNode;
}) {
  const { t } = useUiSettings();
  const { sidebarVisible, toggleSidebar, panelVisible, togglePanel, setToolbarSlot, setToolbarWidth } = useShell();
  // Its own width, not the window's: the sidebar and a docked panel take their share.
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setToolbarWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [setToolbarWidth, focusBar === undefined]);
  // Stable, so React doesn't detach and attach them at every render.
  const statusRef = useCallback((el: HTMLElement | null) => setToolbarSlot("status", el), [setToolbarSlot]);
  const actionsRef = useCallback((el: HTMLElement | null) => setToolbarSlot("actions", el), [setToolbarSlot]);
  const titleRef = useCallback((el: HTMLElement | null) => setToolbarSlot("title", el), [setToolbarSlot]);
  if (focusBar !== undefined)
    return (
      <header ref={header} className="toolbar focus" data-tauri-drag-region>
        <div className="toolbar-spacer" data-tauri-drag-region />
        {focusBar}
        {windowControls && !(panel && panelVisible) && windowControls}
      </header>
    );
  // A title that isn't text (breadcrumbs with links) isn't a heading.
  const Title = title !== null && typeof title === "object" ? "div" : "h1";
  return (
    <header ref={header} className="toolbar" data-tauri-drag-region>
      {!sidebarVisible && (
        <button className="icon-button" title={`${t("toggleSidebar")} (Ctrl+B)`} aria-label={t("toggleSidebar")} onClick={toggleSidebar}>
          <PanelLeft />
        </button>
      )}
      {lead}
      <Title className="toolbar-title" data-tauri-drag-region>
        {title}
        <span ref={titleRef} style={{ display: "contents" }} />
      </Title>
      {loading && <span className="spinner" aria-label={t("loading")} />}
      <span ref={statusRef} style={{ display: "contents" }} />
      <div className="toolbar-spacer" data-tauri-drag-region />
      <span ref={actionsRef} style={{ display: "contents" }} />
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
      {/* A desktop app's window buttons, here while the side panel (which then has them) is hidden. */}
      {windowControls && !(panel && panelVisible) && windowControls}
    </header>
  );
}

/** A page's own part of the toolbar, from inside the page (its state at hand): its title (an
 *  artist's name, after the app's title if it gives one), a spinner while it loads, and actions
 *  before the app's (a search field, a "New" button…). */
export function ToolbarExtras({ title, loading, children }: { title?: ReactNode; loading?: boolean; children?: ReactNode }) {
  const { t } = useUiSettings();
  const { toolbarSlots } = useShell();
  return (
    <>
      {title && toolbarSlots.title && createPortal(title, toolbarSlots.title)}
      {loading && toolbarSlots.status && createPortal(<span className="spinner" aria-label={t("loading")} />, toolbarSlots.status)}
      {children && toolbarSlots.actions && createPortal(children, toolbarSlots.actions)}
    </>
  );
}

export function AccountMenu() {
  const { t } = useUiSettings();
  const { user, openSettings, signIn, signOut } = useShell();
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  if (!user)
    return signIn ? (
      <button className="primary-button" onClick={signIn}>
        {t("signIn")}
      </button>
    ) : null;
  return (
    <div className="menu-anchor">
      <button ref={anchor} className="avatar-button" title={user.email ?? user.id} aria-haspopup="menu" aria-label={user.name || user.id} onClick={() => setOpen(!open)}>
        <Avatar name={user.name || user.id} src={user.avatar} />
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
