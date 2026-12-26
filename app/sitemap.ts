import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { TOOLS } from "@/lib/tools/registry";

const pages = [
  { path: "", priority: 1, changeFrequency: "weekly" as const },
  { path: "/editor", priority: 0.95, changeFrequency: "weekly" as const },
  { path: "/features", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/guides", priority: 0.85, changeFrequency: "weekly" as const },
  {
    path: "/guides/free-online-photo-editor-with-layers",
    priority: 0.8,
    changeFrequency: "monthly" as const,
  },
  {
    path: "/guides/add-text-to-photo-online",
    priority: 0.8,
    changeFrequency: "monthly" as const,
  },
  {
    path: "/guides/adjust-photo-levels-like-photoshop",
    priority: 0.8,
    changeFrequency: "monthly" as const,
  },
  { path: "/tools", priority: 0.9, changeFrequency: "weekly" as const },
  ...TOOLS.map((t) => ({
    path: `/tools/${t.slug}`,
    priority: 0.85,
    changeFrequency: "monthly" as const,
  })),
  { path: "/about", priority: 0.5, changeFrequency: "yearly" as const },
  { path: "/privacy", priority: 0.5, changeFrequency: "yearly" as const },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly" as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url.replace(/\/$/, "");
  const now = new Date();
  return pages.map((p) => ({
    url: `${base}${p.path}`,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
