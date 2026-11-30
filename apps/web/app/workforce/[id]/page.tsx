import type { Metadata } from "next";
import { Suspense } from "react";
import { PersonProfile } from "@/features/workforce/Profile";

export const metadata: Metadata = { title: "Person profile" };

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <main className="portal-page" id="portal-main" tabIndex={-1}>
    <Suspense fallback={<output>Loading the person’s profile…</output>}>
      <PersonProfile personId={id} />
    </Suspense>
  </main>;
}
