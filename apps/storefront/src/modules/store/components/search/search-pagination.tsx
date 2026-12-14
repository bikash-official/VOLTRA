"use client"

import { clx } from "@medusajs/ui"
import { usePagination } from "react-instantsearch"

const SearchPagination = ({
  fallbackNbPages = 0,
}: {
  fallbackNbPages?: number
}) => {
  const { pages, currentRefinement, nbPages, refine, isFirstPage, isLastPage } =
    usePagination({ padding: 2 })

  const effectiveNbPages = nbPages > 0 ? nbPages : fallbackNbPages

  if (effectiveNbPages <= 1) {
    return null
  }

  const effectivePages =
    pages.length > 0
      ? pages
      : Array.from({ length: Math.min(effectiveNbPages, 5) }, (_, i) => i)

  const pageButton = (page: number, label: string | number) => {
    const isCurrent = page === currentRefinement

    return (
      <button
        key={`page-${page}`}
        type="button"
        className={clx(
          "inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-control px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
          isCurrent
            ? "bg-corewave-graphite text-white"
            : "text-neutral-700 hover:bg-surface-muted hover:text-corewave-graphite"
        )}
        disabled={isCurrent}
        onClick={() => refine(page)}
      >
        {label}
      </button>
    )
  }

  const ellipsis = (key: string) => (
    <span
      key={key}
      className="inline-flex h-8 min-w-[24px] items-center justify-center text-sm text-neutral-500 cursor-default"
    >
      ...
    </span>
  )

  const showsFirst = effectivePages.includes(0)
  const showsLast = effectivePages.includes(effectiveNbPages - 1)

  return (
    <div className="flex justify-center w-full mt-12">
      <div className="flex gap-2 items-center" data-testid="product-pagination">
        {!isFirstPage && nbPages > 0 && (
          <button
            type="button"
            aria-label="Previous page"
            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-control text-lg text-neutral-700 hover:bg-surface-muted hover:text-corewave-graphite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            onClick={() => refine(currentRefinement - 1)}
          >
            &lsaquo;
          </button>
        )}

        {!showsFirst && pageButton(0, 1)}
        {!showsFirst && !effectivePages.includes(1) && ellipsis("ellipsis-start")}

        {effectivePages.map((page) => pageButton(page, page + 1))}

        {!showsLast &&
          !effectivePages.includes(effectiveNbPages - 2) &&
          ellipsis("ellipsis-end")}
        {!showsLast && pageButton(effectiveNbPages - 1, effectiveNbPages)}

        {!isLastPage && nbPages > 0 && (
          <button
            type="button"
            aria-label="Next page"
            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-control text-lg text-neutral-700 hover:bg-surface-muted hover:text-corewave-graphite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            onClick={() => refine(currentRefinement + 1)}
          >
            &rsaquo;
          </button>
        )}
      </div>
    </div>
  )
}

export default SearchPagination
