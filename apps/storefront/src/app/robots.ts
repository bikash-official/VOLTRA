import { getSiteOrigin } from "@/lib/util/site"
import type { MetadataRoute } from "next"

export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = await getSiteOrigin()

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/admin/",
        "/checkout",
        "/checkout/",
        "/cart",
        "/cart/",
        "/*/checkout",
        "/*/checkout/",
        "/*/cart",
        "/*/cart/",
        "/*/account",
        "/*/order/",
        "/buy/",
      ],
    },
    sitemap: `${origin}/sitemap.xml`,
  }
}
