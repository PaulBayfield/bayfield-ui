// The signed-in app's frame, the same in every bayfield.dev app: sidebar (left) · toolbar and the
// page (center) · side panel (right); a drawer and a sheet on phones. It owns the layout state,
// the shared keyboard shortcuts, the search palette and the settings dialog; the app fills it in.

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ShellUser } from "../../lib/api.ts";
import { MOBILE_QUERY, useMediaQuery } from "../../lib/hooks.ts";
import { usePrefsSync, type SharedPrefs } from "../../lib/prefs.ts";
import { useUiSettings } from "../../lib/settings.tsx";
import { useUpdateCheck } from "../../lib/updates.ts";
import { ErrorBoundary } from "../ErrorBoundary.tsx";
import { SettingsDialog, type SettingsGroup } from "../settings/SettingsDialog.tsx";
import { ShellContext, type ShellValue } from "./context.ts";
import { SearchDialog, type SearchLookup, type SearchSource } from "./SearchDialog.tsx";
import type { AppShortcut } from "./shortcuts.tsx";
import { Sidebar } from "./Sidebar.tsx";
import { Toolbar } from "./Toolbar.tsx";

export interface AppShellProps {
  /** null: signed out, for an app that shows something without an account; give `signIn`. */
  user: ShellUser | null;
  /** Signs in (the account menu's place shows a Sign in button while signed out). */
  signIn?: () => void;
  signOut: () => void;
  /** The build's version (__APP_VERSION__); the server's answer replaces it once known. */
  version: string;

  /** Toolbar title: text, or a node (breadcrumbs). */
  title: ReactNode;
  /** In the toolbar before the title (back and forward buttons). */
  lead?: ReactNode;
  /** Shows the toolbar's spinner. */
  loading?: boolean;
  /** Toolbar buttons, before the account menu (the app's primary action). */
  actions?: ReactNode;

  /** The sidebar's content under its top row: <SidebarNav>, <SidebarScroll>… */
  sidebar: ReactNode;
  /** More buttons in the sidebar's top row, after search (a "New" button). */
  sidebarTop?: ReactNode;

  /** The side panel (an <aside className="panel">), rendered while it's visible. None: no toggle. */
  panel?: ReactNode;
  /** On the panel toggle while the panel is hidden (a count of running jobs…). */
  panelBadge?: ReactNode;
  /** An item is open in the panel: it shows even when hidden; toggling or Esc calls onPanelDismiss. */
  panelFocus?: boolean;
  onPanelDismiss?: () => void;

  /** The app's results in the search palette (Ctrl+K). */
  search?: SearchSource;
  /** The app's own search dialog instead of the palette (filters, its own layout); the shell still
   *  opens it (Ctrl+K, /, the sidebar's search button). */
  searchDialog?: (close: () => void) => ReactNode;
  /** Results fetched from the server as you type (addresses…). */
  searchLookup?: SearchLookup;
  searchPlaceholder?: string;

  /** Settings pages, in groups. */
  settings: SettingsGroup[];

  /** The app's own shortcuts, listed between the shared ones; those with `key` and `run` are handled. */
  shortcuts?: AppShortcut[];

  /** More prefs shared through prefs.bayfield.dev than theme and language: their values here, and
   *  what to do when another app changes them (theme, custom themes and language are always synced). */
  prefs?: { values: Partial<SharedPrefs>; apply: (patch: Partial<SharedPrefs>) => void };

  /** Esc, before the shell's own handling: return true when the app used it (cleared a selection…). */
  onEscape?: () => boolean;
  /** On phones, the side panel opens whenever this changes to a truthy value (going to a page that lives in it). */
  openPanelOn?: unknown;
  /** Shown between the toolbar and the page, outside its scrolling area (tabs). */
  subbar?: ReactNode;
  /** Shown below the page, outside its scrolling area (a phone's tab bar). */
  footer?: ReactNode;
  /** Class names added to the page's container (<div className="content">). */
  contentClassName?: string;
  /** false: the app checks for updates itself (the server has no /api/app/updates). */
  updateCheck?: boolean;
  /** Class names added to the whole app (<div className="app">). */
  className?: string;
  /** Narrower than this media query (e.g. "(min-width: 1100px)"), the side panel slides over the page
   *  instead of sitting beside it, and opens on demand. None: only on phones. */
  panelDock?: string;
  /** Focus mode: only the page is left. The sidebar and subbar are hidden, the toolbar holds only `bar`;
   *  showing the sidebar or Esc calls `exit`. The panel shows only while `panel` is true, and its key
   *  calls `togglePanel` (a table of contents kept beside the page). */
  focus?: FocusMode;

