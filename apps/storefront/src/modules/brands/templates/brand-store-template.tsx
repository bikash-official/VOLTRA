import type { BrandSummary } from "@/lib/util/brands"
import type { PlpFilterState } from "@/lib/util/plp-filters"
import { PageTransition } from "@/lib/motion"
import BrandEmblem from "@/modules/brands/components/brand-emblem"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SkeletonProductGrid from "@/modules/skeletons/templates/skeleton-product-grid"
import PaginatedProducts from "@/modules/store/templates/paginated-products"
import { HttpTypes } from "@medusajs/types"
import { Suspense } from "react"

export default function BrandStoreTemplate({
  brand,
  brandLabel,
  brandProductIds,
  categories,
  filterState,
  countryCode,
  currencyCode,
}: {
  brand: BrandSummary | null
  brandLabel: string
  brandProductIds: string[]
  categories?: HttpTypes.StoreProductCategory[]
  filterState: PlpFilterState
  countryCode: string
  currencyCode: string
}) {
  const productCount = brand?.productCount ?? brandProductIds.length

  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh]">
      <div className="content-container flex flex-col gap-5 py-6">
        {/* Breadcrumbs: Home > Brands > [Brand Name] */}
        <nav aria-label="Breadcrumb" className="border-b border-border-subtle pb-4">
          <ol className="flex items-center gap-2 text-sm text-text-muted">
            <li>
              <LocalizedClientLink
                href="/"
                className="hover:text-corewave-graphite rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                Home
              </LocalizedClientLink>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <LocalizedClientLink
                href="/brands"
                className="hover:text-corewave-graphite rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                Brands
              </LocalizedClientLink>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-medium text-corewave-graphite truncate">
              {brandLabel}
            </li>
          </ol>
        </nav>

        {/* Brand Store Hero Banner */}
        <section className="rounded-card border border-border-subtle bg-gradient-to-r from-corewave-navy via-corewave-graphite to-corewave-slate p-6 text-white shadow-card-rest">
          <div className="flex flex-col small:flex-row small:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <BrandEmblem
                accentIndex={brand?.accentIndex ?? 0}
                size="lg"
              />
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
                  Official CoreWave Brand Store
                </p>
                <h1 className="text-2xl small:text-3xl font-bold mt-0.5">
                  {brandLabel}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono text-slate-300 shrink-0 tabular-nums">
              <span className="rounded-full border border-corewave-cyan/35 bg-corewave-cyan/10 px-3 py-1 text-corewave-cyan font-semibold">
                {productCount} {productCount === 1 ? "product" : "products"}
              </span>
              <span>{currencyCode.toUpperCase()} · Incl. GST</span>
            </div>
          </div>
        </section>

        {brandProductIds.length > 0 ? (
          <Suspense
            fallback={
              <div className="flex flex-col small:flex-row gap-6">
                <div className="hidden small:block w-[272px] large:w-[296px] h-[460px] shrink-0 rounded-card bg-surface-muted animate-pulse" />
                <div className="flex-1">
                  <SkeletonProductGrid />
                </div>
              </div>
            }
          >
            <PaginatedProducts
              page={filterState.page}
              sortBy={filterState.sort}
              filterState={filterState}
              productsIds={brandProductIds}
              categories={categories}
              countryCode={countryCode}
            />
          </Suspense>
        ) : (
          <div className="rounded-card border border-border-subtle bg-surface-page p-10 text-center shadow-card-rest">
            <p className="text-sm font-semibold text-corewave-graphite">
              No products found for {brandLabel}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              This brand store currently has no active listings. Explore other manufacturers or browse the full store.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <LocalizedClientLink
                href="/brands"
                className="inline-flex h-9 items-center rounded-control bg-corewave-blue px-4 text-xs font-semibold text-white hover:bg-corewave-blue-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                Back to All Brands
              </LocalizedClientLink>
              <LocalizedClientLink
                href="/store"
                className="inline-flex h-9 items-center rounded-control border border-border-subtle px-4 text-xs font-semibold text-corewave-graphite hover:bg-surface-subtle transition-colors"
              >
                Browse All Hardware
              </LocalizedClientLink>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
