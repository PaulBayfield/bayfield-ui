// Who is signed in: GET /auth/me, kept up to date. While the server can't be reached (or restarts)
// it keeps trying; only an answer from the server (4xx) means signed out.

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, SIGNED_OUT_EVENT, type ShellUser } from "./api.ts";
import { invalidate } from "./hooks.ts";

export function useAuth<Me extends ShellUser>(options: {
  /** The server can't be reached (a desktop app's server gone): instead of trying again. */
  onUnreachable?: () => void;
  /** A 401 (session ended, a desktop app's key deleted): instead of showing the sign-in. */
  onSignedOut?: () => void;
} = {}) {
  const { onUnreachable, onSignedOut: signedOut } = options;
  /** undefined: still asking; null: signed out. */
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  // Set by the server when single sign-on fails (it redirects back with ?signin_error=…).
  const [signinError] = useState(() => new URLSearchParams(location.search).get("signin_error"));

  const reload = useCallback(() => {
    api<Me>("/auth/me").then(setMe, (e) => {
      if (e instanceof ApiError && e.status === 0 && onUnreachable) onUnreachable();
      else if (e instanceof ApiError && e.status >= 400 && e.status < 500) setMe(null);
      else window.setTimeout(reload, 3000);
    });
  }, [onUnreachable]);

  useEffect(() => reload(), [reload]);

  useEffect(() => {
    if (!signinError) return;
    const url = new URL(location.href);
    url.searchParams.delete("signin_error");
    history.replaceState(history.state, "", url);
  }, [signinError]);

  // Any API call answering 401 means the session ended (expired, signed out elsewhere).
  useEffect(() => {
    const onSignedOut = () => (signedOut ? signedOut() : setMe(null));
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
  }, [signedOut]);

  const signOut = useCallback(() => {
    void api("/auth/logout", { method: "POST" }).finally(() => {
      invalidate();
      setMe(null);
    });
  }, []);

  return { me, setMe: setMe as (me: Me) => void, reload, signOut, signinError };
}