  /** Changes when the user navigates: closes the drawer on phones. */
  location?: unknown;
  /** A desktop app's window buttons (minimize, maximize, close), at the toolbar's end while the side
   *  panel is hidden; the panel shows them itself otherwise. */
  windowControls?: ReactNode;
  /** Shown on phones over the page (a floating action button). */
  fab?: ReactNode;

  children: ReactNode;
}

export interface FocusMode {
  bar: ReactNode;
  exit: () => void;
  panel?: boolean;
  togglePanel?: () => void;
}

const OPEN_LAYER = ".dialog-backdrop, .picker";
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** Settings opened from a link (?settings=page), dropped from the address once read. */
function settingsFromUrl(): string | null {
  const url = new URL(location.href);
  const page = url.searchParams.get("settings");
  if (page === null) return null;
  url.searchParams.delete("settings");
  history.replaceState(history.state, "", url);
  return page;
}

export function AppShell(props: AppShellProps) {
  const { settings, update, t } = useUiSettings();
  // Shared with the other bayfield.dev apps (prefs.bayfield.dev): the base here, the rest the app's.
  usePrefsSync(
    { theme: settings.theme, customThemes: settings.customThemes, customTheme: settings.customTheme, language: settings.language, ...props.prefs?.values },
    ({ theme, customThemes, customTheme, language, ...rest }) => {
      const base = Object.fromEntries(Object.entries({ theme, customThemes, customTheme, language }).filter(([, v]) => v !== undefined));
      if (Object.keys(base).length) update(base);
      if (Object.keys(rest).length) props.prefs?.apply(rest);
    },
  );
  const mobile = useMediaQuery(MOBILE_QUERY);
  const docked = useMediaQuery(props.panelDock ?? "all");
  const updates = useUpdateCheck(props.updateCheck !== false);
  const [drawer, setDrawer] = useState(false);
  /** The panel over the page (phones, narrow windows): opened on demand, not from the saved setting. */
  const [overlayPanel, setOverlayPanel] = useState(false);
  const [toolbarWidth, setToolbarWidth] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsPage, setSettingsPage] = useState<string | null>(settingsFromUrl);
  const [toolbarSlots, setToolbarSlots] = useState<ShellValue["toolbarSlots"]>({ title: null, status: null, actions: null });
  const setToolbarSlot = useCallback((slot: "title" | "status" | "actions", el: HTMLElement | null) => setToolbarSlots((s) => (s[slot] === el ? s : { ...s, [slot]: el })), []);

  const { panelFocus = false, onPanelDismiss, shortcuts = [], focus } = props;
  const hasPanel = props.panel !== undefined;

  // Close the drawer when navigating on phones.
  useEffect(() => setDrawer(false), [props.location]);
  useEffect(() => {
    if (props.openPanelOn) setOverlayPanel(true);
  }, [props.openPanelOn]);

  const firstPage = props.settings[0]?.items[0]?.id ?? "";
  /** A page opens in Settings; an entry with `run` runs instead. */
  const openSettings = (page: string) => {
    const item = props.settings.flatMap((g) => g.items).find((i) => i.id === page);
    if (item?.run) {
      setSettingsPage(null);
      item.run();
    } else setSettingsPage(page);
  };
  const overlaid = mobile || !docked;
  const sidebarVisible = !focus && (mobile ? drawer : settings.sidebar);
  const panelVisible = hasPanel && (focus ? !!focus.panel : overlaid ? overlayPanel || panelFocus : settings.panel || panelFocus);
  const toggleSidebar = () => {
    // Showing the sidebar leaves focus mode (and shows it, if it was hidden before).
    if (focus) {
      focus.exit();
      if (mobile ? drawer : settings.sidebar) return;
    }
    if (mobile) setDrawer((d) => !d);
    else update({ sidebar: !settings.sidebar });
  };
  const openPanel = () => (overlaid ? setOverlayPanel(true) : update({ panel: true }));
  const closePanel = () => {
    if (focus) return focus.panel && focus.togglePanel?.();
    if (panelFocus) onPanelDismiss?.();
    if (overlaid) setOverlayPanel(false);
    else update({ panel: false });
  };
  const togglePanel = () => {
    if (!hasPanel) return;
    if (focus) return focus.togglePanel?.();
    if (panelFocus) onPanelDismiss?.();
    if (overlaid) setOverlayPanel((p) => !p);
    else update({ panel: !panelVisible });
  };
  const version = updates.status?.current && updates.status.current !== "dev" ? updates.status.current : props.version;

  const value: ShellValue = {
    user: props.user,
    signIn: props.signIn,
    signOut: props.signOut,
    mobile,
    sidebarVisible,
    toggleSidebar,
    panelVisible,
    togglePanel,
    openPanel,
    closePanel,
    panelOverlaid: overlaid && panelVisible,
    toolbarWidth,
    setToolbarWidth,
    focus: !!focus,
    openSearch: () => setSearchOpen(true),
    openSettings: (page) => openSettings(page ?? firstPage),
    closeSettings: () => setSettingsPage(null),
    toolbarSlots,
    setToolbarSlot,
    updates,
    version,
  };

  // The same keys in every app.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Keys a page already used (an editor's Ctrl+K on a selection makes a link).
      if (e.defaultPrevented || e.isComposing) return;
      // Only Cmd on a Mac: elsewhere `metaKey` is the Windows key, and Win+. (the emoji panel) isn't ours.
      if (!isMac && e.metaKey) return;
      const target = e.target as HTMLElement;
      const inField = !!target.closest?.("input, textarea, select, [contenteditable]");
      const ctrl = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();

      if (ctrl && !e.altKey && !e.shiftKey && (k === "b" || k === "\\")) {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      if (ctrl && !e.altKey && k === "k") {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (ctrl && !e.altKey && e.key === ",") {
        e.preventDefault();
        setSettingsPage((p) => p ?? firstPage);
        return;
      }
      if (ctrl && !e.altKey && k === "." && hasPanel) {
        e.preventDefault();
        togglePanel();
        return;
      }
      if (k === "escape" && !settingsPage && !searchOpen && !document.querySelector(OPEN_LAYER)) {
        if (props.onEscape?.()) return;
        if (mobile && drawer) setDrawer(false);
        else if (overlaid && overlayPanel && !focus) setOverlayPanel(false);
        else if (focus) {
          if (focus.panel && overlaid) focus.togglePanel?.();
          else focus.exit();
        } else if (panelFocus && (!inField || target.closest(".panel"))) {
          // Typing in the item open in the panel: Esc closes it (cancels the edit) at once.
          onPanelDismiss?.();
        } else if (inField) target.blur();
        return;
      }

      // Single keys: not while typing, in a dialog, or with modifiers.
      if (ctrl || e.altKey || inField || settingsPage || searchOpen) return;
      if (document.querySelector(OPEN_LAYER)) return;
      if (k === "\\") toggleSidebar();
      else if (k === "/") setSearchOpen(true);
      else if (k === "." && hasPanel) togglePanel();
      else {
        const own = shortcuts.find((s) => s.key && s.run && s.enabled !== false && (Array.isArray(s.key) ? s.key : [s.key]).some((key) => key.toLowerCase() === k));
        if (!own) return;
        own.run!(k);
      }
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const settingsPages = useMemo(() => props.settings.flatMap((g) => g.items.map(({ id, label }) => ({ id, label }))), [props.settings]);

  return (
    <ShellContext.Provider value={value}>
      <div className={`app${focus ? " focus-mode" : ""}${overlaid && !mobile && panelVisible ? " panel-overlaid" : ""}${props.className ? ` ${props.className}` : ""}`}>
        {sidebarVisible && (
          <>
            {mobile && <div className="sidebar-backdrop" onClick={() => setDrawer(false)} />}
            <Sidebar top={props.sidebarTop}>{props.sidebar}</Sidebar>
          </>
        )}
        <main className="main">
          <Toolbar
            title={props.title}
            lead={props.lead}
            loading={props.loading}
            actions={props.actions}
            panel={hasPanel}
            panelBadge={props.panelBadge}
            windowControls={props.windowControls}
            focusBar={focus ? focus.bar : undefined}
          />
          {!focus && props.subbar}
          <div className={props.contentClassName ? `content ${props.contentClassName}` : "content"}>
            <ErrorBoundary key={JSON.stringify(props.location ?? null)} message={t("pageFailed")} retry={t("retry")}>
              {props.children}
            </ErrorBoundary>
          </div>
          {props.footer}
        </main>
        {panelVisible && (
          <>
            {overlaid && <div className={mobile ? "sidebar-backdrop" : "panel-backdrop"} onClick={closePanel} />}
            {props.panel}
          </>
        )}
        {mobile && !panelVisible && props.fab}
      </div>
      {searchOpen && props.searchDialog?.(() => setSearchOpen(false))}
      {searchOpen && !props.searchDialog && (
        <SearchDialog
          source={props.search ?? (() => [])}
          lookup={props.searchLookup}
          placeholder={props.searchPlaceholder}
          settingsPages={settingsPages}
          openSettings={openSettings}
          onClose={() => setSearchOpen(false)}
        />
      )}
      {settingsPage !== null && <SettingsDialog groups={props.settings} page={settingsPage} onClose={() => setSettingsPage(null)} />}
    </ShellContext.Provider>
  );
}
