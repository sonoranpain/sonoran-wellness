import "server-only";
import type { Metadata } from "next";
import { en } from "@/i18n/en";
import { httpsUrl, privacyNotice } from "@/lib/intake-config";

const configured = httpsUrl(process.env.SITE_URL);
export const siteOrigin = configured ? new URL(configured).origin : undefined;
export const metadataBase = new URL(siteOrigin ?? "http://localhost:3000");
export const indexSite = Boolean(siteOrigin) && process.env.NODE_ENV === "production" &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production");

export const pages = {
  "/": en.home,
  "/stem-cell-therapy": en.service,
  "/regenerative-medicine": en.regenerative,
  "/dr-ruchir-gupta": en.profile,
  "/patient-guide": en.guide,
  "/request-a-consultation": en.consultationPage,
  "/privacy": en.privacyPage,
};

export type PagePath = keyof typeof pages;
export const absoluteUrl = (path: string) => new URL(path, metadataBase).href;

export function indexPage(path: string) {
  return indexSite && (path !== "/privacy" || privacyNotice().published);
}

export function pageMetadata(path: PagePath): Metadata {
  const copy = pages[path];
  const title = `${copy.title} | ${en.siteName}`;
  const image = { url: absoluteUrl("/images/sonoran-share.png"), width: 1200, height: 630, alt: en.siteName + " in North Phoenix, Arizona" };
  return {
    title: path === "/" ? { absolute: title } : copy.title,
    description: copy.description,
    alternates: { canonical: absoluteUrl(path) },
    robots: { index: indexPage(path), follow: indexSite },
    openGraph: { type: "website", locale: "en_US", title, description: copy.description, url: absoluteUrl(path), siteName: en.siteName, images: [image] },
    twitter: { card: "summary_large_image", title, description: copy.description, images: [image] },
  };
}
