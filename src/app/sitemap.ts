import type { MetadataRoute } from "next";
import { absoluteUrl, indexPage, pages } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.keys(pages).filter(indexPage).map(path => ({ url: absoluteUrl(path) }));
}
