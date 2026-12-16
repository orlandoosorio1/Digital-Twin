// Only these campaign tags have been verified to leave every view unchanged.
// Keep unknown parameters on the fresh-render path until their meaning is known.
const campaignTags = new Set(["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]);

export function canAdopt(renderedPath: string | undefined, path: string, search: string) {
  if (renderedPath !== path) return false;
  if (!search) return true;
  const params = new URLSearchParams(search);
  return params.size > 0 && [...params.keys()].every((name) => campaignTags.has(name));
}
