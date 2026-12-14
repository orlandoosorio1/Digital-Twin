import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { contract, portrait } from "./contract";
import { directions, routes } from "./pages";
import { pages, p, titles } from "./content";
const all = routes();
const decode = (s: string) => s.replaceAll("&amp;", "&").replaceAll("&#x27;", "'").replaceAll("&quot;", '"');
for (const k of directions)
  for (const page of pages)
    it(k + " / " + page, () => {
      const html = decode(renderToStaticMarkup(all[k + "-" + page]!.body));
      expect(html).toContain("<h1>" + titles[page] + "</h1>");
      if (page === "person") expect(html).toContain(portrait(p.employeeId));
      const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
      expect(contract(page).filter((x) => !text.includes(x))).toEqual([]);
    });
