import { getProductsByBrand } from "@/lib/data/brands"
import { listCategories } from "@/lib/data/categories"
import { getRegion, listRegions } from "@/lib/data/regions"
import { formatBrandHandleLabel } from "@/lib/util/brands"
import {
  parsePlpSearchParams,
  type PlpSearchParamsInput,
} from "@/lib/util/plp-filters"
import { getSiteOrigin } from "@/lib/util/site"
import BrandStoreTemplate from "@/modules/brands/templates/brand-store-template"
import { HttpTypes } from "@medusajs/types"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const dynamic = "force-dynamic"

type Props = {
  params: Promise<{ countryCode: string; brand: string }>
  searchParams: Promise<PlpSearchParamsInput>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { countryCode, brand: brandHandle } = await props.params
  const [{ brandLabel, brand }, origin] = await Promise.all([
    getProductsByBrand(brandHandle, countryCode).catch(() => ({
      brand: null,
      brandLabel: formatBrandHandleLabel(brandHandle),
    })),
    getSiteOrigin(),
  ])

  const displayTitle = brand?.name ?? brandLabel
  const title = `${displayTitle} | CoreWave Commerce Australia`
  const description = `Shop genuine ${displayTitle} hardware at CoreWave Commerce Australia with AUD (Incl. 10% GST) pricing and Sydney dispatch.`

  return {
    title: {
      absolute: title,
    },
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: `${origin}/${countryCode}/brands/${brandHandle}`,
    },
  }
}

export default async function BrandStorePage(props: Props) {
  const [{ countryCode, brand: brandHandle }, searchParams] = await Promise.all([
    props.params,
    props.searchParams,
  ])

  const filterState = parsePlpSearchParams(searchParams)

  const [region, regions, categories, brandResult] = await Promise.all([
    getRegion(countryCode).catch(() => null),
    listRegions().catch(() => [] as HttpTypes.StoreRegion[]),
    listCategories().catch(() => [] as HttpTypes.StoreProductCategory[]),
    getProductsByBrand(brandHandle, countryCode, filterState).catch(() => ({
      brand: null,
      brandLabel: formatBrandHandleLabel(brandHandle),
      allBrandProductIds: [] as string[],
      products: [] as HttpTypes.StoreProduct[],
      facets: {
        brands: [],
        stockCounts: { in_stock: 0, supplier: 0 },
        specGroups: [],
        minAvailablePrice: null,
        maxAvailablePrice: null,
      },
      totalCount: 0,
    })),
  ])

  if (!region && regions.length > 0) {
    return notFound()
  }

  return (
    <BrandStoreTemplate
      brand={brandResult.brand}
      brandLabel={brandResult.brandLabel}
      brandProductIds={brandResult.allBrandProductIds}
      categories={categories}
      filterState={filterState}
      countryCode={countryCode}
      currencyCode={region?.currency_code ?? "aud"}
    />
  )
}
