import type { StorefrontVariantAvailability } from "@/lib/data/inventory"
import {
  getProductPhotoAngles,
  isTestSvgAsset,
  optimizeUnsplashUrl,
} from "@/lib/util/home-media"
import { getProductPrice } from "@/lib/util/get-product-price"
import { getTaxDisplayLabel } from "@/lib/util/money"
import { resolvePriceDrop } from "@/lib/util/price-history"
import type {
  ProductCardProps,
  StockBadgeTone,
} from "@/modules/products/components/product-card"
import { HttpTypes } from "@medusajs/types"

/**
 * Shared mapper turning a backend StoreProduct + StoreRegion into ProductCardProps.
 * Reused across Server Components (ProductPreview) and Client Carousels.
 */
export function mapStoreProductToCardProps(
  product: HttpTypes.StoreProduct,
  region: HttpTypes.StoreRegion
): ProductCardProps {
  const { cheapestPrice } = getProductPrice({ product })

  const variants = product.variants ?? []
  const hasUnmanagedVariant = variants.some(
    (variant) => variant.manage_inventory === false
  )
  const hasBackorderVariant = variants.some(
    (variant) => variant.allow_backorder === true
  )
  const inventoryQuantity = variants.reduce(
    (acc, variant) => acc + (variant?.inventory_quantity ?? 0),
    0
  )

  const resolvedMap = variants.map(
    (v) =>
      ((v.metadata as Record<string, unknown> | undefined)
        ?._voltra_availability as StorefrontVariantAvailability | undefined)
  )
  const validResolved = resolvedMap.filter(
    (r): r is StorefrontVariantAvailability => Boolean(r)
  )

  const purchasableResolved =
    validResolved.find((r) => r.state === "IN_STOCK_FAST") ??
    validResolved.find((r) => r.state === "IN_STOCK_AT_PARTNER") ??
    validResolved.find((r) => r.can_purchase) ??
    validResolved[0]

  const purchasableVariant =
    (purchasableResolved
      ? variants.find((v) => v.id === purchasableResolved.variant_id)
      : undefined) ??
    variants.find(
      (v) =>
        v.manage_inventory === false ||
        v.allow_backorder === true ||
        (v.inventory_quantity ?? 0) > 0
    ) ??
    variants[0]

  let stockTone: StockBadgeTone = "out_of_stock"
  let stockLabel = "Out of Stock"
  let canPurchase = false

  if (purchasableResolved) {
    stockTone = purchasableResolved.tone
    stockLabel = purchasableResolved.label
    canPurchase = purchasableResolved.can_purchase
  } else {
    if (hasUnmanagedVariant || inventoryQuantity > 10) {
      stockTone = "in_stock"
      stockLabel = hasUnmanagedVariant
        ? "In Stock"
        : `In Stock (${inventoryQuantity})`
    } else if (inventoryQuantity > 0) {
      stockTone = "supplier"
      stockLabel = `Low Stock (${inventoryQuantity})`
    } else if (hasBackorderVariant) {
      stockTone = "supplier"
      stockLabel = "Available at Supplier"
    }

    canPurchase = Boolean(
      purchasableVariant?.id &&
        (purchasableVariant.manage_inventory === false ||
          purchasableVariant.allow_backorder === true ||
          (purchasableVariant.inventory_quantity ?? 0) > 0)
    )
  }

  const brandName =
    typeof product.metadata?.brand === "string" && product.metadata.brand.trim()
      ? product.metadata.brand.trim()
      : product.categories?.[0]?.name || "VOLTRA"

  const variantMeta = (purchasableVariant?.metadata ??
    variants[0]?.metadata ??
    {}) as Record<string, unknown>

  const priceDrop = resolvePriceDrop({
    currentAmount: cheapestPrice?.calculated_price_number,
    originalAmount:
      cheapestPrice?.price_type === "sale"
        ? cheapestPrice.original_price_number
        : null,
    previousPriceMeta:
      variantMeta.previous_price_aud ??
      (product.metadata as Record<string, unknown> | undefined)
        ?.previous_price_aud,
    currencyCode: cheapestPrice?.currency_code ?? region.currency_code,
  })

  const isOnSale = priceDrop.hasDrop

  const taxLabel = cheapestPrice
    ? getTaxDisplayLabel({
        isTaxInclusive: cheapestPrice.is_tax_inclusive,
        currencyCode: cheapestPrice.currency_code,
      })
    : null
  const rawCondGrade =
    typeof variantMeta.condition_grade === "string"
      ? variantMeta.condition_grade
      : null
  const conditionLabel =
    rawCondGrade && rawCondGrade !== "new"
      ? typeof variantMeta.condition_label === "string" &&
        variantMeta.condition_label.trim()
        ? variantMeta.condition_label.trim()
        : rawCondGrade.replace(/_/g, " ")
      : null
  const warrantyMonths =
    typeof variantMeta.warranty_months === "number"
      ? variantMeta.warranty_months
      : null

  const rawThumbnail = product.thumbnail ?? product.images?.[0]?.url ?? null
  const primaryPhoto = getProductPhotoAngles(product)[0]
  const resolvedThumbnail =
    rawThumbnail && !isTestSvgAsset(rawThumbnail)
      ? rawThumbnail
      : primaryPhoto?.url
      ? optimizeUnsplashUrl(primaryPhoto.url, 600, 72)
      : rawThumbnail

  return {
    id: product.id,
    title: product.title,
    handle: product.handle,
    thumbnail: resolvedThumbnail,
    brand: brandName,
    sku: purchasableVariant?.sku ?? variants[0]?.sku ?? null,
    formattedPrice: cheapestPrice?.calculated_price ?? null,
    formattedOriginalPrice:
      priceDrop.formattedWasPrice ?? cheapestPrice?.original_price ?? null,
    isOnSale,
    discountPercentage: priceDrop.hasDrop
      ? priceDrop.discountPercent
      : cheapestPrice?.percentage_diff
      ? Number(cheapestPrice.percentage_diff)
      : 0,
    taxLabel,
    stockLabel,
    stockTone,
    conditionLabel,
    warrantyMonths,
    isRangePrice:
      variants.length > 1 && Boolean(cheapestPrice?.calculated_price),
    quickAdd: purchasableVariant
      ? {
          variant: purchasableVariant,
          product,
          regionId: region.id,
          canPurchase,
        }
      : undefined,
  }
}
