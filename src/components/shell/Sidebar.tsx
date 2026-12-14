// The left sidebar, the same in every app: toggle and search on top, then the app's nav rows, then
// the only scrolling part (its groups). Drag the right edge to resize; double-click to reset.

import { useRef, type CSSProperties, type ReactNode } from "react";
import { useUiSettings } from "../../lib/settings.tsx";
import { PanelLeft, Search } from "../icons.tsx";
import { useShell } from "./context.ts";

export const SIDEBAR_MIN_W = 200;
export const SIDEBAR_MAX_W = 480;
export const SIDEBAR_DEFAULT_W = 248;

/** `top`: more buttons after search in the top row (a "New" button). */
export function Sidebar({ top, children }: { top?: ReactNode; children: ReactNode }) {
  const { t, settings } = useUiSettings();
  const { toggleSidebar, openSearch } = useShell();
  return (
    <aside className="sidebar" style={{ "--sidebar-w": `${settings.sidebarWidth}px` } as CSSProperties}>
      <ResizeHandle />
      <div className="sidebar-top" data-tauri-drag-region>
        <button className="icon-button" title={`${t("toggleSidebar")} (Ctrl+B)`} aria-label={t("toggleSidebar")} onClick={toggleSidebar}>
          <PanelLeft />
        </button>
        <div className="toolbar-spacer" data-tauri-drag-region />
        <button className="icon-button" title={`${t("search")} (Ctrl+K)`} aria-label={t("search")} onClick={openSearch}>
          <Search />
        </button>
        {top}
      </div>
      {children}
    </aside>
  );
}

/** The fixed rows under the sidebar's top: the app's pages. */
export function SidebarNav({ children }: { children: ReactNode }) {
  return <nav className="sidebar-nav">{children}</nav>;
}

export function SidebarSeparator() {
  return <div className="sidebar-separator" />;
}

/** Only this part scrolls; the header and pages stay put. */
export function SidebarScroll({ children }: { children: ReactNode }) {
  return <div className="sidebar-scroll">{children}</div>;
}

export function SidebarGroup({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <div className="sidebar-group">
      {title && <div className="sidebar-group-title">{title}</div>}
      {children}
    </div>
  );
}

export function SidebarRow({
  icon,
  label,
  meta,
  active,
  empty,
  title,
  onClick,
}: {
  icon?: ReactNode;
  label: ReactNode;
  /** A count, a badge or a key, on the right. */
  meta?: ReactNode;
  active?: boolean;
  /** Dimmed (nothing in it, or gone). */
  empty?: boolean;
  title?: string;
  onClick: () => void;
}) {
  return (
    <button className={`sidebar-row${active ? " active" : ""}${empty ? " empty" : ""}`} title={title} onClick={onClick}>
      {icon}
      <span className="row-label">{label}</span>
      {meta !== undefined && <span className="row-meta">{meta}</span>}
    </button>
  );
}

export function ResizeHandle() {
  const { update } = useUiSettings();
  const drag = useRef<{ x: number; w: number; aside: HTMLElement } | null>(null);
  const clamp = (w: number) => Math.round(Math.min(SIDEBAR_MAX_W, Math.max(SIDEBAR_MIN_W, w)));
  return (
    <div
      className="sidebar-resize"
      role="separator"
      aria-orientation="vertical"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        const aside = e.currentTarget.parentElement!;
        drag.current = { x: e.clientX, w: aside.getBoundingClientRect().width, aside };
        e.currentTarget.setPointerCapture(e.pointerId);
        document.documentElement.classList.add("resizing-sidebar");
        e.preventDefault();
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d) d.aside.style.setProperty("--sidebar-w", `${clamp(d.w + e.clientX - d.x)}px`);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        if (!d) return;
        drag.current = null;
        document.documentElement.classList.remove("resizing-sidebar");
        update({ sidebarWidth: clamp(d.w + e.clientX - d.x) });
      }}
      onDoubleClick={() => update({ sidebarWidth: SIDEBAR_DEFAULT_W })}
    />
  );
}
