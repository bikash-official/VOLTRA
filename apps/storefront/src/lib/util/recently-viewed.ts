import { migrateLegacyStorageKey } from "./storage-migration"

export interface RecentlyViewedItem {
  id: string
  handle: string
  title: string
  brand: string
  thumbnail: string | null
  sku: string | null
  formattedPrice: string | null
  viewedAt: number
}

export const RECENTLY_VIEWED_STORAGE_KEY = "voltra_recently_viewed_v1"
export const MAX_RECENTLY_VIEWED = 8

export function parseRecentlyViewed(raw: string | null): RecentlyViewedItem[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (item): item is RecentlyViewedItem =>
          Boolean(item) &&
          typeof item.id === "string" &&
          typeof item.handle === "string" &&
          typeof item.title === "string"
      )
      .slice(0, MAX_RECENTLY_VIEWED)
  } catch {
    return []
  }
}

export function upsertRecentlyViewed(
  existing: RecentlyViewedItem[],
  entry: Omit<RecentlyViewedItem, "viewedAt">,
  now = Date.now()
): RecentlyViewedItem[] {
  const deduped = existing.filter((item) => item.id !== entry.id)
  return [{ ...entry, viewedAt: now }, ...deduped].slice(0, MAX_RECENTLY_VIEWED)
}

export function readRecentlyViewedFromStorage(): RecentlyViewedItem[] {
  if (typeof window === "undefined") return []
  try {
    const raw =
      migrateLegacyStorageKey(
        RECENTLY_VIEWED_STORAGE_KEY,
        "_recently_viewed_v1"
      ) ?? window.localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY)
    return parseRecentlyViewed(raw)
  } catch {
    return []
  }
}

export function recordRecentlyViewedInStorage(
  entry: Omit<RecentlyViewedItem, "viewedAt">
): RecentlyViewedItem[] {
  if (typeof window === "undefined") return []
  try {
    const current = readRecentlyViewedFromStorage()
    const next = upsertRecentlyViewed(current, entry)
    window.localStorage.setItem(
      RECENTLY_VIEWED_STORAGE_KEY,
      JSON.stringify(next)
    )
    return next
  } catch {
    return []
  }
}

export function clearRecentlyViewedStorage(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(RECENTLY_VIEWED_STORAGE_KEY)
  } catch {
    // ignore storage quota / privacy mode errors
  }
}
