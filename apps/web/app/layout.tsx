import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource/ibm-plex-mono/500.css";
import "./globals.css";
import { PortalNavigation } from "@/features/portal/PortalNavigation";

export const metadata: Metadata = {
  title: { default: "Portfolio | Enterprise Twin", template: "%s | Enterprise Twin" },
  description: "Explore the people, applications and source records behind software decisions.",
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><PortalNavigation />{children}</body></html>;
}
