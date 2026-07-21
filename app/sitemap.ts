import type { MetadataRoute } from "next";
import { curatedPalettes } from "@/lib/palettes";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const date = new Date("2026-07-21");
  return [
    { url: origin, lastModified: date, changeFrequency: "monthly", priority: 1 },
    { url: `${origin}/explore`, lastModified: date, changeFrequency: "monthly", priority: .9 },
    { url: `${origin}/docs/mcp`, lastModified: date, changeFrequency: "monthly", priority: .7 },
    ...curatedPalettes.map((palette) => ({ url: `${origin}/palettes/${palette.slug}`, lastModified: date, changeFrequency: "monthly" as const, priority: .7 })),
  ];
}
