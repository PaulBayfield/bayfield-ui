// The keys every bayfield.dev app shares, plus each app's own. One list drives both the key
// handling (in <AppShell>) and Settings → Shortcuts.

import type { UiStringKey } from "../../lib/strings.ts";
import { useUiSettings } from "../../lib/settings.tsx";

export interface AppShortcut {
  /** As shown: ["Ctrl", "Enter"], ["N"]. */
  keys: string[];
  /** Already translated. */
  label: string;
  /** A single key (no modifier) that runs `run`: "n", "arrowleft"… Without it the shortcut is only listed. */
  key?: string | string[];
  /** Gets the key pressed (one of `key`). */
  run?: (key: string) => void;
  /** false: listed, but the key does nothing now (not on the right page…). */
  enabled?: boolean;
}

/** Shown before the app's own shortcuts. */
const FIRST: [string[], UiStringKey][] = [[["Ctrl", "K"], "scSearch"]];
/** Shown after them. */
const LAST: [string[], UiStringKey][] = [
  [["Ctrl", "B"], "scSidebar"],
  [["."], "scPanel"],
  [["Ctrl", ","], "settings"],
  [["Esc"], "scClose"],
];

export function ShortcutList({ shortcuts = [], panel = true }: { shortcuts?: AppShortcut[]; panel?: boolean }) {
  const { t } = useUiSettings();
  const rows: [string[], string][] = [
    ...FIRST.map(([keys, label]): [string[], string] => [keys, t(label)]),
    ...shortcuts.map((s): [string[], string] => [s.keys, s.label]),
    ...LAST.filter(([, label]) => panel || label !== "scPanel").map(([keys, label]): [string[], string] => [keys, t(label)]),
  ];
  return (
    <div className="shortcut-list">
      {rows.map(([keys, label]) => (
        <div key={label} className="shortcut">
          <span>{label}</span>
          <span className="keys">
            {keys.map((k) => (
              <kbd key={k}>{k}</kbd>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}
