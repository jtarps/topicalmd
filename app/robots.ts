import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/studio/", "/api/", "/admin/", "/cart", "/order/"],
    },
    sitemap: "https://topicalmd.com/sitemap.xml",
  }
}
