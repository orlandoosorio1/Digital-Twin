import { ApplicationPage } from "@/features/portal/ApplicationPage";
import { notFound } from "next/navigation";

export const metadata = { title: "Application" };

export default async function Application({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let appId: string;
  try {
    appId = decodeURIComponent(id);
  } catch {
    notFound();
  }
  return <ApplicationPage key={appId} appId={appId} />;
}
