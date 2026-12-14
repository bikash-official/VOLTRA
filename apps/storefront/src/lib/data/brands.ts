import {
  getStoreModuleBrandByHandle,
  listStoreModuleBrands,
} from "@/lib/data/phase-10-4e"
import { listProducts } from "@/lib/data/products"
import {
  aggregateBrandsFromProducts,
  filterProductsMatchingBrandHandle,
  formatBrandHandleLabel,
  getBrandAccentIndex,
  getBrandLetter,
  type BrandSummary,
} from "@/lib/util/brands"
import { DEFAULT_COUNTRY_CODE } from "@/lib/util/site"
import {
  buildPlpFacets,
  filterProductsByPlpState,
  type PlpFacetSummary,
  type PlpFilterState,
} from "@/lib/util/plp-filters"
import { sortProducts } from "@/lib/util/sort-products"
import { getOrSetServerTtlCache } from "@/lib/util/server-ttl-cache"
import { HttpTypes } from "@medusajs/types"

const BRAND_PAGE_FETCH_LIMIT = 100
const ONE_HOUR_MS = 60 * 60 * 1000

async function listAllProductsForCountry(
  countryCode: string
): Promise<HttpTypes.StoreProduct[]> {
  const allProducts: HttpTypes.StoreProduct[] = []

  for (let pageParam = 1; ; pageParam++) {
    const {
      response: { products, count },
    } = await listProducts({
      pageParam,
      countryCode,
      queryParams: {
        limit: BRAND_PAGE_FETCH_LIMIT,
      },
    }).catch(() => ({
      response: { products: [] as HttpTypes.StoreProduct[], count: 0 },
    }))

    allProducts.push(...products)

    if (
      products.length < BRAND_PAGE_FETCH_LIMIT ||
      allProducts.length >= count
    ) {
      break
    }
  }

  return allProducts
}

export async function listBrands(
  countryCode: string = DEFAULT_COUNTRY_CODE,
  options?: { featured?: boolean }
): Promise<BrandSummary[]> {
  return getOrSetServerTtlCache(
    `brands:list:${countryCode}:${options?.featured ? "featured" : "all"}`,
    async () => {
      const moduleBrands = await listStoreModuleBrands(options)
      if (moduleBrands.length > 0) {
        return moduleBrands.map((b) => ({
          handle: b.handle,
          name: b.name,
          letter: getBrandLetter(b.name),
          productCount: b.productCount,
          sampleThumbnail: b.logo_url ?? null,
          logo_url: b.logo_url ?? null,
          description: b.description ?? null,
          featured: Boolean(b.featured),
          sort_order: b.sort_order,
          accentIndex: getBrandAccentIndex(b.handle),
        }))
      }

      const products = await listAllProductsForCountry(countryCode)
      return aggregateBrandsFromProducts(products)
    },
    ONE_HOUR_MS
  )
}

export async function getProductsByBrand(
  brandHandle: string,
  countryCode: string = DEFAULT_COUNTRY_CODE,
  filterState?: PlpFilterState
): Promise<{
  brand: BrandSummary | null
  brandLabel: string
  allBrandProductIds: string[]
  products: HttpTypes.StoreProduct[]
  facets: PlpFacetSummary
  totalCount: number
}> {
  const [moduleBrand, allProducts] = await Promise.all([
    getStoreModuleBrandByHandle(brandHandle).catch(() => null),
    listAllProductsForCountry(countryCode),
  ])

  const linkedProductIdSet = new Set(moduleBrand?.product_ids ?? [])
  const fallbackMatched = filterProductsMatchingBrandHandle(
    allProducts,
    brandHandle
  )
  const brandProducts =
    linkedProductIdSet.size > 0
      ? allProducts.filter(
          (p) =>
            linkedProductIdSet.has(p.id) ||
            fallbackMatched.some((fp) => fp.id === p.id)
        )
      : fallbackMatched

  const matchedBrand: BrandSummary | null = moduleBrand
    ? {
        handle: moduleBrand.handle,
        name: moduleBrand.name,
        letter: getBrandLetter(moduleBrand.name),
        productCount: Math.max(moduleBrand.productCount, brandProducts.length),
        sampleThumbnail: moduleBrand.logo_url ?? null,
        logo_url: moduleBrand.logo_url ?? null,
        description: moduleBrand.description ?? null,
        featured: Boolean(moduleBrand.featured),
        sort_order: moduleBrand.sort_order,
        accentIndex: getBrandAccentIndex(moduleBrand.handle),
      }
    : aggregateBrandsFromProducts(allProducts).find(
        (b) => b.handle === brandHandle.toLowerCase()
      ) ?? null

  const facets = buildPlpFacets(brandProducts)
  const filtered = filterState
    ? filterProductsByPlpState(brandProducts, filterState)
    : brandProducts
  const sorted = filterState
    ? sortProducts(filtered, filterState.sort)
    : filtered

  return {
    brand: matchedBrand,
    brandLabel: matchedBrand?.name ?? formatBrandHandleLabel(brandHandle),
    allBrandProductIds: brandProducts.map((p) => p.id),
    products: sorted,
    facets,
    totalCount: sorted.length,
  }
}
