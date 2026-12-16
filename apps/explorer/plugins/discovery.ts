/** All URLs in a release share a single public origin. Never infer it from
 * a request or the current preview deployment. */
export function siteOrigin(explicit?: string, productionDomain?: string) {
  const host = productionDomain?.trim();
  const candidate = explicit?.trim() || (host ? `https://${host}` : "");
  if (!candidate) return "";
  const url = new URL(candidate);
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username || url.password || url.pathname !== "/" || url.search || url.hash
  ) throw new Error("Set SITE_URL to the public origin, without a path, credentials, query or fragment.");
  return url.origin;
}

const escape = (value: string) => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#39;");

interface PageInfo {
  title: string;
  description: string;
  indexable: boolean;
}

/** Use the fixed page's own address for previews, including deep links.
 * The 404 has no canonical URL. Without an origin a local build stays portable. */
export function pageHead(shell: string, origin: string, path: string | null, info: PageInfo) {
  const title = escape(info.title);
  const description = escape(info.description);
  const canonical = origin && path ? escape(origin + path) : "";
  const socialTitle = path === "/" ? "Osorio Consulting Group · A digital twin of a 1,000-person consulting firm" : title;
  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta property="og:title" content="${socialTitle}" />`,
    `<meta property="og:description" content="${description}" />`,
  ];
  if (!info.indexable) tags.push('<meta name="robots" content="noindex" />');
  if (canonical) {
    tags.push(`<link rel="canonical" href="${canonical}" />`);
    tags.push(`<meta property="og:url" content="${canonical}" />`);
  }
  // The image must immediately precede its type, dimensions and alt text.
  tags.push(`<meta property="og:image" content="${escape(origin)}/og-image.png" />`);
  return shell.replace(/<title>[^<]*<\/title>/, () => tags.join("\n    "));
}

export function discoveryFiles(origin: string, paths: readonly string[]) {
  const robots = "User-agent: *\nAllow: /\n";
  if (!origin) return { robots };
  const urls = paths.map((path) => `  <url><loc>${escape(origin + path)}</loc></url>`);
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
  return { robots: robots + `Sitemap: ${origin}/sitemap.xml\n`, sitemap };
}
