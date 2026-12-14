import { listCollections } from "@/lib/data/collections"
import {
  getStoreCountdown,
  getStoreMerchandisingHome,
} from "@/lib/data/merchandising"
import { listProducts } from "@/lib/data/products"
import { getRegion, listRegions } from "@/lib/data/regions"
import { DEAL_COLLECTION_HANDLES } from "@/lib/util/collections"
import {
  buildBreadcrumbStructuredData,
  toJsonLd,
} from "@/lib/util/product-structured-data"
import { getSiteOrigin } from "@/lib/util/site"
import DealsTemplate from "@/modules/deals/templates"
import { HttpTypes } from "@medusajs/types"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const dynamic = "force-dynamic"

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const origin = await getSiteOrigin()
  const title = "Deals & More | Australia"
  const description =
    "Explore CoreWave Flash Deals, Combo Deals (Use Code: COMBO), Bundle Deals, Open Box, Refurbished, New Arrivals, Specials, and Clearance hardware in AUD."

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: `${origin}/${countryCode}/deals`,
    },
  }
}

export default async function DealsPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params

  const [region, regions, collectionsRes, merchandisingHome, countdown, origin] =
    await Promise.all([
      getRegion(countryCode).catch(() => null),
      listRegions().catch(() => [] as HttpTypes.StoreRegion[]),
      listCollections({ limit: "100", fields: "*products" }).catch(() => ({
        collections: [] as HttpTypes.StoreCollection[],
        count: 0,
      })),
      getStoreMerchandisingHome().catch(() => null),
      getStoreCountdown().catch(() => null),
      getSiteOrigin(),
    ])

  if (!region && regions.length > 0) {
    return notFound()
  }

  const collections = collectionsRes.collections ?? []
  const dealHandleSet = new Set<string>(DEAL_COLLECTION_HANDLES)
  const dealCollectionIds = collections
    .filter((c) => c.handle && dealHandleSet.has(c.handle))
    .map((c) => c.id)

  let dealProducts: HttpTypes.StoreProduct[] = []

  if (region && dealCollectionIds.length > 0) {
    const res = await listProducts({
      countryCode,
      queryParams: {
        collection_id: dealCollectionIds,
        limit: 12,
      },
    }).catch(() => ({ response: { products: [] as HttpTypes.StoreProduct[] } }))
    dealProducts = res.response.products
  } else if (region) {
    const res = await listProducts({
      countryCode,
      queryParams: { limit: 8 },
    }).catch(() => ({ response: { products: [] as HttpTypes.StoreProduct[] } }))
    dealProducts = res.response.products
  }

  const breadcrumbJsonLd = buildBreadcrumbStructuredData([
    { name: "Home", url: `${origin}/${countryCode}` },
    { name: "Deals & Promotions", url: `${origin}/${countryCode}/deals` },
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(breadcrumbJsonLd) }}
      />
      <DealsTemplate
        collections={collections}
        dealProducts={dealProducts}
        region={region}
        campaigns={merchandisingHome?.campaigns ?? []}
        bundles={merchandisingHome?.bundles ?? []}
        countdown={countdown}
      />
    </>
  )
}
