/**
 * Pure search currency helpers shared by the storefront search client and tests.
 * Keep in sync with `PRICE_CURRENCIES` in `apps/backend/src/search/helpers/pricing.ts`.
 */
export const SEARCH_PRICE_CURRENCIES = ["aud", "usd", "eur"] as const

export type IndexedPriceCurrency = (typeof SEARCH_PRICE_CURRENCIES)[number]

export type PriceField =
  | "min_price"
  | "max_price"
  | "original_price"
  | "on_sale"

export const isIndexedCurrency = (
  currencyCode?: string | null
): currencyCode is IndexedPriceCurrency => {
  if (!currencyCode) {
    return false
  }
  return (SEARCH_PRICE_CURRENCIES as readonly string[]).includes(
    currencyCode.toLowerCase()
  )
}

/**
 * Returns the normalized currency code if it is indexed, or null when the
 * index does not carry prices for this currency (never silently falls back to
 * another currency such as EUR).
 */
export const indexedCurrency = (
  currencyCode?: string | null
): IndexedPriceCurrency | null => {
  const code = currencyCode?.toLowerCase().trim()
  return isIndexedCurrency(code) ? code : null
}

export const tryPriceAttribute = (
  field: PriceField,
  currencyCode?: string | null
): string | null => {
  const indexed = indexedCurrency(currencyCode)
  return indexed ? `${field}_${indexed}` : null
}

export const priceAttribute = (field: PriceField, currencyCode: string) => {
  const indexed = indexedCurrency(currencyCode)
  if (!indexed) {
    throw new Error(
      `Currency "${currencyCode}" is not configured in SEARCH_PRICE_CURRENCIES (${SEARCH_PRICE_CURRENCIES.join(", ")}).`
    )
  }
  return `${field}_${indexed}`
}
