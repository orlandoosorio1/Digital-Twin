import { expect, it } from "vitest";
import { discoveryFiles, pageHead, siteOrigin } from "../../plugins/discovery";
import { metadata } from "../metadata";
import { routes } from "../prerender";

const site = "http://127.0.0.1:4191";

it("uses only a configured site origin, with the explicit setting first", () => {
  expect(siteOrigin()).toBe("");
  expect(siteOrigin(" ", "127.0.0.1:4191")).toBe("https://127.0.0.1:4191");
  expect(siteOrigin(site + "/", "127.0.0.1")).toBe(site);
  for (const value of ["/", site + "/path", site + "?a=3", site + "#section", "file:///", "https://user@127.0.0.1"]) {
    expect(() => siteOrigin(value)).toThrow();
  }
});

it("describes every fixed page and keeps individual employees and search outside the sitemap", () => {
  const paths = routes();
  const indexed = paths.filter((path) => metadata(path).indexable);
  expect(indexed).toHaveLength(99);
  expect(indexed).toEqual(paths.filter((path) => !path.startsWith("/people/") && path !== "/search"));
  expect(new Set(paths.map((path) => metadata(path).description)).size).toBe(paths.length);
  expect(metadata("/people/EMP-000006").description).toContain("María Elena García");
  // The employment end date is the first inactive day, even at the snapshot boundary.
  expect(metadata("/people/EMP-001028").description).toContain("former Senior Data Quality Consultant");
  expect(paths.filter((path) => path.startsWith("/people/") && metadata(path).description.includes(", former "))).toHaveLength(35);
  expect(metadata("/documents/ENG-003").description).toContain("Fairmont");
  expect(() => metadata("/people/EMP-999999")).toThrow("EMP-999999");
  const { robots, sitemap } = discoveryFiles(site, indexed);
  expect(robots).toContain(`Sitemap: ${site}/sitemap.xml`);
  expect(sitemap?.match(/<loc>/g)).toHaveLength(indexed.length);
  for (const path of indexed) expect(sitemap).toContain(`<loc>${site}${path}</loc>`);
  expect(sitemap).not.toMatch(/\/people\/|\/search|\/404/);
  const local = discoveryFiles("", indexed);
  expect(local.robots).not.toContain("Sitemap:");
  expect(local.sitemap).toBeUndefined();
});

it("escapes page content as data, even for quotes, HTML and replacement patterns", () => {
  const info = { title: "A & B <$&>", description: '"Testing" & <markup>', indexable: false };
  const template = "<head><title>Before</title></head>";
  const html = pageHead(template, site, "/people/EMP-000006", info);
  expect(html).toContain("<title>A &amp; B &lt;$&amp;&gt;</title>");
  expect(html).toContain('content="&quot;Testing&quot; &amp; &lt;markup&gt;"');
  expect(html).toContain(`rel="canonical" href="${site}/people/EMP-000006"`);
  expect(html).toContain('name="robots" content="noindex"');
  expect(pageHead(template, site, null, info)).not.toMatch(/canonical|og:url/);
  expect(discoveryFiles(site, ["/a&b"]).sitemap).toContain("/a&amp;b");
});
