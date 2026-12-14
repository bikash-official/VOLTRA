export interface PromoPhotoAsset {
  url: string
  alt: string
  credit: string
}

const UNSPLASH_HOST = "images.unsplash.com"

/**
 * Rewrites Unsplash CDN URLs to serve WebP at an explicit width and quality so
 * unoptimized Next.js image deployments never push desktop payloads to mobile.
 */
export function optimizeUnsplashUrl(
  rawUrl: string,
  width: number,
  quality = 70
): string {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.hostname !== UNSPLASH_HOST) {
      return rawUrl
    }
    parsed.searchParams.set("auto", "format")
    parsed.searchParams.set("fit", "crop")
    parsed.searchParams.set("fm", "webp")
    parsed.searchParams.set("w", String(width))
    parsed.searchParams.set("q", String(quality))
    return parsed.toString()
  } catch {
    return rawUrl
  }
}

export function buildUnsplashSrcSet(
  rawUrl: string,
  variants: Array<{ width: number; quality: number }> = [
    { width: 420, quality: 55 },
    { width: 640, quality: 68 },
    { width: 900, quality: 72 },
  ]
): string | undefined {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.hostname !== UNSPLASH_HOST) {
      return undefined
    }
    return variants
      .map(
        ({ width, quality }) =>
          `${optimizeUnsplashUrl(rawUrl, width, quality)} ${width}w`
      )
      .join(", ")
  } catch {
    return undefined
  }
}

/**
 * Curated Unsplash computer hardware & workstation photography (free-license
 * developer placeholders, mapped by CoreWave section/category with local fallbacks).
 */
export const HOME_MEDIA = {
  heroSpotlight: {
    url: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&fm=webp&w=640&q=70",
    alt: "Custom illuminated desktop PC build with dual fans",
    credit: "Unsplash — PC build workstation photography",
  },
  bannerCoreFest: {
    url: "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&fm=webp&w=820&q=72",
    alt: "Modern dual-monitor desktop workstation setup",
    credit: "Unsplash — Workstation & monitor desk setup",
  },
  bannerFlashDeals: {
    url: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&fm=webp&w=820&q=72",
    alt: "Close-up of motherboard processor and PCB circuitry",
    credit: "Unsplash — Processor & motherboard hardware",
  },
  bannerCustomPc: {
    url: "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&fm=webp&w=820&q=72",
    alt: "Discrete desktop graphics card and internal hardware",
    credit: "Unsplash — GPU hardware photography",
  },
  bannerB2B: {
    url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&fm=webp&w=820&q=72",
    alt: "Enterprise server racks and data networking infrastructure",
    credit: "Unsplash — Enterprise server & networking",
  },
  promoGamingBonus: {
    url: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&fm=webp&w=480&q=68",
    alt: "Gaming desktop setup with RGB lighting",
    credit: "Unsplash — Gaming PC setup",
  },
  promoSsdDeals: {
    url: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&fm=webp&w=480&q=68",
    alt: "High-speed computer hardware and storage modules",
    credit: "Unsplash — Internal storage hardware",
  },
  promoCooling: {
    url: "https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&fm=webp&w=480&q=68",
    alt: "Precision electronics cooling and circuit assembly",
    credit: "Unsplash — Cooling & electronics components",
  },
  laptops: {
    url: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&fm=webp&w=480&q=68",
    alt: "Slim workstation laptop on dark desk",
    credit: "Unsplash — Laptop workstation",
  },
  monitors: {
    url: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&fm=webp&w=480&q=68",
    alt: "Widescreen ultra-sharp computer display",
    credit: "Unsplash — Computer monitor",
  },
  peripherals: {
    url: "https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&fm=webp&w=480&q=68",
    alt: "Precision wireless gaming mouse and mechanical keyboard",
    credit: "Unsplash — Gaming mouse & peripherals",
  },
  ram: {
    url: "https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&fm=webp&w=480&q=68",
    alt: "Desktop memory DIMM modules on motherboard",
    credit: "Unsplash — Memory & components",
  },
  cases: {
    url: "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&fm=webp&w=480&q=68",
    alt: "Tempered glass mid-tower PC chassis",
    credit: "Unsplash — Desktop chassis",
  },
} satisfies Record<string, PromoPhotoAsset>

const CATEGORY_PHOTO_MAP: Record<string, PromoPhotoAsset> = {
  cpus: HOME_MEDIA.bannerFlashDeals,
  gpus: HOME_MEDIA.bannerCustomPc,
  motherboards: HOME_MEDIA.bannerFlashDeals,
  ram: HOME_MEDIA.ram,
  ssds: HOME_MEDIA.promoSsdDeals,
  hdds: HOME_MEDIA.promoSsdDeals,
  "gaming-pcs": HOME_MEDIA.promoGamingBonus,
  laptops: HOME_MEDIA.laptops,
  monitors: HOME_MEDIA.monitors,
  cooling: HOME_MEDIA.promoCooling,
  cases: HOME_MEDIA.cases,
  "power-supplies": HOME_MEDIA.promoCooling,
  peripherals: HOME_MEDIA.peripherals,
  networking: HOME_MEDIA.bannerB2B,
}

export function getCategoryPhoto(handle: string): PromoPhotoAsset {
  return CATEGORY_PHOTO_MAP[handle.toLowerCase()] ?? HOME_MEDIA.bannerCoreFest
}

const BRAND_DOMAIN_MAP: Record<string, string> = {
  amd: "amd.com",
  intel: "intel.com",
  nvidia: "nvidia.com",
  asus: "asus.com",
  msi: "msi.com",
  gigabyte: "gigabyte.com",
  corsair: "corsair.com",
  samsung: "samsung.com",
  logitech: "logitech.com",
  lenovo: "lenovo.com",
}

/**
 * Returns a Clearbit logo URL when a real manufacturer domain exists,
 * or null so brand tiles render the crisp CoreWave text-tile fallback cleanly.
 */
export function getBrandLogoUrl(brandName: string): string | null {
  const normalized = brandName.trim().toLowerCase()
  for (const [key, domain] of Object.entries(BRAND_DOMAIN_MAP)) {
    if (normalized.includes(key)) {
      return `https://logo.clearbit.com/${domain}`
    }
  }
  return null
}
