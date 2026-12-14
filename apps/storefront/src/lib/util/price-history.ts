import { convertToLocale } from "./money"

export interface PriceDropInfo {
  hasDrop: boolean
  wasAmount: number | null
  formattedWasPrice: string | null
  savingsAmount: number
  formattedSavings: string | null
  discountPercent: number
}

/**
 * Computes a verified "Was $X" price-drop indicator from either:
 * 1. Native Medusa sale price lists (`originalAmount > currentAmount`), OR
 * 2. Product/variant `metadata.previous_price_aud` recorded before a price drop.
 */
export function resolvePriceDrop({
  currentAmount,
  originalAmount,
  previousPriceMeta,
  currencyCode = "aud",
}: {
  currentAmount?: number | null
  originalAmount?: number | null
  previousPriceMeta?: unknown
  currencyCode?: string
}): PriceDropInfo {
  const empty: PriceDropInfo = {
    hasDrop: false,
    wasAmount: null,
    formattedWasPrice: null,
    savingsAmount: 0,
    formattedSavings: null,
    discountPercent: 0,
  }

  if (typeof currentAmount !== "number" || !Number.isFinite(currentAmount) || currentAmount <= 0) {
    return empty
  }

  const metaNum =
    typeof previousPriceMeta === "number"
      ? previousPriceMeta
      : typeof previousPriceMeta === "string" && previousPriceMeta.trim()
      ? Number(previousPriceMeta)
      : NaN

  const nativeWas =
    typeof originalAmount === "number" &&
    Number.isFinite(originalAmount) &&
    originalAmount > currentAmount
      ? originalAmount
      : null

  const metaWas =
    currencyCode.toLowerCase() === "aud" &&
    Number.isFinite(metaNum) &&
    metaNum > currentAmount
      ? metaNum
      : null

  const wasAmount = nativeWas ?? metaWas
  if (!wasAmount || wasAmount <= currentAmount) {
    return empty
  }

  const savingsAmount = Number((wasAmount - currentAmount).toFixed(2))
  const discountPercent = Math.round(((wasAmount - currentAmount) / wasAmount) * 100)

  if (discountPercent <= 0 || savingsAmount <= 0) {
    return empty
  }

  return {
    hasDrop: true,
    wasAmount,
    formattedWasPrice: convertToLocale({
      amount: wasAmount,
      currency_code: currencyCode,
    }),
    savingsAmount,
    formattedSavings: convertToLocale({
      amount: savingsAmount,
      currency_code: currencyCode,
    }),
    discountPercent,
  }
}
