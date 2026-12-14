// Whether a newer release of the app is out. The server asks GitHub and caches the answer
// (server/src/updates.ts in every app): GET /api/app/updates.

import { useCallback, useState } from "react";
import { api, type UpdateStatus } from "./api.ts";
import { invalidate, useApi } from "./hooks.ts";

const PATH = "/app/updates";

/** `enabled` false: the app checks for updates its own way (a desktop app's installer). */
export function useUpdateCheck(enabled = true) {
  const loaded = useApi<UpdateStatus>(enabled ? PATH : null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  /** Asks GitHub again, skipping the server's cache. */
  const check = useCallback(async () => {
    setChecking(true);
    setCheckError(null);
    try {
      await api<UpdateStatus>(`${PATH}?refresh=1`);
      invalidate(PATH);
      loaded.reload();
    } catch (e) {
      setCheckError((e as Error).message);
    } finally {
      setChecking(false);
    }
  }, [loaded.reload]);

  const status = loaded.data;
  return {
    status,
    checking: checking || (loaded.loading && !status),
    error: checkError ?? status?.error ?? loaded.error,
    check,
  };
}

export type UpdateCheck = ReturnType<typeof useUpdateCheck>;
