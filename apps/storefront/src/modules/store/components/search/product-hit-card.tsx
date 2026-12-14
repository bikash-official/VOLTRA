"use client"

import { convertToLocale, getTaxDisplayLabel } from "@/lib/util/money"
import { hitPricing, type ProductHit } from "@/modules/layout/components/search/hit"
import ProductCard from "@/modules/products/components/product-card"

const ProductHitCard = ({
  hit,
  currencyCode,
  priority = false,
}: {
  hit: ProductHit
  currencyCode: string
  priority?: boolean
}) => {
  // Without a handle there's no product page to link to.
  if (!hit.handle) {
    return null
  }

  const pricing = hitPricing(hit, currencyCode)
  const format = (value: number) =>
    pricing.currency_code
      ? convertToLocale({ amount: value, currency_code: pricing.currency_code })
      : ""

  const max = pricing.max_price ?? pricing.min_price
  const isRange = pricing.min_price !== null && (max ?? 0) > pricing.min_price

  const formattedPrice =
    pricing.min_price !== null && pricing.currency_code
      ? isRange
        ? `${format(pricing.min_price)} – ${format(max!)}`
        : format(pricing.min_price)
      : null

  const taxLabel =
    pricing.min_price !== null && pricing.currency_code
      ? getTaxDisplayLabel({
          isTaxInclusive: pricing.currency_code === "aud",
          currencyCode: pricing.currency_code,
        })
      : null

  const brandName =
    typeof hit.brand === "string" && hit.brand.trim()
      ? hit.brand.trim()
      : Array.isArray(hit.category) && hit.category.length > 0
      ? String(hit.category[0])
      : "CoreWave"

  const firstSku =
    Array.isArray(hit.skus) && hit.skus.length > 0 ? String(hit.skus[0]) : null

  return (
    <ProductCard
      id={String(hit.id ?? hit.objectID)}
      title={hit.title ?? "CoreWave Hardware"}
      handle={hit.handle}
      thumbnail={(hit.thumbnail as string | null) ?? null}
      brand={brandName}
      sku={firstSku}
      formattedPrice={formattedPrice}
      formattedOriginalPrice={
        !isRange && pricing.on_sale && pricing.original_price !== null
          ? format(pricing.original_price)
          : null
      }
      isOnSale={pricing.on_sale}
      discountPercentage={pricing.discount_percentage}
      taxLabel={taxLabel}
      stockLabel="Check Availability"
      stockTone="neutral"
      isRangePrice={isRange}
      priority={priority}
    />
  )
}

export default ProductHitCard
