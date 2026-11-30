"use client";

import { useEffect, useRef, useState } from "react";
import { dataset, read } from "./api";
import type { components } from "./schema";

export async function readDataset<T>(ds: string, path: string, signal: AbortSignal): Promise<T> {
  const result = await read<T & { ds: string }>(dataset(ds) + "/" + path.replace(/^\//, ""), signal);
  if (result.ds !== ds) throw new Error("The returned records belong to a different snapshot.");
  return result;
}

type Loader<T> = (ds: string, signal: AbortSignal) => Promise<T>;
type Alias = "renewal-v1" | "consulting-v1";
type Result<T> = { loader: Loader<T>; alias: Alias; attempt: number; ds: string | null; data: T | null; error: string };

export function usePortalResource<T>(loader: Loader<T>, alias: Alias = "renewal-v1") {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const revision = useRef<{alias:Alias; ds:string} | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    async function load() {
      let ds = revision.current?.alias === alias ? revision.current.ds : null;
      if (!ds) {
        const url = alias === "renewal-v1" ? "/api/v1/snapshot" : "/api/v1/snapshot?alias=" + alias;
        const snapshot = await read<components["schemas"]["Snapshot"]>(url, signal);
        if (snapshot.alias !== alias || !/^[0-9a-f]{64}$/.test(snapshot.ds)) throw new Error("The portfolio snapshot could not be identified.");
        if (signal.aborted) return;
        ds = snapshot.ds;
        revision.current = {alias, ds};
      }
      const data = await loader(ds, signal);
      if (!signal.aborted) setResult({ loader, alias, attempt, ds, data, error: "" });
    }
    load().catch((reason: Error) => {
      if (!signal.aborted) setResult({ loader, alias, attempt, ds: null, data: null, error: reason.message });
    });
    return () => controller.abort();
  }, [loader, alias, attempt]);
  const current = result?.loader === loader && result.alias === alias && result.attempt === attempt ? result : null;
  return { ds: current?.ds ?? null, data: current?.data ?? null, error: current?.error ?? "",
    previousData: result?.alias === alias ? result.data : null,
    retry: () => {revision.current = null; setAttempt(value => value + 1);} };
}
