// Settings → Profile and Security: the same server routes in every app (/app/profile,
// /app/sessions, /app/session-duration).

import { useState, type ReactNode } from "react";
import { api, type Session, type ShellUser } from "../../lib/api.ts";
import { invalidate, useApi } from "../../lib/hooks.ts";
import { useUiSettings } from "../../lib/settings.tsx";
import { ConfirmDialog, useToast } from "../common.tsx";
import { useShell, useUser } from "../shell/context.ts";
import { PageHeader, Row } from "./parts.tsx";

/** Saves an app's own profile field (PATCH /app/profile) and shows the result, or the error. Not the name or email: they come from single sign-on. */
export function useSaveProfile<Me extends ShellUser>(onSaved: (me: Me) => void) {
  const { t } = useUiSettings();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const save = async (patch: Record<string, unknown>, message = t("saved")) => {
    setBusy(true);
    try {
      onSaved(await api<Me>("/app/profile", { method: "PATCH", body: patch }));
      toast(message);
      return true;
    } catch (e) {
      toast((e as Error).message, "error");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { save, busy };
}

/**
 * The account: username, and the name and email from the single sign-on account (read-only: the
 * identity provider owns them), then deleting it. `provider`: the sign-in provider's name.
 * `children`: the app's own profile rows (a nickname, an avatar…), saved with useSaveProfile.
 * `name`: replaces the read-only name row, for an app whose sign-in doesn't own the name.
 * `username`: false hides the account name row (an internal id, as for a Spotify sign-in).
 */
export function ProfilePage({ provider, name, username = true, children }: { provider?: string; name?: ReactNode; username?: boolean; children?: ReactNode }) {
  const { t } = useUiSettings();
  const { signOut } = useShell();
  const user = useUser();
  const [deleting, setDeleting] = useState(false);
  const fromSso = t("managedBySso", { name: provider ?? "SSO" });

  return (
    <>
      <PageHeader title={t("profile")} hint={t("profileHint")} />
      <section className="settings-rows">
        {username && (
          <Row label={t("username")} hint={t("usernameHint")}>
            <span className="muted">{user.id}</span>
          </Row>
        )}
        {name ?? (
          <Row label={t("nameLabel")} hint={fromSso}>
            <span className="muted">{user.name || "—"}</span>
          </Row>
        )}
        <Row label={t("emailLabel")} hint={fromSso}>
          <span className="muted">{user.email ?? "—"}</span>
        </Row>
      </section>
      {children}
      <section className="settings-rows">
        <Row label={t("deleteAccount")} hint={t("deleteAccountHint")}>
          <button className="text-button danger" onClick={() => setDeleting(true)}>
            {t("deleteAccount")}
          </button>
        </Row>
      </section>
      {deleting && (
        <ConfirmDialog
          title={t("deleteAccount")}
          text={t("deleteAccountHint")}
          word={user.id}
          action={t("deleteAccount")}
          onConfirm={async () => {
            await api("/app/profile/delete-account", { body: { confirm: user.id } });
            signOut();
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}

interface Duration {
  days: number;
  choices: number[];
  maxDays: number;
}

/** How long this device stays signed in without activity. */
export function SessionDuration() {
  const { t } = useUiSettings();
  const toast = useToast();
  const duration = useApi<Duration>("/app/session-duration");
  const [busy, setBusy] = useState(false);
  const d = duration.data;
  if (!d) return null;
  return (
    <section className="settings-rows">
      <Row label={t("sessionDuration")} hint={t("sessionDurationHint", { days: d.maxDays })}>
        <select
          value={d.days}
          disabled={busy}
          aria-label={t("sessionDuration")}
          onChange={async (e) => {
            setBusy(true);
            try {
              await api("/app/session-duration", { method: "PATCH", body: { days: Number(e.target.value) } });
              invalidate("/app/session-duration");
              duration.reload();
              toast(t("saved"));
            } catch (err) {
              toast((err as Error).message, "error");
            } finally {
              setBusy(false);
            }
          }}
        >
          {[...new Set([...d.choices, d.days])].sort((a, b) => a - b).map((n) => (
            <option key={n} value={n}>
              {t(n === 1 ? "sessionDay" : "sessionDays", { count: n })}
            </option>
          ))}
        </select>
      </Row>
    </section>
  );
}

/** "Chrome · Windows" from a user agent, roughly. */
export function describeAgent(ua: string): string {
  const browser = /edg\//i.test(ua) ? "Edge" : /firefox\//i.test(ua) ? "Firefox" : /chrome\//i.test(ua) ? "Chrome" : /safari\//i.test(ua) ? "Safari" : ua.split(" ")[0] || "?";
  const os = /windows/i.test(ua) ? "Windows" : /android/i.test(ua) ? "Android" : /iphone|ipad/i.test(ua) ? "iOS" : /mac os/i.test(ua) ? "macOS" : /linux/i.test(ua) ? "Linux" : "";
  return os ? `${browser} · ${os}` : browser;
}

/** Session length and the devices signed in. `provider`: the sign-in provider's name. `children`: the app's own rows. */
export function SecurityPage({ provider, children }: { provider?: string; children?: ReactNode }) {
  const { t, f } = useUiSettings();
  const sessions = useApi<Session[]>("/app/sessions");
  const reload = () => {
    invalidate("/app/sessions");
    sessions.reload();
  };

  return (
    <>
      <PageHeader title={t("security")} hint={t("securityHint", { name: provider ?? "SSO" })} />
      <SessionDuration />
      <section>
        <h3>{t("sessions")}</h3>
        <div className="settings-list">
          {(sessions.data ?? []).map((s) => (
            <div key={s.id} className="settings-list-row">
              <div className="settings-list-main">
                <span>
                  {describeAgent(s.userAgent)}
                  {s.current && <span className="badge good">{t("thisDevice")}</span>}
                </span>
                <span className="small muted">
                  {t("lastActiveAt", { when: f.relative(s.lastSeenAt) })} · {s.ip}
                </span>
              </div>
              {s.revocable && (
                <button
                  className="text-button"
                  onClick={async () => {
                    await api(`/app/sessions/${s.id}`, { method: "DELETE" });
                    reload();
                  }}
                >
                  {t("signOutDevice")}
                </button>
              )}
            </div>
          ))}
        </div>
        {(sessions.data ?? []).some((s) => !s.current && !s.revocable) && <p className="small muted">{t("sessionsProtected")}</p>}
        {(sessions.data ?? []).some((s) => s.revocable) && (
          <button
            className="text-button"
            style={{ marginTop: 10 }}
            onClick={async () => {
              await api("/app/sessions/revoke-others", { method: "POST" });
              reload();
            }}
          >
            {t("signOutOthers")}
          </button>
        )}
      </section>
      {children}
    </>
  );
}
