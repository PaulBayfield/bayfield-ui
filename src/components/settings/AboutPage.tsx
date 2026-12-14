// Settings → About: the version, the update check, release notes and the source code.

import type { ReactNode } from "react";
import { useUiSettings } from "../../lib/settings.tsx";
import { ExternalLink } from "../icons.tsx";
import { useShell } from "../shell/context.ts";
import { ShortcutList, type AppShortcut } from "../shell/shortcuts.tsx";
import { PageHeader, Row } from "./parts.tsx";
import { externalClick } from "../../lib/links.ts";

export function AboutPage({ appName, description, repo, children }: {
  appName: string;
  description?: string;
  /** "PaulBayfield/paste.bayfield.dev". */
  repo: string;
  /** The app's own rows (credits, notes), before the source code link. */
  children?: ReactNode;
}) {
  const { t, f } = useUiSettings();
  const { updates, version } = useShell();
  const { status, checking, error, check } = updates;
  const latest = status?.available ? status.latest : null;

  const hint = status?.disabled
    ? t("updateCheckOff")
    : checking
      ? t("checkingUpdates")
      : latest
        ? t("updateAvailable", { version: latest.version })
        : error
          ? t("updateCheckFailed")
          : status?.latest
            ? t("upToDate")
            : t("noReleases");

  return (
    <>
      <PageHeader title={t("about")} />
      <section className="settings-rows">
        <Row label={appName} hint={description}>
          <span className="muted small tabular">{t("version", { version })}</span>
        </Row>
        <Row
          label={t("updates")}
          hint={
            <>
              {hint}
              {latest && <> {t("updateHowTo")}</>}
              {!latest && status?.checkedAt && !checking && !status.disabled && <> · {t("lastChecked", { when: f.relative(status.checkedAt) })}</>}
            </>
          }
        >
          {latest ? (
            <a className="primary-button" href={latest.url} target="_blank" onClick={externalClick} rel="noreferrer">
              {t("whatsNew")}
            </a>
          ) : (
            !status?.disabled && (
              <button className="text-button" disabled={checking} onClick={() => void check()}>
                {t("checkForUpdates")}
              </button>
            )
          )}
        </Row>
        <Row label={t("allVersions")}>
          <a className="text-button" href={status?.releasesUrl ?? `https://github.com/${repo}/releases`} target="_blank" onClick={externalClick} rel="noreferrer">
            <ExternalLink size={14} />
            {t("releaseNotes")}
          </a>
        </Row>
        {children}
        <Row label={t("sourceCode")}>
          <a className="text-button" href={`https://github.com/${repo}`} target="_blank" onClick={externalClick} rel="noreferrer">
            <ExternalLink size={14} />
            GitHub
          </a>
        </Row>
      </section>
    </>
  );
}

export function ShortcutsPage({ shortcuts, panel }: { shortcuts?: AppShortcut[]; panel?: boolean }) {
  const { t } = useUiSettings();
  return (
    <>
      <PageHeader title={t("shortcuts")} />
      <ShortcutList shortcuts={shortcuts} panel={panel} />
    </>
  );
}
