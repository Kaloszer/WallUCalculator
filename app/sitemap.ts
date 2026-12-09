import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const BASE_URL = "https://kaloszer.github.io/WallUCalculator";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${BASE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${BASE_URL}/calculator/`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/houseSamplePage/`, changeFrequency: "monthly", priority: 0.6 },
  ];
}
