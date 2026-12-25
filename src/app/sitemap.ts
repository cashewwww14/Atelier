import type { MetadataRoute } from "next";
import { HUB } from "@/data/hub";
import { projects } from "@/data/projects";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", ...HUB.map((place) => place.href), "/resume"];
  // The one that lives at its own address has no page here.
  const work = projects.filter((p) => !p.externalUrl).map((p) => `/work/${p.id}`);
  return [...pages, ...work].map((path) => ({ url: new URL(path, SITE_URL).href }));
}
