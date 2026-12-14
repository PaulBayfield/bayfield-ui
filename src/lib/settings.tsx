// Device preferences, kept in localStorage. Every app has the same base (theme, language, sidebar,
// side panel) and adds its own fields: createSettings() makes its typed provider and hook.
//
// The shell's components read the base through useUiSettings(), so they work in any app.

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { makeFormats, makeT, resolveLang, type Formats, type Lang, type Strings, type Translate } from "./i18n.ts";
import { activeCustomTheme, themeVars, type CustomTheme } from "./prefs.ts";
import type { UiStringKey } from "./strings.ts";

export type Theme = "system" | "light" | "dark" | "rosepine" | "rosepine-dawn";

export interface BaseSettings {
  theme: Theme;
  /** Custom themes, made on prefs.bayfield.dev and synced from there. */
  customThemes: CustomTheme[];
  /** The custom theme in use (its id), laid over `theme`; "" for none. */
  customTheme: string;
  language: "auto" | Lang;
  sidebar: boolean;
  sidebarWidth: number;
  /** The side panel, on the right. */
  panel: boolean;
}

export const BASE_DEFAULTS: BaseSettings = {
  theme: "system",
  customThemes: [],
  customTheme: "",
  language: "auto",
  sidebar: true,
  sidebarWidth: 248,
  panel: true,
};

export interface SettingsValue<S extends BaseSettings, K extends string, F extends object = object> {
  settings: S;
  /** A patch, or a function of the current settings giving one (a list grown from its value). */
  update: (patch: Partial<S> | ((s: S) => Partial<S>)) => void;
  t: Translate<K | UiStringKey>;
  f: Formats & F;
  lang: Lang;
  /** The theme in effect ("system" resolved) is a dark one. */
  dark: boolean;
}

/** What the shell's own components see, whatever the app. */
const UiContext = createContext<SettingsValue<BaseSettings, UiStringKey> | null>(null);

export function useUiSettings(): SettingsValue<BaseSettings, UiStringKey> {
  const value = useContext(UiContext);
  if (!value) throw new Error("useUiSettings outside the app's SettingsProvider");
  return value;
}

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

export function createSettings<S extends BaseSettings, K extends string, F extends object = object>(options: {
  /** localStorage keys are `<app>.settings` and `<app>.themeVars` (index.html's no-flash script reads both). */
  app: string;
  /** The app's own fields' defaults (the base ones can be overridden too). */
  defaults: Omit<S, keyof BaseSettings> & Partial<BaseSettings>;
  /** The app's strings; the shell's are added under them. */
  strings: Strings<K>;
  /** The app's own formats, added to (or replacing) the shared ones: f.clock(), f.distance()… They
   *  may depend on the settings (a distance unit). */
  formats?: (lang: Lang, shared: Formats, settings: S) => F;
  /** More CSS variables for a custom theme, derived from its colours (the app's own variables). */
  themeVars?: (custom: CustomTheme) => Record<string, string>;
  /** Adjusts what was stored before it's used (an older version's keys…). */
  migrate?: (stored: Record<string, unknown>) => Record<string, unknown>;
}) {
  const storageKey = `${options.app}.settings`;
  const themeVarsKey = `${options.app}.themeVars`;
  const defaults = { ...BASE_DEFAULTS, ...options.defaults } as S;
  const Context = createContext<SettingsValue<S, K, F> | null>(null);

  const load = (): S => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) ?? "{}") as Record<string, unknown>;
      return { ...defaults, ...(options.migrate ? options.migrate(stored) : stored) };
    } catch {
      return defaults;
    }
  };
  const save = (settings: S) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch {
      // Not critical.
    }
  };

  function SettingsProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState(load);
    const [systemDark, setSystemDark] = useState(darkQuery.matches);

    useEffect(() => {
      const onChange = () => setSystemDark(darkQuery.matches);
      darkQuery.addEventListener("change", onChange);
      return () => darkQuery.removeEventListener("change", onChange);
    }, []);

    const resolvedTheme = settings.theme === "system" ? (systemDark ? "dark" : "light") : settings.theme;
    const dark = resolvedTheme === "dark" || resolvedTheme === "rosepine";
    useEffect(() => {
      document.documentElement.dataset.theme = resolvedTheme;
      const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg || "#ffffff");
    }, [resolvedTheme]);

    // A custom theme (made on prefs.bayfield.dev): its colours over its base theme.
    const customKey = JSON.stringify(activeCustomTheme(settings));
    const customVars = useMemo(() => {
      const custom = JSON.parse(customKey) as CustomTheme | null;
      return custom ? { ...themeVars(custom), ...options.themeVars?.(custom) } : {};
    }, [customKey]);
    useEffect(() => {
      const root = document.documentElement.style;
      try {
        // What index.html set from the last session, if this theme no longer sets it.
        for (const k of Object.keys(JSON.parse(localStorage.getItem(themeVarsKey) ?? "{}") as object)) if (!(k in customVars)) root.removeProperty(k);
      } catch {
        // Nothing was set then.
      }
      for (const [k, v] of Object.entries(customVars)) root.setProperty(k, v);
      try {
        if (Object.keys(customVars).length) localStorage.setItem(themeVarsKey, JSON.stringify(customVars));
        else localStorage.removeItem(themeVarsKey);
      } catch {
        // Only the first paint uses it.
      }
      // The installed app's title bar follows the background.
      const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
      if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
      return () => {
        for (const k of Object.keys(customVars)) root.removeProperty(k);
      };
    }, [customVars]);

    const value = useMemo<SettingsValue<S, K, F>>(() => {
      const lang = resolveLang(settings.language);
      document.documentElement.lang = lang;
      return {
        settings,
        update: (patch) =>
          setSettings((s) => {
            const next = { ...s, ...(typeof patch === "function" ? patch(s) : patch) };
            save(next);
            return next;
          }),
        t: makeT(lang, options.strings),
        f: withFormats(lang, settings),
        lang,
        dark,
      };
    }, [settings, dark]);

    return (
      <Context.Provider value={value}>
        <UiContext.Provider value={value as unknown as SettingsValue<BaseSettings, UiStringKey>}>{children}</UiContext.Provider>
      </Context.Provider>
    );
  }

  function withFormats(lang: Lang, settings: S): Formats & F {
    const shared = makeFormats(lang);
    return { ...shared, ...(options.formats?.(lang, shared, settings) ?? ({} as F)) };
  }

  function useSettings(): SettingsValue<S, K, F> {
    const value = useContext(Context);
    if (!value) throw new Error("useSettings outside SettingsProvider");
    return value;
  }

  return { SettingsProvider, useSettings };
}
