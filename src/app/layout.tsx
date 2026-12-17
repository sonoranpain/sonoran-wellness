import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { en } from "@/i18n/en";
import { indexSite, metadataBase } from "@/lib/site";
import "./globals.css";
import "@/styles/header.css";
import "@/styles/footer.css";
import "@/styles/button.css";
import "@/styles/first-light.css";
import "@/styles/stem-cell-therapy.css";
import "@/styles/physician-profile.css";
import "@/styles/patient-pages.css";

export const metadata: Metadata = {
  metadataBase,
  robots: { index: indexSite, follow: indexSite },
  title: { default: en.siteName, template: `%s | ${en.siteName}` },
  description: en.home.description,
};

export const viewport: Viewport = { themeColor: "#FDF7F2" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
