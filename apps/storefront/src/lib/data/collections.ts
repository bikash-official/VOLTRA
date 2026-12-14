"use server"

import { sdk } from "@/lib/config"
import { getOrSetServerTtlCache } from "@/lib/util/server-ttl-cache"
import { HttpTypes } from "@medusajs/types"

const TEN_MIN_MS = 10 * 60 * 1000

export const retrieveCollection = async (id: string) => {
  return getOrSetServerTtlCache(
    `collections:id:${id}`,
    () =>
      sdk.client
        .fetch<{ collection: HttpTypes.StoreCollection }>(
          `/store/collections/${id}`,
          { next: { revalidate: 600 } }
        )
        .then(({ collection }) => collection),
    TEN_MIN_MS
  )
}

export const listCollections = async (
  queryParams: Record<string, string> = {}
): Promise<{ collections: HttpTypes.StoreCollection[]; count: number }> => {
  const normalized = {
    limit: queryParams.limit || "100",
    offset: queryParams.offset || "0",
    ...queryParams,
  }
  const cacheKey = `collections:list:${JSON.stringify(normalized)}`

  return getOrSetServerTtlCache(
    cacheKey,
    () =>
      sdk.client
        .fetch<{ collections: HttpTypes.StoreCollection[]; count: number }>(
          "/store/collections",
          {
            query: normalized,
            next: { revalidate: 600 },
          }
        )
        .then(({ collections }) => ({ collections, count: collections.length })),
    TEN_MIN_MS
  )
}

export const getCollectionByHandle = async (
  handle: string
): Promise<HttpTypes.StoreCollection | null> => {
  return getOrSetServerTtlCache(
    `collections:handle:${handle}`,
    () =>
      sdk.client
        .fetch<HttpTypes.StoreCollectionListResponse>(`/store/collections`, {
          query: { handle },
          next: { revalidate: 600 },
        })
        .then(({ collections }) => collections[0] ?? null)
        .catch(() => null),
    TEN_MIN_MS
  )
}
