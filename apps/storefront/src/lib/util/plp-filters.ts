import type { SortOptions } from "@/lib/util/sort-products"
import { HttpTypes } from "@medusajs/types"

export interface PlpSearchParamsInput {
  sort?: string
  sortBy?: string
  brand?: string | string[]
  minPrice?: string
  maxPrice?: string
  stock?: string | string[]
  spec?: string | string[]
  page?: string
}

export interface PlpFilterState {
  sort: SortOptions
  brands: string[]
  minPrice: number | null
  maxPrice: number | null
  stock: ("in_stock" | "supplier")[]
  specs: string[]
  page: number
}

export interface PlpFacetCount {
  value: string
  label: string
  count: number
}

export interface PlpSpecGroup {
  title: string
  values: PlpFacetCount[]
}

export interface PlpFacetSummary {
  brands: PlpFacetCount[]
  stockCounts: {
    in_stock: number
    supplier: number
  }
  specGroups: PlpSpecGroup[]
  minAvailablePrice: number | null
  maxAvailablePrice: number | null
}

function toStringArray(input?: string | string[]): string[] {
  if (!input) return []
  const rawList = Array.isArray(input) ? input : [input]
  return Array.from(
    new Set(
      rawList
        .flatMap((item) => item.split(","))
        .map((s) => s.trim())
        .filter(Boolean)
    )
  )
}

function parseOptionalNumber(raw?: string): number | null {
  if (!raw?.trim()) return null
  const num = Number(raw)
  return Number.isFinite(num) && num >= 0 ? num : null
}

export function normalizeSortOption(
  sort?: string,
  sortBy?: string
): SortOptions {
  const candidate = (sort || sortBy || "created_at").trim()
  if (
    candidate === "price_asc" ||
    candidate === "price_desc" ||
    candidate === "title_asc" ||
    candidate === "created_at"
  ) {
    return candidate
  }
  return "created_at"
}

export function parsePlpSearchParams(
  params?: PlpSearchParamsInput
): PlpFilterState {
  const pageNum = params?.page ? parseInt(params.page, 10) : 1
  const stockRaw = toStringArray(params?.stock).filter(
    (s): s is "in_stock" | "supplier" => s === "in_stock" || s === "supplier"
  )

  return {
    sort: normalizeSortOption(params?.sort, params?.sortBy),
    brands: toStringArray(params?.brand),
    minPrice: parseOptionalNumber(params?.minPrice),
    maxPrice: parseOptionalNumber(params?.maxPrice),
    stock: stockRaw,
    specs: toStringArray(params?.spec),
    page: Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1,
  }
}

export function getProductMinPrice(product: HttpTypes.StoreProduct): number | null {
  const amounts = (product.variants ?? [])
    .map((v) => v?.calculated_price?.calculated_amount)
    .filter((amt): amt is number => typeof amt === "number")
  return amounts.length > 0 ? Math.min(...amounts) : null
}

export function getProductBrand(product: HttpTypes.StoreProduct): string {
  const rawBrand = product.metadata?.brand
  if (typeof rawBrand === "string" && rawBrand.trim()) {
    return rawBrand.trim()
  }
  return product.categories?.[0]?.name || "CoreWave"
}

export function getProductStockBucket(
  product: HttpTypes.StoreProduct
): "in_stock" | "supplier" | "out_of_stock" {
  const variants = product.variants ?? []
  const hasUnmanaged = variants.some((v) => v.manage_inventory === false)
  const hasBackorder = variants.some((v) => v.allow_backorder === true)
  const qty = variants.reduce((sum, v) => sum + (v?.inventory_quantity ?? 0), 0)

  if (hasUnmanaged || qty > 10) {
    return "in_stock"
  }
  if (qty > 0 || hasBackorder) {
    return "supplier"
  }
  return "out_of_stock"
}

export function getProductSpecKeys(product: HttpTypes.StoreProduct): string[] {
  const keys: string[] = []
  for (const option of product.options ?? []) {
    const optTitle = option.title?.trim()
    if (!optTitle) continue
    for (const val of option.values ?? []) {
      const valueStr = val.value?.trim()
      if (valueStr) {
        keys.push(`${optTitle}:${valueStr}`)
      }
    }
  }
  return Array.from(new Set(keys))
}

export function buildPlpFacets(
  products: HttpTypes.StoreProduct[]
): PlpFacetSummary {
  const brandMap = new Map<string, number>()
  const specMap = new Map<string, Map<string, number>>()
  let inStockCount = 0
  let supplierCount = 0
  let minAvailablePrice: number | null = null
  let maxAvailablePrice: number | null = null

  for (const product of products) {
    const brand = getProductBrand(product)
    brandMap.set(brand, (brandMap.get(brand) ?? 0) + 1)

    const bucket = getProductStockBucket(product)
    if (bucket === "in_stock") inStockCount++
    if (bucket === "supplier") supplierCount++

    const price = getProductMinPrice(product)
    if (price !== null) {
      minAvailablePrice =
        minAvailablePrice === null ? price : Math.min(minAvailablePrice, price)
      maxAvailablePrice =
        maxAvailablePrice === null ? price : Math.max(maxAvailablePrice, price)
    }

    for (const specKey of getProductSpecKeys(product)) {
      const sep = specKey.indexOf(":")
      if (sep <= 0) continue
      const title = specKey.slice(0, sep)
      const val = specKey.slice(sep + 1)
      let valueCounts = specMap.get(title)
      if (!valueCounts) {
        valueCounts = new Map<string, number>()
        specMap.set(title, valueCounts)
      }
      valueCounts.set(val, (valueCounts.get(val) ?? 0) + 1)
    }
  }

  const brands: PlpFacetCount[] = Array.from(brandMap.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([value, count]) => ({ value, label: value, count }))

  const specGroups: PlpSpecGroup[] = Array.from(specMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([title, valueCounts]) => ({
      title,
      values: Array.from(valueCounts.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([val, count]) => ({
          value: `${title}:${val}`,
          label: val,
          count,
        })),
    }))

  return {
    brands,
    stockCounts: {
      in_stock: inStockCount,
      supplier: supplierCount,
    },
    specGroups,
    minAvailablePrice,
    maxAvailablePrice,
  }
}

export function filterProductsByPlpState(
  products: HttpTypes.StoreProduct[],
  filters: PlpFilterState
): HttpTypes.StoreProduct[] {
  return products.filter((product) => {
    if (filters.brands.length > 0) {
      const brand = getProductBrand(product)
      if (!filters.brands.includes(brand)) {
        return false
      }
    }

    if (filters.minPrice !== null || filters.maxPrice !== null) {
      const price = getProductMinPrice(product)
      if (price === null) return false
      if (filters.minPrice !== null && price < filters.minPrice) return false
      if (filters.maxPrice !== null && price > filters.maxPrice) return false
    }

    if (filters.stock.length > 0) {
      const bucket = getProductStockBucket(product)
      if (
        bucket === "out_of_stock" ||
        !filters.stock.includes(bucket)
      ) {
        return false
      }
    }

    if (filters.specs.length > 0) {
      const productSpecs = new Set(getProductSpecKeys(product))
      const matchesAll = filters.specs.some((s) => productSpecs.has(s))
      if (!matchesAll) return false
    }

    return true
  })
}
