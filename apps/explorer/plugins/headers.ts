import { createHash } from "node:crypto";
import type { ServerResponse } from "node:http";
import hosting from "../vercel.json" with { type: "json" };

// The source expressions used here are also regular expressions. Keep these
// local checks paired with a real host check when changing the routing rules.
const rules = hosting.headers.map(({ source, headers }) => ({
  pattern: new RegExp("^" + source + "$"),
  headers,
}));

export function applyHeaders(response: ServerResponse, path: string) {
  for (const { pattern, headers } of rules) {
    if (pattern.test(path)) {
      for (const { key, value } of headers) response.setHeader(key, value);
    }
  }
}

/** The arrival gate is the only inline script. Hash the exact built text
 * after the HTML parser's newline normalization, including indentation. */
export function checkArrivalScript(html: string) {
  const inline = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes]) => !/\ssrc\s*=/i.test(attributes!));
  if (inline.length !== 1) throw new Error("Expected one inline arrival script.");
  const text = inline[0]![2]!.replace(/\r\n?/g, "\n");
  const hash = createHash("sha256").update(text).digest("base64");
  const policy = hosting.headers.flatMap(({ headers }) => headers)
    .find(({ key }) => key.startsWith("Content-Security-Policy"));
  const expected = `script-src 'self' 'sha256-${hash}'`;
  if (!policy?.value.split(/;\s*/).includes(expected)) {
    throw new Error(`Review the arrival script and its vercel.json policy. Expected ${expected}.`);
  }
}
