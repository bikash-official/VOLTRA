import type { PlpFilterState } from "@/lib/util/plp-filters"
import type {
  StoreCouponDto,
  StorePrebuiltRecipe,
} from "@/lib/data/phase-10-4e"
import { getCollectionCampaignMeta } from "@/lib/util/collections"
import { PageTransition } from "@/lib/motion"
import CollectionBreadcrumb from "@/modules/collections/collection-breadcrumb"
import PrebuiltRecipesShelf from "@/modules/collections/components/prebuilt-recipes-shelf"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import DealCountdown from "@/modules/deals/components/deal-countdown"
import SkeletonProductGrid from "@/modules/skeletons/templates/skeleton-product-grid"
import PaginatedProducts from "@/modules/store/templates/paginated-products"
import { Tag } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { Suspense } from "react"

export default function CollectionTemplate({
  collection,
  categories,
  filterState,
  countryCode,
  activeCoupons = [],
  prebuilts = [],
}: {
  collection: HttpTypes.StoreCollection
  categories?: HttpTypes.StoreProductCategory[]
  filterState: PlpFilterState
  countryCode: string
  activeCoupons?: StoreCouponDto[]
  prebuilts?: StorePrebuiltRecipe[]
}) {
  const campaign = getCollectionCampaignMeta(
    collection.handle || "",
    collection.title
  )
  const matchedCoupon = activeCoupons[0] ?? null
  const dynamicPromoBanner = matchedCoupon
    ? `Use Code: ${matchedCoupon.code}${
        matchedCoupon.type === "percent"
          ? ` & Get ${matchedCoupon.value}% OFF`
          : matchedCoupon.type === "fixed"
          ? ` & Save $${matchedCoupon.value} AUD`
          : ""
      }`
    : null

  return (
    <PageTransition className="bg-surface-subtle min-h-[70vh]">
      <div className="flex flex-col py-6 content-container gap-5">
        <div className="border-b border-border-subtle pb-4">
          <CollectionBreadcrumb collection={collection} />
        </div>

        {/* Campaign Banner */}
        <section className="rounded-card border border-border-subtle bg-gradient-to-r from-corewave-navy via-corewave-graphite to-corewave-slate p-6 text-white shadow-card-rest">
          <div className="flex flex-col small:flex-row small:items-end justify-between gap-4">
            <div className="flex flex-col gap-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-corewave-cyan/35 bg-corewave-cyan/10 px-3 py-0.5 w-fit font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-corewave-cyan">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{campaign.badge}</span>
              </div>
              <h1 className="text-2xl small:text-3xl font-bold tracking-tight">
                {campaign.title}
              </h1>
              <p className="text-xs small:text-sm text-slate-300 leading-relaxed">
                {campaign.description}
              </p>
            </div>

            <div className="flex flex-col items-start small:items-end gap-2 shrink-0">
              {campaign.hasCountdown && <DealCountdown />}
              {dynamicPromoBanner && (
                <div
                  className="rounded-control border border-corewave-cyan/50 bg-corewave-cyan/15 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wide text-corewave-cyan"
                  data-testid="combo-promo-banner"
                >
                  {dynamicPromoBanner}
                </div>
              )}
              <LocalizedClientLink
                href="/deals"
                className="text-xs font-medium text-slate-300 hover:text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan rounded"
              >
                All Deals &amp; Promotions →
              </LocalizedClientLink>
            </div>
          </div>
        </section>

        {prebuilts.length > 0 && (
          <PrebuiltRecipesShelf recipes={prebuilts} countryCode={countryCode} />
        )}

        {collection.id ? (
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
              collectionId={collection.id}
              categories={categories}
              countryCode={countryCode}
            />
          </Suspense>
        ) : (
          <div className="rounded-card border border-border-subtle bg-surface-page p-10 text-center shadow-card-rest">
            <p className="text-sm font-semibold text-corewave-graphite">
              No active hardware listings in {campaign.title} yet.
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Explore active campaigns on the Deals hub or browse our full AU catalogue.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <LocalizedClientLink
                href="/deals"
                className="inline-flex h-9 items-center rounded-control bg-corewave-blue px-4 text-xs font-semibold text-white hover:bg-corewave-blue-hover transition-colors"
              >
                Back to Deals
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
