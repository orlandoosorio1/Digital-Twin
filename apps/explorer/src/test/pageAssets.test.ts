import { gzipSync } from "node:zlib";
import { expect, it } from "vitest";
import { checkScriptSize, pageAssets } from "../../plugins/pageAssets";

it("checks raw and compressed totals independently and reserves account capacity for records", () => {
  expect(() => checkScriptSize("Overview", false, { raw: 1_057_118, gzip: 1 })).toThrow(/Overview/);
  expect(() => checkScriptSize("Overview", false, { raw: 1, gzip: 222_677 })).toThrow(/Overview/);
  const record = { raw: 900_000, gzip: 180_000 };
  expect(() => checkScriptSize("Person", true, record)).not.toThrow();
  expect(() => checkScriptSize("People", false, record)).toThrow(/People/);
});

function chunk(fileName: string, id: string, imports: string[] = []) {
  return {
    type: "chunk" as const,
    fileName,
    isEntry: fileName === "entry",
    code: "export default " + JSON.stringify(fileName),
    modules: { [id]: {} },
    imports,
  };
}

const bundle = {
  entry: chunk("entry", "/src/main.tsx", ["common"]),
  common: chunk("common", "/src/data/model.ts"),
  home: chunk("home", "/src/pages/Overview.tsx", ["common", "drawing"]),
  drawing: chunk("drawing", "/src/components/EmployeeField.tsx", ["math", "common"]),
  math: chunk("math", "/src/geometry/globe.ts"),
  access: chunk("access", "/snapshot/system_access.csv?raw"),
};

it("counts every dependency once, including transitive imports, without preloading other views", () => {
  const plan = pageAssets(bundle);
  const home = plan("Overview", false);
  const sources = [bundle.entry, bundle.common, bundle.home, bundle.drawing, bundle.math];
  expect(home.preloads).toEqual(["home", "drawing", "math"]);
  expect(home.raw).toBe(sources.reduce((sum, file) => sum + Buffer.byteLength(file.code), 0));
  expect(home.gzip).toBe(sources.reduce((sum, file) => sum + gzipSync(file.code, { level: 9 }).length, 0));
  expect(plan("Overview", true).preloads).toEqual([...home.preloads, "access"]);
  expect(() => plan("Missing", false)).toThrow(/Missing/);
});

it("fails if account data leaks into the initial graph or the sum exceeds the limit", () => {
  expect(() => pageAssets({ ...bundle, entry: { ...bundle.entry, isEntry: false } })).toThrow(/No client entry/);
  expect(() => pageAssets({ ...bundle, entry: chunk("entry", "/src/main.tsx", ["absent"]) })).toThrow(/absent/);
  const leak = pageAssets({ ...bundle, entry: { ...bundle.entry, imports: ["access"] } });
  expect(() => leak("Overview", false)).toThrow(/Unexpected account data/);
  const large = pageAssets({
    ...bundle,
    entry: { ...bundle.entry, code: "x".repeat(350_000) },
    math: { ...bundle.math, code: "y".repeat(350_000) },
  });
  expect(() => large("Overview", false)).toThrow(/Overview needs/);
});
