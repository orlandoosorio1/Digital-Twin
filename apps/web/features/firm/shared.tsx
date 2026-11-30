"use client";

import { useCallback } from "react";
import Link from "next/link";
import { SourceButton } from "@/app/portal-controls";
import { readDataset, usePortalResource } from "@/lib/portal";
import type { components } from "@/lib/schema";
import "./firm.css";

export type Model = components["schemas"];
export type Workflow = Model["FirmJourney"]["kind"];
export const peopleHref = "/firm/people";
export const personHref = (id: string) => peopleHref + "/" + encodeURIComponent(id);
export const appHref = (id: string) => "/firm/applications/" + encodeURIComponent(id);
export const workflowHref = (kind: Workflow) => "/firm/journeys/" + kind;
export const workflowNames = { onboarding: "Onboard a consultant", billing: "Trace a disputed invoice" };
export const dateText = (s: string) => new Intl.DateTimeFormat("en-US", {dateStyle:"medium",timeZone:"UTC"}).format(new Date(s));
export const roleText = (s: string) => s === "sso-user" ? "Single sign-on user" : (s[0]?.toUpperCase() ?? "") + s.slice(1).replaceAll("-", " ");

export function useFirm<T extends {ds: string}>(path: string, identity?: { key: keyof T; value: string | number }) {
  const key = identity?.key;
  const expected = identity?.value;
  const load = useCallback(async (ds: string, signal: AbortSignal) => {
    const result = await readDataset<T>(ds, "firm" + path, signal);
    if (key && result[key] !== expected) throw new Error("The returned record differs from the one requested.");
    return result;
  }, [path, key, expected]);
  return usePortalResource(load, "consulting-v1");
}

export function Sources({ds, ids, fact, label}: {ds: string; ids: string[]; fact?: string; label: string}) {
  return <>{ids.map((id,i) => <SourceButton ds={ds} key={id} evidenceId={id} factId={fact}>
    {id.startsWith("ev:sow:") ? "Signed statement of work" : label}{ids.length > 1 && !id.startsWith("ev:sow:") && i > 0 ? " " + (i+1) : ""}
  </SourceButton>)}</>;
}

export function Back({href="/", children="Portfolio"}: {href?: string; children?: React.ReactNode}) {
  return <Link className="portal-back" href={href} prefetch={false}>← {children}</Link>;
}
export function PersonLink({id, children}: {id:string; children: React.ReactNode}) {
  return <Link href={personHref(id)} prefetch={false}>{children}</Link>;
}
export function AppLink({id, children}: {id:string; children: React.ReactNode}) {
  return <Link href={appHref(id)} prefetch={false}>{children}</Link>;
}
