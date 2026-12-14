import { listProducts } from "@/lib/data/products"
import { getRegion } from "@/lib/data/regions"
import {
  buildPlpFacets,
  filterProductsByPlpState,
  normalizeSortOption,
  type PlpFilterState,
} from "@/lib/util/plp-filters"
import { sortProducts, type SortOptions } from "@/lib/util/sort-products"
import ProductPreview from "@/modules/products/components/product-preview"
import { Pagination } from "@/modules/store/components/pagination"
import { PlpFilterSidebar } from "@/modules/store/components/plp-filter-sidebar"
import { PlpToolbar } from "@/modules/store/components/plp-toolbar"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"

const PRODUCT_LIMIT = 12

type PaginatedProductsParams = {
  limit: number
  collection_id?: string[]
  category_id?: string[]
  id?: string[]
  order?: string
  option_value_id?: string | string[]
}

export default async function PaginatedProducts({
  sortBy,
  page,
  collectionId,
  categoryId,
  productsIds,
  countryCode,
  optionValueIds,
  filterState,
  categories,
  currentCategory,
}: {
  sortBy?: SortOptions
  page: number
  collectionId?: string
  categoryId?: string
  productsIds?: string[]
  countryCode: string
  optionValueIds?: string[]
  filterState?: PlpFilterState
  categories?: HttpTypes.StoreProductCategory[]
  currentCategory?: HttpTypes.StoreProductCategory
}) {
  const resolvedFilters: PlpFilterState = filterState ?? {
    sort: normalizeSortOption(sortBy),
    brands: [],
    minPrice: null,
    maxPrice: null,
    stock: [],
    specs: [],
    page,
  }

  const queryParams: PaginatedProductsParams = {
    limit: 100,
  }

  if (collectionId) {
    queryParams["collection_id"] = [collectionId]
  } else if (categoryId) {
    queryParams["category_id"] = [categoryId]
  }

  if (productsIds) {
    queryParams["id"] = productsIds
  }

  if (optionValueIds?.length) {
    queryParams["option_value_id"] = Array.from(new Set(optionValueIds))
  }

  const region = await getRegion(countryCode)

  if (!region) {
    return null
  }

  const {
    response: { products: allProducts },
  } = await listProducts({
    pageParam: 1,
    queryParams,
    countryCode,
  })

  const facets = buildPlpFacets(allProducts)
  const filteredProducts = filterProductsByPlpState(allProducts, resolvedFilters)
  const sortedProducts = sortProducts(filteredProducts, resolvedFilters.sort)

  const totalCount = sortedProducts.length
  const totalPages = Math.max(1, Math.ceil(totalCount / PRODUCT_LIMIT))
  const currentPage = Math.min(Math.max(1, resolvedFilters.page), totalPages)
  const offset = (currentPage - 1) * PRODUCT_LIMIT
  const paginatedProducts = sortedProducts.slice(offset, offset + PRODUCT_LIMIT)

  const startIndex = totalCount === 0 ? 0 : offset + 1
  const endIndex = Math.min(offset + paginatedProducts.length, totalCount)

  return (
    <div className="flex flex-col small:flex-row small:items-start gap-6">
      <PlpFilterSidebar
        facets={facets}
        filters={resolvedFilters}
        currencyCode={region.currency_code}
        categories={categories}
        currentCategory={currentCategory}
      />

      <div className="flex-1 min-w-0 flex flex-col gap-4">
        <PlpToolbar
          totalCount={totalCount}
          startIndex={startIndex}
          endIndex={endIndex}
          facets={facets}
          filters={resolvedFilters}
          currencyCode={region.currency_code}
          categories={categories}
          currentCategory={currentCategory}
        />

        {paginatedProducts.length > 0 ? (
          <ul
            className="grid grid-cols-1 tablet:grid-cols-2 small:grid-cols-3 large:grid-cols-4 gap-4 w-full"
            data-testid="products-list"
          >
            {paginatedProducts.map((p, idx) => (
              <li key={p.id}>
                <ProductPreview
                  product={p}
                  region={region}
                  priority={idx < 2}
                />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-card border border-border-subtle bg-surface-page p-10 text-center shadow-card-rest">
            <p className="text-sm font-semibold text-voltra-dark">
              No hardware matches the active filters.
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Try widening your price range or clearing a brand or specification
              filter.
            </p>
            <LocalizedClientLink
              href={
                currentCategory
                  ? `/categories/${currentCategory.handle}`
                  : "/store"
              }
              className="mt-4 inline-flex h-9 items-center rounded-control bg-voltra-cyan px-4 text-xs font-semibold text-voltra-black hover:bg-voltra-cyan-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              Reset Filters
            </LocalizedClientLink>
          </div>
        )}

        {totalPages > 1 && (
          <Pagination
            data-testid="product-pagination"
            page={currentPage}
            totalPages={totalPages}
          />
        )}
      </div>
    </div>
  )
}
