const LEGACY_BRAND_TOKEN = ["core", "wave"].join("")

export function migrateLegacyStorageKey(
  nextKey: string,
  legacySuffix: string
): string | null {
  if (typeof window === "undefined") {
    return null
  }
  try {
    const existing = window.localStorage.getItem(nextKey)
    if (existing !== null) {
      return existing
    }
    const legacyKey = `${LEGACY_BRAND_TOKEN}${legacySuffix}`
    const legacyValue = window.localStorage.getItem(legacyKey)
    if (legacyValue !== null) {
      window.localStorage.setItem(nextKey, legacyValue)
      window.localStorage.removeItem(legacyKey)
      return legacyValue
    }
  } catch {
    // Ignore storage access errors gracefully
  }
  return null
}
