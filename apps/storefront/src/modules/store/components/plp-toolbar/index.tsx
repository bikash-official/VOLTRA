"use client"

import { convertToLocale } from "@/lib/util/money"
import type { PlpFilterState } from "@/lib/util/plp-filters"
import type { SortOptions } from "@/lib/util/sort-products"
import { CW_EASE_OUT } from "@/lib/motion"
import { ChevronUpDown, Funnel, XMark } from "@medusajs/icons"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { useState } from "react"
import {
  PlpFilterPanel,
  PlpMobileFilterDrawer,
  usePlpUrlUpdater,
  type PlpFilterPanelProps,
} from "../plp-filter-sidebar"

interface PlpToolbarProps extends PlpFilterPanelProps {
  totalCount: number
  startIndex: number
  endIndex: number
}

interface ActivePill {
  key: string
  label: string
  onRemove: () => void
}

const SORT_LABELS: { value: SortOptions; label: string }[] = [
  { value: "created_at", label: "Newest Arrivals" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "title_asc", label: "Name: A to Z" },
]

export function PlpToolbar({
  totalCount,
  startIndex,
  endIndex,
  facets,
  filters,
  currencyCode,
  categories,
  currentCategory,
}: PlpToolbarProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const shouldReduceMotion = useReducedMotion()
  const { pushParams, toggleMultiParam } = usePlpUrlUpdater()

  const activePills: ActivePill[] = []

  for (const brand of filters.brands) {
    activePills.push({
      key: `brand-${brand}`,
      label: `Brand: ${brand}`,
      onRemove: () => toggleMultiParam("brand", brand),
    })
  }

  if (filters.minPrice !== null || filters.maxPrice !== null) {
    const fmt = (n: number) => convertToLocale({ amount: n, currency_code: currencyCode })
    let priceLabel = "Price filter"
    if (filters.minPrice !== null && filters.maxPrice !== null) {
      priceLabel = `${fmt(filters.minPrice)} – ${fmt(filters.maxPrice)}`
    } else if (filters.minPrice !== null) {
      priceLabel = `From ${fmt(filters.minPrice)}`
    } else if (filters.maxPrice !== null) {
      priceLabel = `Up to ${fmt(filters.maxPrice)}`
    }
    activePills.push({
      key: "price-range",
      label: priceLabel,
      onRemove: () =>
        pushParams((p) => {
          p.delete("minPrice")
          p.delete("maxPrice")
        }),
    })
  }

  for (const stock of filters.stock) {
    activePills.push({
      key: `stock-${stock}`,
      label: stock === "in_stock" ? "In Stock" : "Low Stock / Supplier",
      onRemove: () => toggleMultiParam("stock", stock),
    })
  }

  for (const spec of filters.specs) {
    activePills.push({
      key: `spec-${spec}`,
      label: spec,
      onRemove: () => toggleMultiParam("spec", spec),
    })
  }

  const clearAll = () => {
    pushParams((p) => {
      p.delete("brand")
      p.delete("minPrice")
      p.delete("maxPrice")
      p.delete("stock")
      p.delete("spec")
    })
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Top Bar: Result Count + Mobile Filter Trigger + Sort Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border-subtle bg-surface-page px-4 py-3 shadow-card-rest">
        <p
          className="text-xs mobile:text-sm text-neutral-600 tabular-nums"
          data-testid="product-count"
        >
          {totalCount === 0 ? (
            "0 products found"
          ) : (
            <>
              Showing{" "}
              <span className="font-semibold text-corewave-graphite">
                {startIndex}–{endIndex}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-corewave-graphite">
                {totalCount}
              </span>{" "}
              {totalCount === 1 ? "product" : "products"}
            </>
          )}
        </p>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex small:hidden h-9 items-center gap-1.5 rounded-control border border-border-subtle bg-surface-subtle px-3 text-xs font-semibold text-corewave-graphite hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <Funnel />
            <span>Filter &amp; Sort</span>
            {activePills.length > 0 && (
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-corewave-blue px-1 font-mono text-[10px] text-white tabular-nums">
                {activePills.length}
              </span>
            )}
          </button>

          <label className="flex items-center gap-2 text-xs text-neutral-600">
            <span className="hidden mobile:inline">Sort:</span>
            <div className="relative">
              <select
                aria-label="Sort products"
                value={filters.sort}
                onChange={(e) =>
                  pushParams((p) => {
                    p.delete("sortBy")
                    p.set("sort", e.target.value)
                  })
                }
                data-testid="sort-by-container"
                className="h-9 appearance-none rounded-control border border-border-subtle bg-surface-subtle pl-3 pr-8 text-xs font-medium text-corewave-graphite hover:border-border-strong focus:border-corewave-blue focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                {SORT_LABELS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronUpDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500" />
            </div>
          </label>
        </div>
      </div>

      {/* Animated Active Filter Pills */}
      <AnimatePresence>
        {activePills.length > 0 && (
          <m.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: CW_EASE_OUT }}
            className="flex flex-wrap items-center gap-2"
            data-testid="applied-refinements"
          >
            <span className="text-xs font-medium text-neutral-500">
              Active filters:
            </span>
            <AnimatePresence mode="popLayout">
              {activePills.map((pill) => (
                <m.button
                  key={pill.key}
                  layout={!shouldReduceMotion}
                  type="button"
                  onClick={pill.onRemove}
                  initial={
                    shouldReduceMotion ? false : { opacity: 0, scale: 0.9 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  exit={
                    shouldReduceMotion
                      ? undefined
                      : { opacity: 0, scale: 0.85 }
                  }
                  transition={{ duration: 0.15, ease: CW_EASE_OUT }}
                  aria-label={`Remove filter ${pill.label}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-corewave-blue/30 bg-corewave-blue-soft px-3 py-1 text-xs font-medium text-corewave-graphite hover:border-corewave-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <span>{pill.label}</span>
                  <XMark className="h-3 w-3 text-corewave-blue" />
                </m.button>
              ))}
            </AnimatePresence>

            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-medium text-neutral-600 underline hover:text-corewave-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
              data-testid="clear-refinements"
            >
              Clear all
            </button>
          </m.div>
        )}
      </AnimatePresence>

      {/* Mobile Filter Drawer */}
      <PlpMobileFilterDrawer
        isOpen={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
      >
        <PlpFilterPanel
          facets={facets}
          filters={filters}
          currencyCode={currencyCode}
          categories={categories}
          currentCategory={currentCategory}
        />
      </PlpMobileFilterDrawer>
    </div>
  )
}
