import "server-only"
import { getOrSetServerTtlCache } from "@/lib/util/server-ttl-cache"

const SIXTY_SEC_MS = 60 * 1000

const BACKEND_URL = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  "http://localhost:9000"
).replace(/\/$/, "")

const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

export interface StoreAnnouncementSlide {
  id: string
  message: string
  link_href: string | null
  cta_label: string | null
  enabled: boolean
  position: number
  starts_at: string | null
  ends_at: string | null
}

export interface StoreHomepageSection {
  id: string
  kind:
    | "announcement"
    | "hero_spotlight"
    | "hero_banner"
    | "promo_tile"
    | "deals_tile"
    | "brand_strip"
    | "about_blurb"
    | "product_rail"
  title: string
  subtitle: string | null
  image_url: string | null
  cta_label: string | null
  cta_href: string | null
  position: number
  enabled: boolean
  starts_at: string | null
  ends_at: string | null
  config: Record<string, unknown> | null
  linked_collection_id: string | null
  linked_product_ids: string[] | null
  linked_collection?: {
    id: string
    title: string
    handle: string
  } | null
}

export interface StoreCampaign {
  id: string
  name: string
  type:
    | "flash_deal"
    | "combo_deal"
    | "bundle"
    | "open_box"
    | "refurbished"
    | "new_arrivals"
    | "seasonal"
  status: string
  effective_status?: string
  starts_at: string | null
  ends_at: string | null
  priority: number
  badge_label: string | null
  headline: string | null
  subcopy: string | null
  cta_label: string | null
  cta_href: string | null
  banner_image_url: string | null
  promo_code: string | null
  discount_rule: {
    type: "percent" | "fixed" | "buy_n_get_m"
    value: number
    medusa_promotion_id?: string | null
  } | null
  collection_id: string | null
  collection?: {
    id: string
    title: string
    handle: string
  } | null
}

export interface StoreBundle {
  id: string
  name: string
  description: string | null
  bundle_price_mode: "fixed" | "percent_off"
  bundle_price: number
  image_url: string | null
  enabled: boolean
  currency_code: string
  items: Array<{
    id: string
    product_variant_id: string
    qty: number
    variant: {
      id: string
      title: string
      sku: string | null
      product_id: string | null
      product_title: string
      product_handle: string | null
      thumbnail: string | null
      unit_price: number
      currency_code: string
    } | null
  }>
  pricing: {
    retailTotal: number
    bundleTotal: number
    savingsAmount: number
    savingsPercent: number
  }
}

export interface StoreMerchandisingHome {
  server_time: string
  sections: StoreHomepageSection[]
  announcements: StoreAnnouncementSlide[]
  campaigns: StoreCampaign[]
  bundles: StoreBundle[]
}

export interface StoreCountdownPayload {
  server_time: string
  has_active_countdown: boolean
  ends_at: string | null
  campaign: {
    id: string
    name: string
    type: string
    badge_label: string | null
    headline: string | null
    promo_code: string | null
    cta_href: string | null
  } | null
}

async function fetchStoreMerchandising<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      method: "GET",
      headers: {
        "x-publishable-api-key": PUBLISHABLE_KEY,
      },
      cache: "no-store",
    })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export async function getStoreMerchandisingHome(): Promise<StoreMerchandisingHome | null> {
  return getOrSetServerTtlCache(
    "merchandising:home",
    () => fetchStoreMerchandising<StoreMerchandisingHome>("/store/merchandising/home"),
    SIXTY_SEC_MS
  )
}

export async function getStoreAnnouncements(): Promise<
  StoreAnnouncementSlide[]
> {
  return getOrSetServerTtlCache(
    "merchandising:announcements",
    async () => {
      const res = await fetchStoreMerchandising<{
        announcements: StoreAnnouncementSlide[]
      }>("/store/merchandising/announcements")
      return res?.announcements ?? []
    },
    SIXTY_SEC_MS
  )
}

export async function getStoreActiveCampaigns(): Promise<{
  server_time: string
  campaigns: StoreCampaign[]
}> {
  return getOrSetServerTtlCache(
    "merchandising:active-campaigns",
    async () => {
      const res = await fetchStoreMerchandising<{
        server_time: string
        campaigns: StoreCampaign[]
      }>("/store/merchandising/active-campaigns")
      return (
        res ?? {
          server_time: new Date().toISOString(),
          campaigns: [],
        }
      )
    },
    SIXTY_SEC_MS
  )
}

export async function getStoreCountdown(): Promise<StoreCountdownPayload> {
  const res = await fetchStoreMerchandising<StoreCountdownPayload>(
    "/store/merchandising/countdown"
  )
  return (
    res ?? {
      server_time: new Date().toISOString(),
      has_active_countdown: false,
      ends_at: null,
      campaign: null,
    }
  )
}
