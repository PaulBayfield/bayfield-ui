// Settings → Preferences: theme (built-in and custom ones from prefs.bayfield.dev), language, the
// app's own preferences (children), and the link with prefs.bayfield.dev.

import type { ReactNode } from "react";
import { activeCustomTheme, BASE_COLORS, connectPrefs, disconnectPrefs, PREFS_URL, usePrefsStatus } from "../../lib/prefs.ts";
import { useUiSettings, type Theme } from "../../lib/settings.tsx";
import type { UiStringKey } from "../../lib/strings.ts";
import { ExternalLink } from "../icons.tsx";
import { PageHeader, Row, Select } from "./parts.tsx";
import { externalClick } from "../../lib/links.ts";

const THEMES: { id: Theme; label: UiStringKey }[] = [
  { id: "system", label: "themeSystem" },
  { id: "light", label: "themeLight" },
  { id: "dark", label: "themeDark" },
  { id: "rosepine", label: "themeRosepine" },
  { id: "rosepine-dawn", label: "themeRosepineDawn" },
];

export function ThemePicker() {
  const { t, settings, update } = useUiSettings();
  const custom = activeCustomTheme(settings);
  return (
    <>
      <div className="theme-picker">
        {THEMES.map(({ id, label }) => (
          <button key={id} className={`theme-card${!custom && settings.theme === id ? " active" : ""}`} onClick={() => update({ theme: id, customTheme: "" })}>
            <span className={`theme-preview ${id}`}>
              <span />
              <span />
              <span />
            </span>
            <span className="theme-card-name">{t(label)}</span>
          </button>
        ))}
        {settings.customThemes.map((theme) => {
          const c = { ...BASE_COLORS[theme.base], ...theme.colors };
          return (
            <button key={theme.id} className={`theme-card${custom?.id === theme.id ? " active" : ""}`} title={theme.name} onClick={() => update({ theme: theme.base, customTheme: theme.id })}>
              <span className="theme-preview" style={{ background: c.bg, borderColor: c["border-strong"] }}>
                <span style={{ background: c["bg-sidebar"] }} />
                <span style={{ background: c.primary }} />
                <span style={{ background: c.accent }} />
              </span>
              <span className="theme-card-name">{theme.name}</span>
            </button>
          );
        })}
      </div>
      <p className="theme-manage">
        {t("manageThemesHint")}{" "}
        <a className="theme-manage-link" href={PREFS_URL} target="_blank" onClick={externalClick} rel="noopener">
          {t("manageThemes")}
          <ExternalLink size={13} />
        </a>
      </p>
    </>
  );
}

export function PreferencesPage({ appName, children }: { appName: string; children?: ReactNode }) {
  const { t, settings, update } = useUiSettings();
  return (
    <>
      <PageHeader title={t("preferences")} hint={t("preferencesHint")} />
      <section>
        <h3>{t("appearance")}</h3>
        <ThemePicker />
      </section>
      <section className="settings-rows">
        <Row label={t("languageLabel")}>
          <Select
            label={t("languageLabel")}
            value={settings.language}
            onChange={(language) => update({ language })}
            options={[
              ["auto", t("automatic")],
              ["fr", "Français"],
              ["en", "English"],
            ]}
          />
        </Row>
      </section>
      {children}
      <PrefsSyncRow appName={appName} />
    </>
  );
}

/** Theme and language shared with the other bayfield.dev apps, through prefs.bayfield.dev. */
export function PrefsSyncRow({ appName }: { appName: string }) {
  const { t } = useUiSettings();
  const { status, email } = usePrefsStatus();
  const hint =
    status === "connected"
      ? t("prefsConnected", { email: email ?? "" })
      : status === "connecting"
        ? t("prefsApprove")
        : status === "offline"
          ? t("prefsOffline")
          : t("prefsHint");
  return (
    <section className="settings-rows">
      <h3>{t("prefsTitle")}</h3>
      <Row label={t("prefsLabel")} hint={hint}>
        {status === "connected" ? (
          <button className="text-button" onClick={() => void disconnectPrefs()}>
            {t("prefsDisconnect")}
          </button>
        ) : status === "disconnected" || status === "connecting" ? (
          <button className="primary-button" onClick={() => void connectPrefs(appName)}>
            {t("prefsConnect")}
          </button>
        ) : null}
      </Row>
    </section>
  );
}
