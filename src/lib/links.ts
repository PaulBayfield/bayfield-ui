// Links out of the app (GitHub, prefs.bayfield.dev). In a browser they open a tab; a desktop app
// (Tauri) can't do that itself and gives the shell its own opener (the system browser).

import type { MouseEvent } from "react";

let opener: ((url: string) => void) | null = null;

/** A desktop app's way of opening links in the system browser; null: the browser's own. */
export function setLinkOpener(open: ((url: string) => void) | null) {
  opener = open;
}

/** onClick for an <a target="_blank">: hands the link to the desktop opener when there is one. */
export function externalClick(e: MouseEvent<HTMLAnchorElement>) {
  if (!opener) return;
  e.preventDefault();
  opener(e.currentTarget.href);
}
