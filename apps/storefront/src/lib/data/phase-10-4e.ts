import "server-only"
import { getOrSetServerTtlCache } from "@/lib/util/server-ttl-cache"

const ONE_HOUR_MS = 60 * 60 * 1000
const FIVE_MIN_MS = 5 * 60 * 1000

const BACKEND_URL = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  "http://localhost:9000"
).replace(/\/$/, "")

const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

function getStoreHeaders(): HeadersInit {
  return PUBLISHABLE_KEY
    ? {
        "Content-Type": "application/json",
        "x-publishable-api-key": PUBLISHABLE_KEY,
      }
    : { "Content-Type": "application/json" }
}

export interface StoreCmsPage {
  id: string
  type: "blog" | "guide" | "page_block"
  title: string
  slug: string
  excerpt: string | null
  body: string
  hero_image_url: string | null
  author: string
  category_label: string | null
  read_time: string | null
  status: string
  published_at: string | null
  seo: {
    title: string
    description: string
    og_image: string | null
  } | null
  tags: string[] | null
  highlights: Array<{ label: string; detail: string }> | null
  cta_href: string | null
  featured: boolean
}

export interface StoreCouponDto {
  id: string
  code: string
  description: string | null
  type: "percent" | "fixed" | "free_shipping" | "buy_n_get"
  value: number
  scope: string
  min_order_aud: number
}

export interface StoreModuleBrand {
  id: string
  name: string
  handle: string
  logo_url: string | null
  description: string | null
  featured: boolean
  sort_order: number
  seo?: {
    title?: string | null
    description?: string | null
    og_image?: string | null
  } | null
  productCount: number
  product_ids?: string[]
}

export interface StorePrebuiltRecipe {
  id: string
  name: string
  handle: string
  category: "gaming" | "workstation" | "office"
  description: string | null
  hero_image: string | null
  base_price_aud: number
  assembly_service_fee: number
  total_price_aud: number
  warranty_months: number
  product_id: string | null
  variant_id: string | null
  all_components_in_stock: boolean
  items: Array<{
    id: string
    product_variant_id: string
    slot: string
    qty: number
    sku: string | null
    title: string
    in_stock: boolean
  }>
}

export interface StoreComparableAttribute {
  id: string
  category_id: string | null
  category_handle: string | null
  label: string
  source_field: string
  unit: string | null
  sort_order: number
  enabled: boolean
}

export async function listPublishedCmsPages(
  type?: "blog" | "guide" | "page_block"
): Promise<StoreCmsPage[]> {
  return getOrSetServerTtlCache(
    `cms:pages:${type ?? "all"}`,
    async () => {
      try {
        const qs = type ? `?type=${encodeURIComponent(type)}` : ""
        const res = await fetch(`${BACKEND_URL}/store/content${qs}`, {
          headers: getStoreHeaders(),
          next: { revalidate: 300 },
        })
        if (!res.ok) return []
        const json = (await res.json()) as { pages?: StoreCmsPage[] }
        return Array.isArray(json.pages) ? json.pages : []
      } catch {
        return []
      }
    },
    FIVE_MIN_MS
  )
}

export async function getPublishedCmsPageBySlug(
  slug: string
): Promise<StoreCmsPage | null> {
  return getOrSetServerTtlCache(
    `cms:slug:${slug}`,
    async () => {
      try {
        const res = await fetch(
          `${BACKEND_URL}/store/content/${encodeURIComponent(slug)}`,
          {
            headers: getStoreHeaders(),
            next: { revalidate: 300 },
          }
        )
        if (!res.ok) return null
        const json = (await res.json()) as { page?: StoreCmsPage }
        return json.page ?? null
      } catch {
        return null
      }
    },
    FIVE_MIN_MS
  )
}

export async function listStoreActiveCoupons(
  collectionHandle?: string
): Promise<StoreCouponDto[]> {
  return getOrSetServerTtlCache(
    `coupons:active:${collectionHandle ?? "all"}`,
    async () => {
      try {
        const qs = collectionHandle
          ? `?collection=${encodeURIComponent(collectionHandle)}`
          : ""
        const res = await fetch(`${BACKEND_URL}/store/coupons${qs}`, {
          headers: getStoreHeaders(),
          next: { revalidate: 300 },
        })
        if (!res.ok) return []
        const json = (await res.json()) as { coupons?: StoreCouponDto[] }
        return Array.isArray(json.coupons) ? json.coupons : []
      } catch {
        return []
      }
    },
    FIVE_MIN_MS
  )
}

export async function listStoreModuleBrands(options?: {
  featured?: boolean
}): Promise<StoreModuleBrand[]> {
  return getOrSetServerTtlCache(
    `brands:module:${options?.featured ? "featured" : "all"}`,
    async () => {
      try {
        const qs = options?.featured ? "?featured=true" : ""
        const res = await fetch(`${BACKEND_URL}/store/brands${qs}`, {
          headers: getStoreHeaders(),
          next: { revalidate: 3600 },
        })
        if (!res.ok) return []
        const json = (await res.json()) as { brands?: StoreModuleBrand[] }
        return Array.isArray(json.brands) ? json.brands : []
      } catch {
        return []
      }
    },
    ONE_HOUR_MS
  )
}

export async function getStoreModuleBrandByHandle(
  handle: string
): Promise<StoreModuleBrand | null> {
  return getOrSetServerTtlCache(
    `brands:handle:${handle}`,
    async () => {
      try {
        const res = await fetch(
          `${BACKEND_URL}/store/brands/${encodeURIComponent(handle)}`,
          {
            headers: getStoreHeaders(),
            next: { revalidate: 3600 },
          }
        )
        if (!res.ok) return null
        const json = (await res.json()) as { brand?: StoreModuleBrand }
        return json.brand ?? null
      } catch {
        return null
      }
    },
    ONE_HOUR_MS
  )
}

export async function listStorePublishedPrebuilts(
  category?: string
): Promise<StorePrebuiltRecipe[]> {
  return getOrSetServerTtlCache(
    `prebuilts:${category ?? "all"}`,
    async () => {
      try {
        const qs = category ? `?category=${encodeURIComponent(category)}` : ""
        const res = await fetch(`${BACKEND_URL}/store/prebuilts${qs}`, {
          headers: getStoreHeaders(),
          next: { revalidate: 300 },
        })
        if (!res.ok) return []
        const json = (await res.json()) as { prebuilts?: StorePrebuiltRecipe[] }
        return Array.isArray(json.prebuilts) ? json.prebuilts : []
      } catch {
        return []
      }
    },
    FIVE_MIN_MS
  )
}

export async function listStoreComparisonAttributes(): Promise<
  StoreComparableAttribute[]
> {
  return getOrSetServerTtlCache(
    "comparison:attributes",
    async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/store/comparison/attributes`, {
          headers: getStoreHeaders(),
          next: { revalidate: 3600 },
        })
        if (!res.ok) return []
        const json = (await res.json()) as {
          attributes?: StoreComparableAttribute[]
        }
        return Array.isArray(json.attributes) ? json.attributes : []
      } catch {
        return []
      }
    },
    ONE_HOUR_MS
  )
}
