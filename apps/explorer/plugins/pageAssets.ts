import { gzipSync } from "node:zlib";
import { normalizePath, type Rolldown } from "vite";

type Chunk = Pick<Rolldown.OutputChunk, "type" | "fileName" | "imports" | "isEntry" | "code"> & {
  modules: Record<string, unknown>;
};
type Size = { raw: number; gzip: number };

// Sum unique files per visit. Keep separate limits for accounts, the
// landing page and all other views. See README for the measured baseline.
export function checkScriptSize(view: string, accounts: boolean, bytes: Size) {
  const limit = accounts ? { raw: 980_000, gzip: 200_000 }
    : view === "Overview" ? { raw: 595_000, gzip: 158_000 }
    : { raw: 600_000, gzip: 158_000 };
  if (bytes.raw > limit.raw || bytes.gzip > limit.gzip) {
    throw new Error(
      `${view} needs ${bytes.raw} B raw and ${bytes.gzip} B gzip. Limits are ${limit.raw} and ${limit.gzip} B.`,
    );
  }
}

/** Use emitted dependencies, including transitive shared chunks. Only follow
 * static imports here. Each dynamic page and the access table opt in separately. */
export function pageAssets(bundle: Record<string, Chunk | { type: "asset" }>) {
  const chunks = new Map<string, Chunk>();
  const files = new Map<string, string>();
  const sizes = new Map<string, Size>();
  const initial = new Set<string>();

  for (const chunk of Object.values(bundle)) {
    if (chunk.type !== "chunk") continue;
    chunks.set(chunk.fileName, chunk);
    sizes.set(chunk.fileName, {
      raw: Buffer.byteLength(chunk.code),
      gzip: gzipSync(chunk.code, { level: 9 }).length,
    });
    for (const key of Object.keys(chunk.modules)) {
      const id = normalizePath(key);
      const page = id.match(/\/src\/pages\/([^/]+)\.tsx$/)?.[1];
      if (page) files.set(page, chunk.fileName);
      if (id.endsWith("/system_access.csv?raw")) files.set("access", chunk.fileName);
    }
  }

  function include(file: string, target: Set<string>) {
    if (target.has(file)) return;
    const chunk = chunks.get(file);
    if (!chunk) throw new Error(`Unresolved script ${file}.`);
    target.add(file);
    for (const dependency of chunk.imports) include(dependency, target);
  }
  for (const chunk of chunks.values()) if (chunk.isEntry) include(chunk.fileName, initial);

  if (!initial.size) throw new Error("No client entry script.");

  function required(name: string) {
    const file = files.get(name);
    if (!file) throw new Error(`Missing client chunk for ${name}.`);
    return file;
  }

  return (view: string | undefined, accounts: boolean) => {
    const scripts = new Set(initial);
    if (view) include(required(view), scripts);
    if (accounts) include(required("access"), scripts);
    if (!accounts && scripts.has(required("access"))) throw new Error(`Unexpected account data for ${view}.`);
    let raw = 0;
    let gzip = 0;
    for (const file of scripts) {
      const size = sizes.get(file)!;
      raw += size.raw;
      gzip += size.gzip;
    }
    if (view) checkScriptSize(view, accounts, { raw, gzip });
    return { raw, gzip, preloads: [...scripts].filter((file) => !initial.has(file)) };
  };
}
