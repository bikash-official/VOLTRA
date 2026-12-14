"use client"

import ProductCard, {
  type ProductCardProps,
} from "@/modules/products/components/product-card"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ArrowRight, ChevronLeft, ChevronRight } from "@medusajs/icons"
import { useEffect, useRef, useState } from "react"

export default function NewArrivalsCarousel({
  cards,
  title = "New Arrivals",
  subtitle = "Latest desktop hardware, GPUs & custom build essentials in AUD",
  ctaHref = "/collections/new-arrivals",
}: {
  cards: ProductCardProps[]
  title?: string
  subtitle?: string | null
  ctaHref?: string | null
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [shouldReduceMotion, setShouldReduceMotion] = useState(false)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    setShouldReduceMotion(Boolean(mq?.matches))
  }, [])

  useEffect(() => {
    if (shouldReduceMotion || isPaused || cards.length <= 4) {
      return
    }
    const timer = window.setInterval(() => {
      const el = trackRef.current
      if (!el) return
      const maxScroll = el.scrollWidth - el.clientWidth
      if (maxScroll <= 0) return
      if (el.scrollLeft + 16 >= maxScroll) {
        el.scrollTo({ left: 0, behavior: "smooth" })
      } else {
        el.scrollBy({ left: 320, behavior: "smooth" })
      }
    }, 4500)
    return () => window.clearInterval(timer)
  }, [cards.length, isPaused, shouldReduceMotion])

  if (cards.length === 0) {
    return null
  }

  const scrollByAmount = (direction: -1 | 1) => {
    trackRef.current?.scrollBy({ left: direction * 320, behavior: "smooth" })
  }

  return (
    <section
      aria-labelledby="new-arrivals-heading"
      className="content-container py-8 small:py-12 overflow-x-clip"
      data-testid="new-arrivals-section"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div className="flex items-center justify-between gap-4 mb-5">
        <div>
          <h2
            id="new-arrivals-heading"
            className="font-display text-xl small:text-2xl font-semibold tracking-[-0.015em] text-voltra-dark"
          >
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-text-muted mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label="Previous new arrivals"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface-page text-voltra-dark hover:border-voltra-cyan hover:text-voltra-cyan-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label="Next new arrivals"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface-page text-voltra-dark hover:border-voltra-cyan hover:text-voltra-cyan-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <LocalizedClientLink
            href={ctaHref || "/collections/new-arrivals"}
            className="inline-flex items-center gap-1 ml-1 text-xs font-semibold text-voltra-cyan-text hover:text-voltra-cyan-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </LocalizedClientLink>
        </div>
      </div>

      <div
        ref={trackRef}
        data-testid="new-arrivals-track"
        className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory py-1"
      >
        {cards.map((card) => (
          <div
            key={card.id}
            className="snap-start shrink-0 w-[265px] tablet:w-[275px] small:w-[285px]"
          >
            <ProductCard {...card} />
          </div>
        ))}
      </div>
    </section>
  )
}
