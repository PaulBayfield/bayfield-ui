// The signed-out screen: the identity provider's button (Authentik) and, on localhost only, the
// development sign-in. There are no app passwords.

import { useEffect, useState } from "react";
import { api, type AuthConfig } from "../lib/api.ts";
import { useUiSettings } from "../lib/settings.tsx";
import { Spinner } from "./common.tsx";

export function SignIn({ appName, tagline, logo = "/favicon.svg", error: initialError, onSignedIn }: {
  appName: string;
  tagline?: string;
  logo?: string;
  error?: string | null;
  onSignedIn: () => void;
}) {
  const { t } = useUiSettings();
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [error, setError] = useState<string | null>(initialError ?? null);

  useEffect(() => {
    api<AuthConfig>("/auth/config").then(setConfig, (e: Error) => setError(e.message));
  }, []);

  return (
    <div className="signin">
      <div className="signin-card">
        <img className="signin-logo" src={logo} alt="" />
        <h1>{appName}</h1>
        {tagline && <p className="muted">{tagline}</p>}
        {!config ? (
          !error && <Spinner />
        ) : (
          <>
            {config.oidc && (
              <a className="primary-button large" href="/api/auth/oidc/start">
                {t("signInWith", { name: config.oidc.name })}
              </a>
            )}
            {config.dev && (
              <button
                className="text-button large"
                onClick={() => {
                  setError(null);
                  api("/auth/dev-login", { method: "POST" }).then(onSignedIn, (e: Error) => setError(e.message));
                }}
              >
                {t("devSignIn")}
              </button>
            )}
          </>
        )}
        {error && <p className="error-text">{error}</p>}
      </div>
    </div>
  );
}
