import type { Metadata } from "next";
import { OutageScreen } from "@/features/impact/OutageScreen";

export const metadata: Metadata = {
  title: "Meridian Meet outage",
  description: "Explore which people and business activities rely on Meridian Meet for live hosting.",
};

export default async function OutagePage({ searchParams }: {
  searchParams: Promise<{ on?: string | string[] }>;
}) {
  const { on = "2027-04-01" } = await searchParams;
  const date = typeof on === "string" ? on : "";
  return <OutageScreen key={date} on={date} />;
}
