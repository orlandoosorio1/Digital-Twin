import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { distances } from "./palette.mjs";

const source = (path) => readFileSync(new URL("../explorer/src/" + path, import.meta.url), "utf8");
const rows = Array.from(source("data/departmentColors.ts").matchAll(/strong: "(#\w+)", light: "(#\w+)"/g)).slice(0, 6);
assert.equal(rows.length, 6);
const ways = Array.from(
    source("foundation.css").matchAll(
        /--surface: (#\w+);\s+--ink: (#\w+);\s+--field: (#\w+);\s+--accent: (#\w+);\s+--signal: (#\w+);/g,
    ),
);
assert.equal(ways.length, 3);
function luminance(hex) {
    return hex
        .slice(1)
        .match(/../g)
        .reduce((sum, pair, i) => {
            const x = parseInt(pair, 16) / 255;
            return sum + [0.2126, 0.7152, 0.0722][i] * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
        }, 0);
}
function contrast(a, b) {
    const ratio = (luminance(a) + 0.05) / (luminance(b) + 0.05);
    return Math.max(ratio, 1 / ratio);
}
for (const index of [1, 2]) {
    const colors = rows.map((row) => row[index]);
    const pairs = distances(colors);
    console.table(pairs);
    const separation = Math.min(
        ...ways.flatMap((w) => colors.flatMap((c) => [w[4], w[5]].map((a) => distances([a, c])[0].min))),
    );
    console.log("Accent separation", separation);
    for (const [, support, ink, field, accent, signal] of ways) {
        const marks = Math.min(...colors.map((c) => contrast(c, index === 1 ? "#ffffff" : field)));
        const text = Math.min(
            contrast(ink, support),
            contrast(accent, support),
            contrast("#ffffff", field),
            contrast(signal, field),
        );
        console.log(field, { marks, text });
        assert(marks >= 3 && text >= 4.5);
    }
    assert(separation >= 0.09 && pairs.every((p) => p.min >= 0.06));
}
