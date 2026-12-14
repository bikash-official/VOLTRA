"use server"

import { sdk } from "@/lib/config"
import { HttpTypes } from "@medusajs/types"
import { cache } from "react"
import { getCacheOptions } from "./cookies"

const fetchCategoriesDeduped = cache(
  async (
    limit: number,
    fields: string,
    extraQueryJson: string
  ): Promise<HttpTypes.StoreProductCategory[]> => {
    const next = {
      ...(await getCacheOptions("categories")),
    }
    const extraQuery = extraQueryJson ? JSON.parse(extraQueryJson) : {}

    return sdk.client
      .fetch<{ product_categories: HttpTypes.StoreProductCategory[] }>(
        "/store/product-categories",
        {
          query: {
            fields,
            limit,
            ...extraQuery,
          },
          next,
        }
      )
      .then(({ product_categories }) => product_categories)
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

  const next = {
    ...(await getCacheOptions("categories")),
  }

  return sdk.client
    .fetch<HttpTypes.StoreProductCategoryListResponse>(
      `/store/product-categories`,
      {
        query: {
          fields: "*category_children, *products",
          handle,
        },
        next,
      }
    )
    .then(({ product_categories }) => product_categories[0])
}
