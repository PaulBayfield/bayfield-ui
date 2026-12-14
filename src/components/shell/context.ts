import { createContext, useContext } from "react";
import type { ShellUser } from "../../lib/api.ts";
import type { UpdateCheck } from "../../lib/updates.ts";

export interface ShellValue {
  /** null: signed out (an app that has things to show without an account). */
  user: ShellUser | null;
  signIn?: () => void;
  signOut: () => void;
  /** Phone-sized layout: the sidebar is a drawer, the panel a sheet. */
  mobile: boolean;
  sidebarVisible: boolean;
  toggleSidebar: () => void;
  panelVisible: boolean;
  togglePanel: () => void;
  /** Shows the side panel (docked, or over the page where it doesn't fit). */
  openPanel: () => void;
  closePanel: () => void;
  /** The panel covers the page (phones, and windows narrower than the app's panelDock). */
  panelOverlaid: boolean;
  /** The toolbar's width, for apps that fold their toolbar buttons into a menu when it's narrow. */
  toolbarWidth: number;
  setToolbarWidth: (width: number) => void;
  /** Focus mode is on (AppShell's focus). */
  focus: boolean;
  openSearch: () => void;
  /** Opens Settings on that page (the first one if none). */
  openSettings: (page?: string) => void;
  closeSettings: () => void;
  /** Where ToolbarExtras puts a page's spinner and actions (set by the toolbar). */
  toolbarSlots: { title: HTMLElement | null; status: HTMLElement | null; actions: HTMLElement | null };
  setToolbarSlot: (slot: "title" | "status" | "actions", el: HTMLElement | null) => void;
  /** The release check, shared by Settings' version badge and About page. */
  updates: UpdateCheck;
  /** The running version (the server's, else the build's). */
  version: string;
}

export const ShellContext = createContext<ShellValue | null>(null);

/** The shell's state and actions: toggles, search, settings, the signed-in user. */
export function useShell(): ShellValue {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell outside <AppShell>");
  return value;
}

/** The signed-in user, on pages only shown when signed in. */
export function useUser(): ShellUser {
  const { user } = useShell();
  if (!user) throw new Error("useUser while signed out");
  return user;
}
