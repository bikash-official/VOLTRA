import "server-only"

import { sdk } from "@/lib/config"
import type { ProductHit } from "@/modules/layout/components/search/hit"

export interface InitialStoreSearchPayload {
  hits: ProductHit[]
  nbHits: number
}

/**
 * Fetches initial unfiltered catalogue page-1 hits during SSR so /store renders
 * product cards & priority thumbnails immediately without a client round-trip wait.
 */
export async function fetchInitialStoreSearch(
  hitsPerPage = 12
): Promise<InitialStoreSearchPayload | null> {
  try {
    const response = await sdk.client.fetch<{
      results?: Array<{
        hits?: Array<{ id?: string; document?: Record<string, unknown> }>
        metadata?: { count?: number }
      }>
    }>("/store/search", {
      method: "POST",
      body: {
        queries: [
          {
            entity: "product",
            pagination: { skip: 0, take: hitsPerPage },
            search_options: { count: "exact" },
          },
        ],
      },
    })

    const firstResult = response?.results?.[0]
    if (!firstResult?.hits) {
      return null
    }

    const hits: ProductHit[] = firstResult.hits.map((entry) => {
      const doc =
        entry.document && typeof entry.document === "object"
          ? entry.document
          : (entry as Record<string, unknown>)
      return {
        ...doc,
        objectID: String(entry.id ?? doc.id ?? ""),
      } as ProductHit
    })

    return {
      hits,
      nbHits:
        typeof firstResult.metadata?.count === "number"
          ? firstResult.metadata.count
          : hits.length,
    }
  } catch {
    return null
  }
}
