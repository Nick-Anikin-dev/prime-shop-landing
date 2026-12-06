import type { MetadataRoute } from "next";
import { absoluteUrl, getPosts } from "@/lib/blog";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getPosts().filter((p) => !p.draft);
  const lastPost = posts.map((p) => p.updatedDate ?? p.pubDate).sort().pop();

  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    ...(posts.length
      ? [{ url: absoluteUrl("/blog"), lastModified: lastPost, changeFrequency: "weekly" as const, priority: 0.7 }]
      : []),
    ...posts.map((p) => ({
      url: absoluteUrl(`/blog/${p.slug}`),
      lastModified: p.updatedDate ?? p.pubDate,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/offer"), changeFrequency: "yearly", priority: 0.3 },
  ];
}
