"use client"

import { PageTransition } from "@/lib/motion"
import { PRODUCT_INDEX_NAME, searchClient } from "@/lib/search-client"
import type { ProductHit } from "@/modules/layout/components/search/hit"
import SkeletonProductGrid from "@/modules/skeletons/templates/skeleton-product-grid"
import AppliedRefinements from "@/modules/store/components/search/applied-refinements"
import ProductHitCard from "@/modules/store/components/search/product-hit-card"
import SearchRefinements from "@/modules/store/components/search/search-refinements"
import SearchResults from "@/modules/store/components/search/search-results"
import StoreBreadcrumb from "@/modules/store/components/store-breadcrumb"
import type { SearchClient } from "instantsearch.js"
import { Suspense } from "react"
import { Configure, InstantSearch } from "react-instantsearch"

const HITS_PER_PAGE = 12

function SsrStoreFallback({
  currencyCode,
  initialHits,
  initialNbHits,
}: {
  currencyCode: string
  initialHits?: ProductHit[]
  initialNbHits?: number
}) {
  const hits = initialHits ?? []
  const total = initialNbHits ?? hits.length

  return (
    <div className="flex flex-col small:flex-row small:items-start gap-6">
      <aside
        aria-label="Store product filters"
        className="hidden small:block w-[272px] large:w-[296px] shrink-0 [overflow-anchor:none] min-h-[2120px] large:min-h-[1550px]"
      >
        <div className="rounded-card border border-border-subtle bg-surface-page shadow-card-rest overflow-hidden p-4 min-h-[960px]">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-neutral-600">
            Filter Hardware
          </span>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col gap-4 [overflow-anchor:none] min-h-[1450px] small:min-h-[2120px] large:min-h-[1550px]">
        <div className="flex items-center justify-between gap-3 rounded-card border border-border-subtle bg-surface-page px-4 py-3 shadow-card-rest min-h-[58px]">
          <p className="text-xs mobile:text-sm text-neutral-600 tabular-nums">
            {total > 0
              ? `Showing 1–${Math.min(hits.length, HITS_PER_PAGE)} of ${total} products`
              : "Loading hardware catalogue..."}
          </p>
        </div>

        {hits.length > 0 ? (
          <ul
            className="grid grid-cols-1 tablet:grid-cols-2 small:grid-cols-3 large:grid-cols-4 gap-4 w-full"
            data-testid="products-list"
          >
            {hits.map((hit, idx) => (
              <li key={hit.objectID}>
                <ProductHitCard
                  hit={hit}
                  currencyCode={currencyCode}
                  priority={idx < 2}
                />
              </li>
            ))}
          </ul>
        ) : (
          <SkeletonProductGrid count={HITS_PER_PAGE} />
        )}
      </div>
    </div>
  )
}

const SearchStoreTemplate = ({
  currencyCode,
  initialHits,
  initialNbHits,
}: {
  currencyCode: string
  initialHits?: ProductHit[]
  initialNbHits?: number
}) => (
  <PageTransition className="bg-surface-subtle min-h-[70vh]">
    <div
      className="flex flex-col py-6 content-container gap-5"
      data-testid="category-container"
    >
      <div className="border-b border-border-subtle pb-4">
        <StoreBreadcrumb />
      </div>

      <div className="min-h-[1650px] small:min-h-[2350px] large:min-h-[1750px] [overflow-anchor:none]">
        <Suspense
          fallback={
            <SsrStoreFallback
              currencyCode={currencyCode}
              initialHits={initialHits}
              initialNbHits={initialNbHits}
            />
          }
        >
          <InstantSearch
            indexName={PRODUCT_INDEX_NAME}
            searchClient={searchClient as unknown as SearchClient}
            routing
            future={{ preserveSharedStateOnUnmount: true }}
          >
            <Configure hitsPerPage={HITS_PER_PAGE} />

            <div className="flex flex-col small:flex-row small:items-start gap-6">
              <SearchRefinements currencyCode={currencyCode} />
              <div className="flex-1 min-w-0 flex flex-col gap-4">
                <AppliedRefinements currencyCode={currencyCode} />
                <SearchResults
                  currencyCode={currencyCode}
                  initialHits={initialHits}
                  initialNbHits={initialNbHits}
                />
              </div>
            </div>
          </InstantSearch>
        </Suspense>
      </div>
    </div>
  </PageTransition>
)

export default SearchStoreTemplate
