import { getProductBrand } from "./plp-filters"
import { HttpTypes } from "@medusajs/types"

export interface BrandSummary {
  handle: string
  name: string
  letter: string
  productCount: number
  sampleThumbnail: string | null
  logo_url?: string | null
  description?: string | null
  featured?: boolean
  sort_order?: number
  accentIndex: number
}

/**
 * Converts a display brand name into a URL-safe slug handle.
 */
export function toBrandHandle(brandName: string): string {
  return brandName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function getBrandLetter(name: string): string {
  return getBrandSortLetter(name)
}

export function getBrandAccentIndex(handle: string): number {
  return hashBrandAccent(handle)
}

/**
 * Maps a brand handle back to a readable title when no matching product is found.
 */
export function formatBrandHandleLabel(handle: string): string {
  return handle
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

function getBrandSortLetter(name: string): string {
  const first = name.trim().charAt(0).toUpperCase()
  return /^[A-Z]$/.test(first) ? first : "#"
}

function hashBrandAccent(handle: string): number {
  let hash = 0
  for (let i = 0; i < handle.length; i++) {
    hash = (hash * 31 + handle.charCodeAt(i)) >>> 0
  }
  return hash % 5
}

/**
 * Extracts explicit `metadata.brand` (falling back to `getProductBrand`) and
 * aggregates sorted A-Z brand summaries from fetched products.
 */
export function aggregateBrandsFromProducts(
  products: HttpTypes.StoreProduct[]
): BrandSummary[] {
  const map = new Map<
    string,
    { name: string; productCount: number; sampleThumbnail: string | null }
  >()

  for (const product of products) {
    const rawMeta = product.metadata?.brand
    const name =
      typeof rawMeta === "string" && rawMeta.trim()
        ? rawMeta.trim()
        : getProductBrand(product)

    const handle = toBrandHandle(name)
    if (!handle) continue

    const existing = map.get(handle)
    if (existing) {
      existing.productCount += 1
      if (!existing.sampleThumbnail && product.thumbnail) {
        existing.sampleThumbnail = product.thumbnail
      }
    } else {
      map.set(handle, {
        name,
        productCount: 1,
        sampleThumbnail: product.thumbnail ?? null,
      })
    }
  }

  return Array.from(map.entries())
    .map(([handle, info]) => ({
      handle,
      name: info.name,
      letter: getBrandSortLetter(info.name),
      productCount: info.productCount,
      sampleThumbnail: info.sampleThumbnail,
      accentIndex: hashBrandAccent(handle),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "en-AU"))
}

export function groupBrandsByLetter(
  brands: BrandSummary[]
): { letter: string; brands: BrandSummary[] }[] {
  const groups = new Map<string, BrandSummary[]>()
  for (const brand of brands) {
    const list = groups.get(brand.letter)
    if (list) {
      list.push(brand)
    } else {
      groups.set(brand.letter, [brand])
    }
  }

  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([letter, list]) => ({ letter, brands: list }))
}

export function filterProductsMatchingBrandHandle(
  products: HttpTypes.StoreProduct[],
  brandHandle: string
): HttpTypes.StoreProduct[] {
  const normalizedTarget = toBrandHandle(brandHandle)
  if (!normalizedTarget) return []

  return products.filter((product) => {
    const rawMeta = product.metadata?.brand
    const name =
      typeof rawMeta === "string" && rawMeta.trim()
        ? rawMeta.trim()
        : getProductBrand(product)
    return toBrandHandle(name) === normalizedTarget
  })
}
