"use client"

import useSearchSettled from "@/lib/hooks/use-search-settled"
import type { ProductHit } from "@/modules/layout/components/search/hit"
import SkeletonProductGrid from "@/modules/skeletons/templates/skeleton-product-grid"
import { PlpMobileFilterDrawer } from "@/modules/store/components/plp-filter-sidebar"
import { Funnel } from "@medusajs/icons"
import { Container, Text } from "@medusajs/ui"
import { useState } from "react"
import {
  useClearRefinements,
  useCurrentRefinements,
  useHits,
  useInstantSearch,
  usePagination,
  useStats,
} from "react-instantsearch"

import ProductHitCard from "./product-hit-card"
import SearchPagination from "./search-pagination"
import { SearchFacetAccordion } from "./search-refinements"
import SortSelect from "./sort-select"

const SearchResults = ({
  currencyCode,
  initialHits,
  initialNbHits,
}: {
  currencyCode: string
  initialHits?: ProductHit[]
  initialNbHits?: number
}) => {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const { items } = useHits<ProductHit>()
  const { nbHits, hitsPerPage, page } = useStats()
  const { currentRefinement } = usePagination()
  const { items: activeItems } = useCurrentRefinements()
  const { refine: clearAll } = useClearRefinements()
  const { status, error } = useInstantSearch()
  const { isSettled } = useSearchSettled()

  const usingSsrFallback =
    !isSettled && items.length === 0 && Boolean(initialHits?.length)
  const displayItems = usingSsrFallback ? initialHits ?? [] : items
  const displayTotal = usingSsrFallback ? initialNbHits ?? displayItems.length : nbHits

  const activeFilterCount = activeItems.reduce(
    (sum, item) => sum + item.refinements.length,
    0
  )

  const currentPageIndex =
    typeof currentRefinement === "number" ? currentRefinement : page ?? 0
  const perPage = hitsPerPage ?? 12
  const startIndex = displayTotal === 0 ? 0 : currentPageIndex * perPage + 1
  const endIndex = Math.min(
    currentPageIndex * perPage + displayItems.length,
    displayTotal
  )

  if (status === "error") {
    const errorStatus = (error as unknown as { status?: number } | undefined)
      ?.status

    return (
      <Container className="flex flex-col gap-2 text-center text-sm rounded-card border border-border-subtle bg-surface-page p-8">
        <Text className="text-status-oos font-semibold">
          Couldn&apos;t load products{errorStatus ? ` (${errorStatus})` : ""}
        </Text>
        {error?.message && (
          <Text className="text-neutral-600 text-xs break-words">
            {error.message}
          </Text>
        )}
      </Container>
    )
  }

  return (
    <div className="flex flex-col gap-4 [overflow-anchor:none] min-h-[1650px] small:min-h-[2350px] large:min-h-[1750px]">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border-subtle bg-surface-page px-4 py-3 shadow-card-rest">
        <p
          className="text-xs mobile:text-sm text-neutral-600 tabular-nums"
          data-testid="product-count"
        >
          {displayTotal === 0 ? (
            isSettled ? (
              "0 products found"
            ) : (
              "Loading hardware catalogue..."
            )
          ) : (
            <>
              Showing{" "}
              <span className="font-semibold text-corewave-graphite">
                {startIndex}–{endIndex}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-corewave-graphite">
                {displayTotal}
              </span>{" "}
              {displayTotal === 1 ? "product" : "products"}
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
            {activeFilterCount > 0 && (
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-corewave-blue px-1 font-mono text-[10px] text-white tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>

          <SortSelect currencyCode={currencyCode} />
        </div>
      </div>

      {!displayItems.length && !isSettled ? (
        <SkeletonProductGrid count={12} />
      ) : displayItems.length === 0 ? (
        <div className="rounded-card border border-border-subtle bg-surface-page p-10 text-center shadow-card-rest">
          <p className="text-sm font-semibold text-corewave-graphite">
            No products match these filters.
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Clear one or more filters to view all available hardware.
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-4 inline-flex h-9 items-center rounded-control bg-corewave-blue px-4 text-xs font-semibold text-white hover:bg-corewave-blue-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <ul
          className="grid grid-cols-1 tablet:grid-cols-2 small:grid-cols-3 large:grid-cols-4 gap-4 w-full"
          data-testid="products-list"
        >
          {displayItems.map((hit, idx) => (
            <li key={hit.objectID}>
              <ProductHitCard
                hit={hit}
                currencyCode={currencyCode}
                priority={idx < 2}
              />
            </li>
          ))}
        </ul>
      )}

      <SearchPagination
        fallbackNbPages={
          usingSsrFallback ? Math.ceil(displayTotal / perPage) : 0
        }
      />

      <PlpMobileFilterDrawer
        isOpen={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
      >
        {mobileFiltersOpen && (
          <SearchFacetAccordion currencyCode={currencyCode} />
        )}
      </PlpMobileFilterDrawer>
    </div>
  )
}

export default SearchResults
