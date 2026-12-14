import type { PlpFilterState } from "@/lib/util/plp-filters"
import { PageTransition } from "@/lib/motion"
import CategoryBreadcrumb from "@/modules/categories/category-breadcrumb"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SkeletonProductGrid from "@/modules/skeletons/templates/skeleton-product-grid"
import PaginatedProducts from "@/modules/store/templates/paginated-products"
import { ArrowUturnLeft } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { Container, Text } from "@medusajs/ui"
import { notFound } from "next/navigation"
import { Suspense } from "react"

export default function CategoryTemplate({
  categories,
  currentCategory,
  filterState,
  countryCode,
}: {
  categories: HttpTypes.StoreProductCategory[]
  currentCategory: HttpTypes.StoreProductCategory
  filterState: PlpFilterState
  countryCode: string
}) {
  if (!currentCategory || !countryCode) notFound()

  return (
    <PageTransition className="bg-surface-subtle min-h-[70vh]">
      <div
        className="flex flex-col py-6 content-container gap-5"
        data-testid="category-container"
      >
        <div className="flex flex-col gap-1.5 border-b border-border-subtle pb-4">
          <CategoryBreadcrumb
            categories={categories}
            category={currentCategory}
          />
          {currentCategory.description && (
            <p className="text-sm text-neutral-600 max-w-2xl">
              {currentCategory.description}
            </p>
          )}
        </div>

        {currentCategory.products?.length === 0 ? (
          <Container className="flex flex-col gap-3 justify-center text-center items-center py-12 text-sm text-neutral-500 rounded-card border border-border-subtle bg-surface-page">
            <Text className="font-semibold text-corewave-graphite">
              No products found for this category.
            </Text>
            <LocalizedClientLink
              href="/store"
              className="inline-flex h-9 items-center gap-2 rounded-control border border-border-subtle bg-surface-subtle px-4 text-xs font-semibold text-corewave-graphite hover:border-corewave-blue hover:text-corewave-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <span>Browse all hardware</span>
              <ArrowUturnLeft className="w-4 h-4" />
            </LocalizedClientLink>
          </Container>
        ) : (
          <Suspense
            fallback={
              <div className="flex flex-col small:flex-row gap-6">
                <div className="hidden small:block w-[272px] large:w-[296px] h-[460px] shrink-0 rounded-card bg-surface-muted animate-pulse" />
                <div className="flex-1">
                  <SkeletonProductGrid
                    count={currentCategory.products?.length}
                  />
                </div>
              </div>
            }
          >
            <PaginatedProducts
              page={filterState.page}
              sortBy={filterState.sort}
              filterState={filterState}
              categoryId={currentCategory.id}
              categories={categories}
              currentCategory={currentCategory}
              countryCode={countryCode}
            />
          </Suspense>
        )}
      </div>
    </PageTransition>
  )
}
