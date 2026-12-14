"use client"

import { useSession } from "@/lib/context/session-context"
import { useWishlist } from "@/lib/context/wishlist-store"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import ProductCard, {
  type ProductCardProps,
} from "@/modules/products/components/product-card"
import SkeletonProductPreview from "@/modules/skeletons/components/skeleton-product-preview"
import {
  ArrowRight,
  CheckCircleSolid,
  Envelope,
  Link as LinkIcon,
  Trash,
} from "@medusajs/icons"
import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"

export function buildWishlistShareUrl(
  origin: string,
  countryCode: string,
  ids: string[]
): string {
  const cleanIds = ids
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 24)
  if (cleanIds.length === 0) {
    return `${origin.replace(/\/$/, "")}/${countryCode}/wishlist`
  }
  return `${origin.replace(/\/$/, "")}/${countryCode}/wishlist?items=${encodeURIComponent(
    cleanIds.join(",")
  )}`
}

export function buildWishlistShareMailto(
  shareUrl: string,
  products: Array<{ title: string; formattedPrice?: string | null }>
): string {
  const subject = "My CoreWave Commerce Australia Hardware Wishlist"
  const lines = [
    "Here is my saved CoreWave Commerce hardware list:",
    "",
    ...products.map((p, idx) =>
      p.formattedPrice
        ? `${idx + 1}. ${p.title} (${p.formattedPrice})`
        : `${idx + 1}. ${p.title}`
    ),
    "",
    `View full list: ${shareUrl}`,
  ]
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    lines.join("\n")
  )}`
}

export default function WishlistClient({
  countryCode,
}: {
  countryCode: string
}) {
  const searchParams = useSearchParams()
  const { customer } = useSession()
  const { wishlistIds, toggleWishlist, isWishlisted, isSynced, syncError } =
    useWishlist()
  const [products, setProducts] = useState<ProductCardProps[]>([])
  const [loading, setLoading] = useState(false)
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
    "idle"
  )

  const sharedIds = useMemo(() => {
    const raw = searchParams?.get("items")
    if (!raw) return []
    return Array.from(
      new Set(
        raw
          .split(",")
          .map((s) => s.trim())
          .filter((s) => /^[a-zA-Z0-9_-]{4,64}$/.test(s))
      )
    ).slice(0, 24)
  }, [searchParams])

  const isViewingShared = sharedIds.length > 0
  const activeIds = isViewingShared ? sharedIds : wishlistIds
  const idsKey = activeIds.join(",")

  useEffect(() => {
    if (!idsKey) {
      setProducts([])
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)

    fetch(
      `/api/storefront/products?countryCode=${encodeURIComponent(
        countryCode
      )}&ids=${encodeURIComponent(idsKey)}`
    )
      .then((res) => (res.ok ? res.json() : { products: [] }))
      .then((data) => {
        if (!active) return
        setProducts(Array.isArray(data?.products) ? data.products : [])
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setProducts([])
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [countryCode, idsKey])

  const shareUrl = useMemo(() => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:8000"
    return buildWishlistShareUrl(origin, countryCode, activeIds)
  }, [activeIds, countryCode])

  const mailtoHref = useMemo(
    () => buildWishlistShareMailto(shareUrl, products),
    [products, shareUrl]
  )

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopyStatus("copied")
      window.setTimeout(() => setCopyStatus("idle"), 2500)
    } catch {
      setCopyStatus("error")
      window.setTimeout(() => setCopyStatus("idle"), 2500)
    }
  }

  const handleSaveSharedAll = () => {
    for (const id of sharedIds) {
      if (!isWishlisted(id)) {
        toggleWishlist(id)
      }
    }
  }

  const syncBanner = isViewingShared ? (
    <div
      data-testid="wishlist-shared-banner"
      className="flex items-center justify-between flex-wrap gap-3 rounded-control border border-corewave-cyan/40 bg-corewave-cyan/10 px-4 py-3 text-xs text-corewave-graphite"
    >
      <span className="font-medium">
        Viewing a shared hardware wishlist ({sharedIds.length}{" "}
        {sharedIds.length === 1 ? "item" : "items"}).
      </span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSaveSharedAll}
          className="rounded-control bg-corewave-blue px-3 py-1.5 font-semibold text-white hover:bg-corewave-blue-hover transition-colors"
        >
          Save all to my wishlist
        </button>
        <LocalizedClientLink
          href="/wishlist"
          className="font-semibold text-corewave-blue hover:text-corewave-blue-hover"
        >
          View my wishlist →
        </LocalizedClientLink>
      </div>
    </div>
  ) : customer ? (
    <div
      data-testid="wishlist-sync-status"
      className="flex items-center justify-between flex-wrap gap-2 rounded-control border border-status-stock/30 bg-status-stock-bg px-4 py-2.5 text-xs text-status-stock"
    >
      <span className="inline-flex items-center gap-1.5 font-medium">
        <CheckCircleSolid className="w-4 h-4 shrink-0" />
        <span>
          {isSynced
            ? `Synced to your CoreWave account (${customer.email})`
            : "Syncing wishlist with your CoreWave account..."}
        </span>
      </span>
    </div>
  ) : (
    <div
      data-testid="wishlist-device-hint"
      className="flex items-center justify-between flex-wrap gap-3 rounded-control border border-border-subtle bg-surface-page px-4 py-3 text-xs text-text-secondary"
    >
      <span>Saved to this device — sign in to sync across devices.</span>
      <LocalizedClientLink
        href="/account"
        className="font-semibold text-corewave-blue hover:text-corewave-blue-hover"
      >
        Sign in to sync →
      </LocalizedClientLink>
    </div>
  )

  if (activeIds.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {syncBanner}
        <div
          className="rounded-card border border-border-subtle bg-surface-page p-10 text-center flex flex-col items-center gap-4"
          data-testid="wishlist-empty"
        >
          <p className="text-lg font-bold text-corewave-graphite">
            Your wishlist is empty — start browsing
          </p>
          <p className="text-sm text-text-secondary max-w-md">
            Save CPUs, graphics cards, monitors, or peripherals using the heart
            icon on any product card to track builds and upgrades.
          </p>
          <LocalizedClientLink
            href="/store"
            className="inline-flex items-center gap-2 rounded-control bg-corewave-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-corewave-blue-hover transition-colors"
          >
            <span>Browse Hardware Catalogue</span>
            <ArrowRight className="w-4 h-4" />
          </LocalizedClientLink>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        {syncBanner}
        <ul className="grid grid-cols-1 tablet:grid-cols-2 small:grid-cols-3 large:grid-cols-4 gap-5">
          {activeIds.slice(0, 8).map((id) => (
            <li key={id}>
              <SkeletonProductPreview />
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6" data-testid="wishlist-grid-wrapper">
      {syncBanner}
      {syncError && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {syncError}
        </p>
      )}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <p className="text-sm text-text-secondary">
          Showing{" "}
          <span className="font-mono font-semibold text-corewave-graphite">
            {products.length}
          </span>{" "}
          saved {products.length === 1 ? "item" : "items"}
        </p>
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            data-testid="wishlist-copy-link-button"
            className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border-subtle bg-surface-page px-3 text-xs font-semibold text-corewave-graphite hover:border-corewave-blue hover:text-corewave-blue transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <LinkIcon className="w-3.5 h-3.5" />
            <span>
              {copyStatus === "copied"
                ? "Share link copied!"
                : copyStatus === "error"
                ? "Copy failed"
                : "Copy Share Link"}
            </span>
          </button>
          <a
            href={mailtoHref}
            data-testid="wishlist-share-email-link"
            className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border-subtle bg-surface-page px-3 text-xs font-semibold text-corewave-graphite hover:border-corewave-blue hover:text-corewave-blue transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <Envelope className="w-3.5 h-3.5" />
            <span>Share via Email</span>
          </a>
          <LocalizedClientLink
            href="/store"
            className="ml-1 text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover"
          >
            Continue Shopping
          </LocalizedClientLink>
        </div>
      </div>

      <ul className="grid grid-cols-1 tablet:grid-cols-2 small:grid-cols-3 large:grid-cols-4 gap-5">
        {products.map((card) => (
          <li key={card.id} className="flex flex-col gap-2">
            <ProductCard {...card} />
            {!isViewingShared && (
              <button
                type="button"
                onClick={() => toggleWishlist(card.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-control border border-border-subtle bg-surface-page px-3 py-1.5 text-xs font-medium text-text-secondary hover:border-rose-300 hover:text-rose-600 transition-colors"
              >
                <Trash className="w-3.5 h-3.5" />
                <span>Remove from wishlist</span>
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
