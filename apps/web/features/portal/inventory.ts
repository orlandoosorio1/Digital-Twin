import type { Portfolio } from "@/lib/api";
import { readDataset } from "@/lib/portal";
import type { components } from "@/lib/schema";

export async function loadInventory(ds: string, signal: AbortSignal) {
  const [portfolio, directory] = await Promise.all([
    readDataset<Portfolio>(ds, "/portfolio", signal),
    readDataset<components["schemas"]["WorkforceDirectory"]>(ds, "/people", signal),
  ]);
  return { portfolio, people: directory.people };
}

export const applicationHref = (id: string) => `/applications/${encodeURIComponent(id)}`;
