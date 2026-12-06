import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://bioprocess-digital-twin.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "bioreactor", "kinetics", "oxygen", "fedbatch", "optimization", "anomaly", "sensitivity", "methods"];
  return routes.map((route) => ({
    url: `${base}/${route}`,
    lastModified: new Date("2026-12-06"),
    changeFrequency: "monthly",
    priority: route === "" ? 1 : 0.8,
  }));
}
