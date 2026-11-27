"use client";

import { useCallback, useEffect, useState } from "react";
import { workspaceRequest, WorkspaceClientError } from "@/lib/seller-workspace/client";
import { useSellerProfile } from "./SellerSessionBoundary";

/** Data only. This hook does not render or change any existing UI controls. */
export function useAdminApiResource<T>(operation: string, params: Record<string, string | number> = {}, enabled = true) {
  const actor = useSellerProfile()?.id ?? null;
  const key = JSON.stringify(params);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ actor: number; key: string; data?: T; error?: string; status: number } | null>(null);
  useEffect(() => {
    if (!enabled || !actor) return;
    const controller = new AbortController();
    const resourceKey = operation + key + attempt;
    workspaceRequest<T>(operation, JSON.parse(key), undefined, controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ actor, key: resourceKey, data, status: 200 });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ actor, key: resourceKey,
        error: error instanceof Error ? error.message : "The service could not be reached.",
        status: error instanceof WorkspaceClientError ? error.status : 0 });
    });
    return () => controller.abort();
  }, [operation, key, attempt, actor, enabled]);
  const current = enabled && result?.actor === actor && result.key === operation + key + attempt ? result : null;
  const refresh = useCallback(() => setAttempt(value => value + 1), []);
  return { data: current?.data ?? null, error: current?.error ?? "", status: current?.status ?? 0,
    loading: Boolean(enabled && actor && !current), refresh };
}
