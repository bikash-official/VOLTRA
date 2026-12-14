"use client"

import {
  clearRecentlyViewedStorage,
  parseRecentlyViewed,
  RECENTLY_VIEWED_STORAGE_KEY,
  recordRecentlyViewedInStorage,
  type RecentlyViewedItem,
} from "@/lib/util/recently-viewed"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"
import { migrateLegacyStorageKey } from "@/lib/util/storage-migration"
import PlaceholderImage from "@/modules/common/icons/placeholder-image"
import { useEffect, useMemo, useSyncExternalStore } from "react"

const RECENTLY_VIEWED_EVENT = "voltra:recently-viewed-updated"

function subscribeRecentlyViewed(callback: () => void) {
  if (typeof window === "undefined") return () => {}
  const handler = () => callback()
  window.addEventListener("storage", handler)
  window.addEventListener(RECENTLY_VIEWED_EVENT, handler)
  return () => {
    window.removeEventListener("storage", handler)
    window.removeEventListener(RECENTLY_VIEWED_EVENT, handler)
  }
}

function getRecentlyViewedSnapshot(): string {
  if (typeof window === "undefined") return "[]"
  try {
    return (
      migrateLegacyStorageKey(
        RECENTLY_VIEWED_STORAGE_KEY,
        "_recently_viewed_v1"
      ) ||
      window.localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY) ||
      "[]"
    )
  } catch {
    return "[]"
  }
}

interface RecentlyViewedProductsProps {
  currentProduct: {
    id: string
    handle: string
    title: string
    brand: string
    thumbnail: string | null
    sku: string | null
    formattedPrice: string | null
  }
}

export default function RecentlyViewedProducts({
  currentProduct,
}: RecentlyViewedProductsProps) {
  const { id, handle, title, brand, thumbnail, sku, formattedPrice } =
    currentProduct

  const rawSnapshot = useSyncExternalStore(
    subscribeRecentlyViewed,
    getRecentlyViewedSnapshot,
    () => "[]"
  )

  useEffect(() => {
    recordRecentlyViewedInStorage({
      id,
      handle,
      title,
      brand,
      thumbnail,
      sku,
      formattedPrice,
    })
    window.dispatchEvent(new Event(RECENTLY_VIEWED_EVENT))
  }, [id, handle, title, brand, thumbnail, sku, formattedPrice])

  const items: RecentlyViewedItem[] = useMemo(
    () =>
      parseRecentlyViewed(rawSnapshot)
        .filter((item) => item.id !== id)
        .slice(0, 6),
    [rawSnapshot, id]
  )

  if (items.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="recently-viewed-heading"
      className="flex flex-col gap-4"
      data-testid="recently-viewed-section"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-voltra-cyan-text">
            Your History
          </p>
          <h2
            id="recently-viewed-heading"
            className="text-lg small:text-xl font-bold text-voltra-dark"
          >
            Recently Viewed Hardware
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            clearRecentlyViewedStorage()
            window.dispatchEvent(new Event(RECENTLY_VIEWED_EVENT))
          }}
          className="text-xs font-semibold text-text-muted hover:text-voltra-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
        >
          Clear history
        </button>
      </div>

      <ul className="grid grid-cols-2 tablet:grid-cols-3 small:grid-cols-6 gap-3.5">
        {items.map((item) => (
          <li key={item.id}>
            <LocalizedClientLink
              href={`/products/${item.handle}`}
              className="group flex h-full flex-col justify-between rounded-card border border-border-subtle bg-surface-page p-3 shadow-card-rest hover:border-voltra-cyan/60 hover:shadow-card-hover transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <div>
                <div className="relative mb-2.5 aspect-[4/3] w-full overflow-hidden rounded-control bg-surface-subtle">
                  {item.thumbnail ? (
                    <SafeImage
                      src={item.thumbnail}
                      alt={item.title}
                      fill
                      loading="lazy"
                      sizes="(max-width: 767px) 46vw, 16vw"
                      className="object-contain p-2.5 transition-transform duration-200 group-hover:scale-105"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center">
                          <PlaceholderImage size={22} />
                        </div>
                      }
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <PlaceholderImage size={22} />
                    </div>
                  )}
                </div>
                <p className="truncate text-[10px] font-medium text-neutral-500">
                  {item.brand}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-voltra-dark line-clamp-2 min-h-[2rem] group-hover:text-voltra-cyan-text transition-colors">
                  {item.title}
                </p>
              </div>
              {item.formattedPrice && (
                <p className="mt-2 font-mono text-xs font-bold text-voltra-dark tabular-nums">
                  {item.formattedPrice}
                </p>
              )}
            </LocalizedClientLink>
          </li>
        ))}
      </ul>
    </section>
  )
}
