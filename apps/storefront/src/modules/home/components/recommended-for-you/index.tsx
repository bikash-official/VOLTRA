"use client"

import ProductCard, {
  type ProductCardProps,
} from "@/modules/products/components/product-card"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SkeletonProductPreview from "@/modules/skeletons/components/skeleton-product-preview"
import { ArrowRight } from "@medusajs/icons"
import { useEffect, useState } from "react"

const EMPTY_CARDS: ProductCardProps[] = []

// Renders Sydney-stocked catalogue recommendations with SSR fallback cards.
export default function RecommendedForYou({
  countryCode,
  fallbackCards = EMPTY_CARDS,
  title = "Recommended For You",
  subtitle = "Popular hardware selections stocked locally in Sydney",
  ctaHref = "/store",
}: {
  countryCode: string
  fallbackCards?: ProductCardProps[]
  title?: string
  subtitle?: string | null
  ctaHref?: string | null
}) {
  const [cards, setCards] = useState<ProductCardProps[] | null>(null)

  useEffect(() => {
    let active = true

    fetch(
      `/api/storefront/recommendations?countryCode=${encodeURIComponent(
        countryCode
      )}&limit=5`
    )
      .then((res) => (res.ok ? res.json() : { products: [] }))
      .then((data) => {
        if (!active) return
        const fetched = Array.isArray(data?.products) ? data.products : []
        setCards(fetched.length > 0 ? fetched : fallbackCards.slice(0, 5))
      })
      .catch(() => {
        if (!active) return
        setCards(fallbackCards.slice(0, 5))
      })

    return () => {
      active = false
    }
  }, [countryCode, fallbackCards])

  if (cards !== null && cards.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="recommended-for-you-heading"
      className="content-container py-8 small:py-10"
      data-testid="recommended-for-you-section"
    >
      <div className="flex items-center justify-between gap-4 mb-5">
        <div>
          <h2
            id="recommended-for-you-heading"
            className="font-display text-xl small:text-2xl font-semibold tracking-[-0.015em] text-voltra-dark"
          >
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-text-muted mt-0.5">{subtitle}</p>
          )}
        </div>

        <LocalizedClientLink
          href={ctaHref || "/store"}
          className="inline-flex items-center gap-1 text-xs font-semibold text-voltra-cyan-text hover:text-voltra-cyan-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
        >
          <span>View all</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </LocalizedClientLink>
      </div>

      {cards === null ? (
        <ul
          className="grid grid-cols-1 tablet:grid-cols-2 small:grid-cols-3 large:grid-cols-5 gap-4"
          data-testid="recommended-skeleton-row"
        >
          {Array.from({ length: 5 }).map((_, idx) => (
            <li key={idx}>
              <SkeletonProductPreview />
            </li>
          ))}
        </ul>
      ) : (
        <ul
          className="grid grid-cols-1 tablet:grid-cols-2 small:grid-cols-3 large:grid-cols-5 gap-4"
          data-testid="recommended-cards-row"
        >
          {cards.map((card) => (
            <li key={card.id}>
              <ProductCard {...card} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
