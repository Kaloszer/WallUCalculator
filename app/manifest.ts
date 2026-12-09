import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wall U-Value Calculator",
    short_name: "WallU",
    description: "Calculate wall U-values per ISO 6946 and check for interstitial condensation per ISO 13788.",
    start_url: "/WallUCalculator/",
    scope: "/WallUCalculator/",
    display: "standalone",
    background_color: "#0b1020",
    theme_color: "#0b1020",
    icons: [
      { src: "/WallUCalculator/icon", sizes: "192x192", type: "image/png" },
      { src: "/WallUCalculator/icon", sizes: "512x512", type: "image/png" },
    ],
  };
}
