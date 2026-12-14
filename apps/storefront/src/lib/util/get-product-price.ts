import { HttpTypes } from "@medusajs/types"
import { getPercentageDiff } from "./get-precentage-diff"
import { convertToLocale } from "./money"

export type PriceListTypeValue = "sale" | "override" | "default"

export type VariantPrice = {
  calculated_price_number: number
  calculated_price: string
  original_price_number: number
  original_price: string
  currency_code: string
  price_type: PriceListTypeValue
  percentage_diff: string
  is_tax_inclusive: boolean
}

type PricedVariant = HttpTypes.StoreProductVariant & {
  calculated_price?: HttpTypes.StoreCalculatedPrice | null
}

function normalizePriceListType(rawType?: string | null): PriceListTypeValue {
  if (rawType === "sale" || rawType === "override") {
    return rawType
  }
  return "default"
}

export const getPricesForVariant = (
  variant?: PricedVariant | null
): VariantPrice | null => {
  const calc = variant?.calculated_price
  if (!calc || calc.calculated_amount == null) {
    return null
  }

  const calculatedAmount = Number(calc.calculated_amount)
  const originalAmount =
    calc.original_amount != null ? Number(calc.original_amount) : calculatedAmount
  const currencyCode = calc.currency_code || "AUD"
  const rawPriceListType = calc.calculated_price?.price_list_type

  return {
    calculated_price_number: calculatedAmount,
    calculated_price: convertToLocale({
      amount: calculatedAmount,
      currency_code: currencyCode,
    }),
    original_price_number: originalAmount,
    original_price: convertToLocale({
      amount: originalAmount,
      currency_code: currencyCode,
    }),
    currency_code: currencyCode,
    price_type: normalizePriceListType(rawPriceListType),
    percentage_diff: getPercentageDiff(originalAmount, calculatedAmount),
    is_tax_inclusive: Boolean(calc.is_calculated_price_tax_inclusive),
  }
}

export function getProductPrice({
  product,
  variantId,
}: {
  product: HttpTypes.StoreProduct
  variantId?: string
}) {
  if (!product || !product.id) {
    throw new Error("No product provided")
  }

  const pricedVariants = (product.variants ?? []) as PricedVariant[]

  const cheapestPrice = () => {
    if (!pricedVariants.length) {
      return null
    }

    const cheapestVariant = pricedVariants
      .filter((v) => v.calculated_price?.calculated_amount != null)
      .sort((a, b) => {
        const aAmt = Number(a.calculated_price?.calculated_amount ?? 0)
        const bAmt = Number(b.calculated_price?.calculated_amount ?? 0)
        return aAmt - bAmt
      })[0]

    return getPricesForVariant(cheapestVariant)
  }

  const variantPrice = () => {
    if (!variantId) {
      return null
    }

    const variant = pricedVariants.find(
      (v) => v.id === variantId || v.sku === variantId
    )

    return getPricesForVariant(variant)
  }

  return {
    product,
    cheapestPrice: cheapestPrice(),
    variantPrice: variantPrice(),
  }
}
