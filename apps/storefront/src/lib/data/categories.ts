"use server"

import { sdk } from "@/lib/config"
import { getOrSetServerTtlCache } from "@/lib/util/server-ttl-cache"
import { HttpTypes } from "@medusajs/types"
import { cache } from "react"

const ONE_HOUR_MS = 60 * 60 * 1000
const FIFTEEN_MIN_MS = 15 * 60 * 1000

const fetchCategoriesDeduped = cache(
  async (
    limit: number,
    fields: string,
    extraQueryJson: string
  ): Promise<HttpTypes.StoreProductCategory[]> => {
    const cacheKey = `categories:list:${limit}:${fields}:${extraQueryJson}`
    return getOrSetServerTtlCache(
      cacheKey,
      async () => {
        const extraQuery = extraQueryJson ? JSON.parse(extraQueryJson) : {}
        const { product_categories } = await sdk.client.fetch<{
          product_categories: HttpTypes.StoreProductCategory[]
        }>("/store/product-categories", {
          query: {
            fields,
            limit,
            ...extraQuery,
          },
          next: { revalidate: 3600 },
        })
        return product_categories
      },
      ONE_HOUR_MS
    )
  }
)

export const listCategories = async (
  query?: Record<string, any>
): Promise<HttpTypes.StoreProductCategory[]> => {
  const limit = Number(query?.limit || 100)
  const fields =
    typeof query?.fields === "string" && query.fields
      ? query.fields
      : "id,name,handle,parent_category_id,*category_children,*parent_category"

  const extra = { ...(query ?? {}) }
  delete extra.limit
  delete extra.fields

  return fetchCategoriesDeduped(
    limit,
    fields,
    Object.keys(extra).length > 0 ? JSON.stringify(extra) : ""
  )
}

export const getCategoryByHandle = async (
  categoryHandle: string[]
): Promise<HttpTypes.StoreProductCategory> => {
  const handle = `${categoryHandle.join("/")}`

  return getOrSetServerTtlCache(
    `categories:handle:${handle}`,
    async () => {
      const { product_categories } =
        await sdk.client.fetch<HttpTypes.StoreProductCategoryListResponse>(
          `/store/product-categories`,
          {
            query: {
              fields: "*category_children, *products",
              handle,
            },
            next: { revalidate: 900 },
          }
        )
      return product_categories[0]
    },
    FIFTEEN_MIN_MS
  )
}
