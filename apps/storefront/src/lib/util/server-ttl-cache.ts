const DEFAULT_TTL_MS = 60 * 60 * 1000 // 1 hour

interface CacheEntry<T> {
  value: T
  expiresAt: number
}

interface TtlCacheStore {
  values: Map<string, CacheEntry<unknown>>
  inflight: Map<string, Promise<unknown>>
}

const GLOBAL_CACHE_KEY = "__voltraStorefrontServerTtlCache"

function getCacheStore(): TtlCacheStore {
  const globalObj = globalThis as typeof globalThis & {
    [GLOBAL_CACHE_KEY]?: TtlCacheStore
  }
  if (!globalObj[GLOBAL_CACHE_KEY]) {
    globalObj[GLOBAL_CACHE_KEY] = {
      values: new Map(),
      inflight: new Map(),
    }
  }
  return globalObj[GLOBAL_CACHE_KEY]
}

/**
 * Caches read-heavy storefront metadata (category trees, brand directory, regions,
 * merchandising slices) in memory across SSR requests to prevent repeated DB round-trips.
 */
export async function getOrSetServerTtlCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs: number = DEFAULT_TTL_MS
): Promise<T> {
  const store = getCacheStore()
  const now = Date.now()
  const cached = store.values.get(key) as CacheEntry<T> | undefined

  if (cached && cached.expiresAt > now) {
    return cached.value
  }

  const existingInflight = store.inflight.get(key) as Promise<T> | undefined
  if (existingInflight) {
    return existingInflight
  }

  const promise = fetcher()
    .then((result) => {
      store.values.set(key, {
        value: result,
        expiresAt: Date.now() + ttlMs,
      })
      return result
    })
    .catch((err) => {
      if (cached) {
        return cached.value
      }
      throw err
    })
    .finally(() => {
      store.inflight.delete(key)
    })

  store.inflight.set(key, promise)
  return promise
}

export function clearServerTtlCache(prefix?: string): void {
  const store = getCacheStore()
  if (!prefix) {
    store.values.clear()
    return
  }
  for (const key of store.values.keys()) {
    if (key.startsWith(prefix)) {
      store.values.delete(key)
    }
  }
}
