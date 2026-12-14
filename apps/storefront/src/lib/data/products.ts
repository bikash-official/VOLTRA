"use server"

import { sdk } from "@/lib/config"
import { getAuthHeaders, getCacheOptions } from "@/lib/data/cookies"
import { enrichProductsWithAvailability } from "@/lib/data/inventory"
import { getRegion } from "@/lib/data/regions"
import { getOrSetServerTtlCache } from "@/lib/util/server-ttl-cache"
import { sortProducts } from "@/lib/util/sort-products"
import { SortOptions } from "@/modules/store/components/refinement-list/sort-products"
import { HttpTypes } from "@medusajs/types"

const FIVE_MIN_MS = 5 * 60 * 1000
const ONE_MIN_MS = 60 * 1000

export const getProductsById = async ({
  ids,
  regionId,
}: {
  ids: string[]
  regionId: string
}) => {
  const headers = {
    ...(await getAuthHeaders()),
  }
  const hasAuth = "authorization" in headers

  const runFetch = async () => {
    const next = {
      ...(await getCacheOptions("products")),
    }
    return sdk.client
      .fetch<{ products: HttpTypes.StoreProduct[] }>(`/store/products`, {
        credentials: "include",
        method: "GET",
        query: {
          id: ids,
          region_id: regionId,
          fields:
            "*variants,*variants.calculated_price,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder,+metadata,+tags",
        },
        headers,
        next,
      })
      .then(async ({ products }) => enrichProductsWithAvailability(products))
  }

  if (hasAuth) {
    return runFetch()
  }

  return getOrSetServerTtlCache(
    `products:ids:${regionId}:${ids.join(",")}`,
    runFetch,
    ONE_MIN_MS
  )
}

export const getProductByHandle = async (handle: string, regionId: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }
  const hasAuth = "authorization" in headers

  const runFetch = async () => {
    const next = {
      ...(await getCacheOptions("products")),
    }
    return sdk.client
      .fetch<{ products: HttpTypes.StoreProduct[] }>(`/store/products`, {
        credentials: "include",
        method: "GET",
        query: {
          handle,
          region_id: regionId,
          fields:
            "*variants.calculated_price,*variants.options,*options,*options.values,*categories,*categories.parent_category,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder,+metadata,+tags",
        },
        headers,
        next,
      })
      .then(async ({ products }) => {
        const enriched = await enrichProductsWithAvailability(products)
        return enriched[0]
      })
  }

  if (hasAuth) {
    return runFetch()
  }

  return getOrSetServerTtlCache(
    `products:handle:${regionId}:${handle}`,
    runFetch,
    ONE_MIN_MS
  )
}

export const listProducts = async ({
  pageParam = 1,
  queryParams,
  countryCode,
}: {
  pageParam?: number
  queryParams?: HttpTypes.FindParams &
    HttpTypes.StoreProductParams &
    Pick<
      HttpTypes.StoreProductListParams,
      "q" | "category_id" | "collection_id"
    >
  countryCode: string
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
}> => {
  const limit = queryParams?.limit || 12
  const _pageParam = Math.max(pageParam, 1)
  const offset = (_pageParam - 1) * limit
  const region = await getRegion(countryCode)

  if (!region) {
    return {
      response: { products: [], count: 0 },
      nextPage: null,
    }
  }

  const headers = {
    ...(await getAuthHeaders()),
  }
  const hasAuth = "authorization" in headers

  const runFetch = async () => {
    const next = {
      ...(await getCacheOptions("products")),
    }
    return sdk.client
      .fetch<{ products: HttpTypes.StoreProduct[]; count: number }>(
        `/store/products`,
        {
          credentials: "include",
          method: "GET",
          query: {
            limit,
            offset,
            region_id: region.id,
            fields:
              "*variants.calculated_price,*variants.options,*options,*options.values,*categories,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder,+metadata,+tags",
            ...queryParams,
          },
          headers,
          next,
        }
      )
      .then(async ({ products, count }) => {
        const enriched = await enrichProductsWithAvailability(products)
        const nextPage = count > offset + limit ? pageParam + 1 : null

        return {
          response: {
            products: enriched,
            count,
          },
          nextPage: nextPage,
          queryParams,
        }
      })
  }

  if (hasAuth) {
    return runFetch()
  }

  return getOrSetServerTtlCache(
    `products:list:${region.id}:${limit}:${offset}:${JSON.stringify(queryParams ?? {})}`,
    runFetch,
    FIVE_MIN_MS
  )
}

/**
 * This will fetch 100 products to the Next.js cache and sort them based on the sortBy parameter.
 * It will then return the paginated products based on the page and limit parameters.
 */
export const listProductsWithSort = async ({
  page = 0,
  queryParams,
  sortBy = "created_at",
  countryCode,
  optionValueIds,
}: {
  page?: number
  queryParams?: HttpTypes.FindParams &
    HttpTypes.StoreProductParams & { option_value_id?: string | string[] }
  sortBy?: SortOptions
  countryCode: string
  optionValueIds?: string[]
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
}> => {
  const limit = queryParams?.limit || 12

  const dedupedOptionValueIds = optionValueIds?.length
    ? Array.from(new Set(optionValueIds))
    : undefined

  const {
    response: { products },
  } = await listProducts({
    pageParam: 0,
    queryParams: {
      ...queryParams,
      ...(dedupedOptionValueIds
        ? { option_value_id: dedupedOptionValueIds }
        : {}),
      limit: 100,
    },
    countryCode,
  })

  const sortedProducts = sortProducts(products, sortBy)

  // When filtering by option_value_id, the API's `count` may not reflect the
  // filtered set in client-side sort flows that pre-fetch a page of 100.
  // Recompute count from the actual returned list so pagination is correct.
  const effectiveCount = sortedProducts.length

  const pageParam = (page - 1) * limit

  const nextPage =
    effectiveCount > pageParam + limit ? pageParam + limit : null

  const paginatedProducts = sortedProducts.slice(pageParam, pageParam + limit)

  return {
    response: {
      products: paginatedProducts,
      count: effectiveCount,
    },
    nextPage,
    queryParams,
  }
}
