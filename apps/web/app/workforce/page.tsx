import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkforceDirectoryView } from "@/features/workforce/Directory";

export const metadata: Metadata = { title: "Workforce" };

export default function WorkforcePage() {
  return <main className="portal-page" id="portal-main" tabIndex={-1}>
    <h1>Workforce</h1>
    <Suspense fallback={<output>Loading the directory…</output>}>
      <WorkforceDirectoryView />
    </Suspense>
  </main>;
}
