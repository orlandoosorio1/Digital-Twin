"use client";

import { useState, type ReactNode } from "react";
import { EvidenceDrawer } from "@/features/evidence/EvidenceDrawer";

export function ResourceStatus({error, retry}: {error: string; retry: () => void}) {
  return error ? <div className="portal-panel" role="alert"><p>{error}</p>
    <button type="button" onClick={retry}>Try again</button></div> : <output>Loading portfolio records…</output>;
}

export function SourceButton({ds, evidenceId, factId, children}: {ds: string; evidenceId: string; factId?: string; children: ReactNode}) {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  return <><button type="button" className="text-action" onClick={event => setTrigger(event.currentTarget)}>{children}</button>
    {trigger && <EvidenceDrawer ds={ds} target={{evidenceId, factId}} trigger={trigger} onClose={() => setTrigger(null)} />}</>;
}
