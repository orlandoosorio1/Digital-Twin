import { openSync } from "fontkit";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const cuts = {
  archivo: [400, 600, "400-italic"],
  alegreya: [400, 600, "400-italic"],
  "alegreya-sc": [400],
  "source-sans-3": [400, 600, "400-italic"],
  "barlow-condensed": [600, 700],
};
for (const [family, styles] of Object.entries(cuts)) {
  const dir = "node_modules/@fontsource/" + family + "/";
  const metadata = JSON.parse(readFileSync(dir + "metadata.json", "utf8"));
  assert.equal(metadata.license.type, "OFL-1.1");
  for (const style of styles) {
    const suffix = typeof style === "number" ? style + "-normal" : style;
    const face = openSync(dir + "files/" + family + "-latin-" + suffix + ".woff2");
    if (typeof style === "number") {
      const figures = face.layout("0123456789", ["lnum", "tnum"]);
      assert.equal(new Set(figures.positions.map((p) => p.xAdvance)).size, 1);
      if (family === "alegreya") {
        assert.ok(face.availableFeatures.includes("lnum") && face.availableFeatures.includes("tnum"));
        assert.ok(face.layout("3").glyphs[0].bbox.minY < -80);
      }
      if (family === "alegreya-sc") {
        const [a, A] = face.layout("aA").glyphs;
        assert.ok(a.bbox.maxY < A.bbox.maxY && a.bbox.maxY > 500);
      }
    }
    console.log(face.fullName, suffix);
  }
}
