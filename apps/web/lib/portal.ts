"use client";

import { useEffect, useState } from "react";
import { dataset, read } from "./api";
import type { components } from "./schema";

export async function readDataset<T>(ds: string, path: string, signal: AbortSignal): Promise<T> {
  const result = await read<T & { ds: string }>(dataset(ds) + "/" + path.replace(/^\//, ""), signal);
  if (result.ds !== ds) throw new Error("The returned records belong to a different snapshot.");
  return result;
}

type Loader<T> = (ds: string, signal: AbortSignal) => Promise<T>;
type Result<T> = { loader: Loader<T>; attempt: number; ds: string | null; data: T | null; error: string };

export function usePortalResource<T>(loader: Loader<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    async function load() {
      const { ds } = await read<components["schemas"]["Snapshot"]>("/api/v1/snapshot", signal);
      if (!/^[0-9a-f]{64}$/.test(ds)) throw new Error("The portfolio snapshot could not be identified.");
      const data = await loader(ds, signal);
      if (!signal.aborted) setResult({ loader, attempt, ds, data, error: "" });
    }
    load().catch((reason: Error) => {
      if (!signal.aborted) setResult({ loader, attempt, ds: null, data: null, error: reason.message });
    });
    return () => controller.abort();
  }, [loader, attempt]);
  const current = result?.loader === loader && result.attempt === attempt ? result : null;
  return { ds: current?.ds ?? null, data: current?.data ?? null, error: current?.error ?? "",
    retry: () => setAttempt(value => value + 1) };
}
