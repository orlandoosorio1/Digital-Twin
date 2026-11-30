"use client";

import { useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";

const changed = "workforce-filter-change";
function subscribe(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener("popstate", notify);
  return () => {window.removeEventListener(changed, notify); window.removeEventListener("popstate", notify);};
}
export function useDirectoryQuery() {
  const params = useSearchParams();
  return useSyncExternalStore(subscribe, () => window.location.search.slice(1), () => params.toString());
}
export function setDirectoryFields(fields: Record<string,string>) {
  const url = new URL(window.location.href);
  url.hash = "";
  for (const [key,value] of Object.entries(fields)) {
    if (value) url.searchParams.set(key,value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null,"",url);
  window.dispatchEvent(new Event(changed));
}
export function rememberPerson(id:string) {
  const url = new URL(window.location.href);
  url.hash = "person-" + id;
  window.history.replaceState(null,"",url);
}
