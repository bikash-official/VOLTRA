import { getRegion } from "@/lib/data/regions"
import { fetchInitialStoreSearch } from "@/lib/data/search"
import {
  buildBreadcrumbStructuredData,
  toJsonLd,
} from "@/lib/util/product-structured-data"
import { getSiteOrigin } from "@/lib/util/site"
import SearchStoreTemplate from "@/modules/store/templates/search-store"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const dynamicParams = true

export const metadata: Metadata = {
  title: "Hardware Catalogue | Australia",
  description:
    "Browse CPUs, GPUs, motherboards, DDR5 memory, NVMe SSDs, monitors, and prebuilt PCs stocked in Australia with 10% GST-inclusive AUD pricing.",
}

export default async function StorePage(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ countryCode }, searchParams] = await Promise.all([
    props.params,
    props.searchParams,
  ])
  const hasQuery = Object.keys(searchParams ?? {}).length > 0

  const [region, initialSearch, origin] = await Promise.all([
    getRegion(countryCode),
    hasQuery ? Promise.resolve(null) : fetchInitialStoreSearch(12),
    getSiteOrigin(),
  ])

  if (!region) {
    notFound()
  }

  const breadcrumbJsonLd = buildBreadcrumbStructuredData([
    { name: "Home", url: `${origin}/${countryCode}` },
    { name: "Hardware Catalogue", url: `${origin}/${countryCode}/store` },
  ])

  const firstThumbnail =
    typeof initialSearch?.hits?.[0]?.thumbnail === "string"
      ? initialSearch.hits[0].thumbnail
      : null

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(breadcrumbJsonLd) }}
      />
      {firstThumbnail && (
        <link
          rel="preload"
          as="image"
          href={firstThumbnail}
          fetchPriority="high"
        />
      )}
      <SearchStoreTemplate
        currencyCode={region.currency_code}
        initialHits={initialSearch?.hits}
        initialNbHits={initialSearch?.nbHits}
      />
    </>
  )
}
