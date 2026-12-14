"use client"

import type { BrandSummary } from "@/lib/util/brands"
import { groupBrandsByLetter } from "@/lib/util/brands"
import { CW_EASE_OUT } from "@/lib/motion"
import BrandEmblem from "@/modules/brands/components/brand-emblem"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ArrowRight } from "@medusajs/icons"
import { clx } from "@medusajs/ui"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { useMemo, useState } from "react"

export default function BrandIndexGrid({ brands }: { brands: BrandSummary[] }) {
  const [selectedLetter, setSelectedLetter] = useState<string>("ALL")
  const shouldReduceMotion = useReducedMotion()

  const grouped = useMemo(() => groupBrandsByLetter(brands), [brands])
  const letters = useMemo(() => grouped.map((g) => g.letter), [grouped])

  const visibleGroups = useMemo(
    () =>
      selectedLetter === "ALL"
        ? grouped
        : grouped.filter((g) => g.letter === selectedLetter),
    [grouped, selectedLetter]
  )

  if (brands.length === 0) {
    return (
      <div className="rounded-card border border-border-subtle bg-surface-page p-10 text-center shadow-card-rest">
        <p className="text-sm font-semibold text-corewave-graphite">
          No brands available yet
        </p>
        <p className="mt-1 text-xs text-text-secondary">
          Browse our full Australian hardware catalogue while brand stores are synced.
        </p>
        <LocalizedClientLink
          href="/store"
          className="mt-4 inline-flex h-9 items-center rounded-control bg-corewave-blue px-4 text-xs font-semibold text-white hover:bg-corewave-blue-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          Browse All Hardware
        </LocalizedClientLink>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* A-Z Letter Filter Bar */}
      <div
        className="flex flex-wrap items-center gap-1.5 rounded-card border border-border-subtle bg-surface-page p-3 shadow-card-rest"
        role="toolbar"
        aria-label="Filter brands alphabetically"
      >
        <button
          type="button"
          onClick={() => setSelectedLetter("ALL")}
          className={clx(
            "h-8 rounded-control px-3 font-mono text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
            selectedLetter === "ALL"
              ? "bg-corewave-navy text-white"
              : "bg-surface-subtle text-text-secondary hover:bg-surface-muted hover:text-corewave-graphite"
          )}
        >
          All ({brands.length})
        </button>

        {letters.map((letter) => (
          <button
            key={letter}
            type="button"
            onClick={() => setSelectedLetter(letter)}
            className={clx(
              "h-8 min-w-[2.25rem] rounded-control px-2.5 font-mono text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
              selectedLetter === letter
                ? "bg-corewave-cyan text-corewave-navy"
                : "bg-surface-subtle text-text-secondary hover:bg-surface-muted hover:text-corewave-graphite"
            )}
          >
            {letter}
          </button>
        ))}
      </div>

      {/* Grouped A-Z Brand Grid */}
      <AnimatePresence mode="wait">
        <m.div
          key={selectedLetter}
          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: CW_EASE_OUT }}
          className="flex flex-col gap-8"
        >
          {visibleGroups.map((group) => (
            <section
              key={group.letter}
              aria-labelledby={`brand-group-${group.letter}`}
              className="flex flex-col gap-3.5"
            >
              <div className="flex items-center gap-3 border-b border-border-subtle pb-2">
                <span
                  id={`brand-group-${group.letter}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-control bg-corewave-navy font-mono text-sm font-bold text-corewave-cyan"
                >
                  {group.letter}
                </span>
                <span className="font-mono text-xs text-text-muted">
                  {group.brands.length}{" "}
                  {group.brands.length === 1 ? "brand" : "brands"}
                </span>
              </div>

              <div
                className="grid grid-cols-2 tablet:grid-cols-3 small:grid-cols-4 large:grid-cols-5 gap-4"
                data-testid="brands-grid"
              >
                {group.brands.map((brand, index) => (
                  <m.div
                    key={brand.handle}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: shouldReduceMotion ? 0 : Math.min(index * 0.03, 0.25),
                      ease: CW_EASE_OUT,
                    }}
                  >
                    <LocalizedClientLink
                      href={`/brands/${brand.handle}`}
                      data-testid="brand-tile"
                      className="group flex h-full flex-col justify-between rounded-card border border-border-subtle bg-surface-page p-4 shadow-card-rest hover:shadow-card-hover hover:border-corewave-cyan/60 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                    >
                      <div className="flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <BrandEmblem accentIndex={brand.accentIndex} />
                          <ArrowRight className="w-4 h-4 text-text-muted group-hover:text-corewave-blue group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>
                        <h3 className="text-base font-bold leading-snug text-corewave-graphite group-hover:text-corewave-blue transition-colors">
                          {brand.name}
                        </h3>
                      </div>

                      <p className="mt-3 pt-2.5 border-t border-border-subtle font-mono text-xs text-text-muted tabular-nums">
                        {brand.productCount}{" "}
                        {brand.productCount === 1 ? "product" : "products"}
                      </p>
                    </LocalizedClientLink>
                  </m.div>
                ))}
              </div>
            </section>
          ))}
        </m.div>
      </AnimatePresence>
    </div>
  )
}
