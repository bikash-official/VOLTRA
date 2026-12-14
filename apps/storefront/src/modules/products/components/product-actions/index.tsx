"use client"

import { useSession } from "@/lib/context/session-context"
import { useWishlist } from "@/lib/context/wishlist-store"
import { addToCartEventBus } from "@/lib/data/cart-event-bus"
import type { StorefrontVariantAvailability } from "@/lib/data/inventory"
import { getProductsById } from "@/lib/data/products"
import { MotionHeartButton, MotionScaleButton } from "@/lib/motion"
import { getProductPrice } from "@/lib/util/get-product-price"
import { getTaxDisplayLabel } from "@/lib/util/money"
import { resolvePriceDrop } from "@/lib/util/price-history"
import { CheckMini, ChevronDown, Spinner, TruckFast } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"
import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import ProductVariantsTable from "../product-variants-table"
import OptionSelect from "./option-select"

type ProductActionsProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
}

const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
)

function getInitialOptions(
  product: HttpTypes.StoreProduct
): Record<string, string | undefined> {
  const firstVariant = product.variants?.[0]
  const map: Record<string, string | undefined> = {}
  for (const ov of firstVariant?.options ?? []) {
    const title = ov.option?.title
    if (title && ov.value) {
      map[title] = ov.value
    }
  }
  return map
}

export default function ProductActions({
  product,
  region,
}: ProductActionsProps) {
  const { customer } = useSession()
  const customerId = customer?.id
  const { isWishlisted, toggleWishlist } = useWishlist()
  const [customerPrices, setCustomerPrices] = useState<{
    customerId: string
    variants: HttpTypes.StoreProductVariant[]
  } | null>(null)

  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string | undefined>
  >(() => getInitialOptions(product))
  const [quantity, setQuantity] = useState(1)
  const [buttonState, setButtonState] = useState<"idle" | "adding" | "added">(
    "idle"
  )
  const [showBulkTable, setShowBulkTable] = useState(false)

  // Client-only clock check avoids SSR/client time mismatch in dispatch estimate
  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )

  // Fetch customer-group pricing after hydration for signed-in B2B accounts
  useEffect(() => {
    if (!customerId) {
      return
    }

    getProductsById({ ids: [product.id], regionId: region.id })
      .then(([priced]) =>
        setCustomerPrices({
          customerId,
          variants: priced?.variants ?? [],
        })
      )
      .catch(() => {})
  }, [customerId, product.id, region.id])

  const pricedProduct: HttpTypes.StoreProduct = useMemo(
    () =>
      customerId && customerPrices?.customerId === customerId
        ? {
            ...product,
            variants: (product.variants ?? []).map((variant) => ({
              ...variant,
              calculated_price:
                customerPrices.variants.find((v) => v.id === variant.id)
                  ?.calculated_price ?? variant.calculated_price,
            })),
          }
        : product,
    [customerId, customerPrices, product]
  )

  const variants = useMemo(
    () => pricedProduct.variants ?? [],
    [pricedProduct.variants]
  )

  const selectedVariant = useMemo(() => {
    if (variants.length === 0) return undefined
    if (variants.length === 1) return variants[0]

    const match = variants.find((variant) => {
      const optMap: Record<string, string | undefined> = {}
      for (const ov of variant.options ?? []) {
        if (ov.option?.title) optMap[ov.option.title] = ov.value
      }
      return Object.entries(selectedOptions).every(
        ([k, val]) => !val || optMap[k] === val
      )
    })

    return match ?? variants[0]
  }, [selectedOptions, variants])

  const { variantPrice, cheapestPrice } = getProductPrice({
    product: pricedProduct,
    variantId: selectedVariant?.id,
  })
  const activePrice = variantPrice ?? cheapestPrice

  const isUnmanaged = selectedVariant?.manage_inventory === false
  const allowBackorder = selectedVariant?.allow_backorder === true
  const inventoryQty = selectedVariant?.inventory_quantity ?? 0

  const [liveAvailByVariant, setLiveAvailByVariant] = useState<
    Record<string, StorefrontVariantAvailability>
  >({})

  useEffect(() => {
    const vid = selectedVariant?.id
    if (!vid) return
    let active = true
    fetch(`/api/storefront/availability?variant_ids=${encodeURIComponent(vid)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const resolved = data?.variants?.[vid] as
          | StorefrontVariantAvailability
          | undefined
        if (active && resolved) {
          setLiveAvailByVariant((prev) => ({ ...prev, [vid]: resolved }))
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [selectedVariant?.id])

  const resolvedAvailability: StorefrontVariantAvailability | null =
    (selectedVariant?.id
      ? liveAvailByVariant[selectedVariant.id] ??
        ((selectedVariant.metadata as Record<string, unknown> | undefined)
          ?._corewave_availability as StorefrontVariantAvailability | undefined)
      : undefined) ?? null

  let stockState: "in_stock" | "supplier" | "out_of_stock" = "out_of_stock"
  let stockHeadline = "Out of Stock"
  let stockSubtext = "Currently unavailable across CoreWave warehouses."

  if (resolvedAvailability) {
    stockState = resolvedAvailability.tone
    stockHeadline = resolvedAvailability.label
    stockSubtext = resolvedAvailability.subtext
  } else if (isUnmanaged || inventoryQty > 10) {
    stockState = "in_stock"
    stockHeadline = isUnmanaged
      ? "In Stock"
      : `In Stock (${inventoryQty} available)`
    stockSubtext = "Dispatches from CoreWave warehouse."
  } else if (inventoryQty > 0) {
    stockState = "supplier"
    stockHeadline = `Low Stock (${inventoryQty} remaining)`
    stockSubtext = "Limited units remaining."
  } else if (allowBackorder) {
    stockState = "supplier"
    stockHeadline = "Available at Supplier"
    stockSubtext = "Dispatches upon supplier allocation confirmation."
  }

  const canPurchase = Boolean(
    selectedVariant?.id &&
      (resolvedAvailability
        ? resolvedAvailability.can_purchase
        : stockState !== "out_of_stock")
  )

  const maxQuantity =
    isUnmanaged ||
    allowBackorder ||
    resolvedAvailability?.state === "SUPPLIER_CONFIRMED" ||
    resolvedAvailability?.state === "PREORDER"
      ? 99
      : Math.max(
          1,
          resolvedAvailability
            ? resolvedAvailability.total_net_available
            : inventoryQty
        )

  const clampedQty = Math.min(Math.max(1, quantity), maxQuantity)

  const brandName =
    typeof pricedProduct.metadata?.brand === "string" &&
    pricedProduct.metadata.brand.trim()
      ? pricedProduct.metadata.brand.trim()
      : pricedProduct.categories?.[0]?.name || "CoreWave Hardware"

  const variantMpn =
    typeof (selectedVariant?.metadata as any)?.mpn === "string"
      ? ((selectedVariant?.metadata as any).mpn as string)
      : typeof pricedProduct.metadata?.mpn === "string"
      ? pricedProduct.metadata.mpn
      : null

  const priceDrop = resolvePriceDrop({
    currentAmount: activePrice?.calculated_price_number,
    originalAmount:
      activePrice?.price_type === "sale"
        ? activePrice.original_price_number
        : null,
    previousPriceMeta:
      (selectedVariant?.metadata as Record<string, unknown> | undefined)
        ?.previous_price_aud ??
      (pricedProduct.metadata as Record<string, unknown> | undefined)
        ?.previous_price_aud,
    currencyCode: activePrice?.currency_code ?? region.currency_code,
  })
  const isOnSale = priceDrop.hasDrop

  const updateOption = (title: string, value: string) => {
    setSelectedOptions((prev) => ({
      ...prev,
      [title]: value,
    }))
    setQuantity(1)
  }

  const handleAddToCart = async () => {
    if (!canPurchase || !selectedVariant?.id || buttonState === "adding") {
      return
    }

    setButtonState("adding")

    addToCartEventBus.emitCartAdd({
      lineItems: [
        {
          productVariant: {
            ...selectedVariant,
            product: pricedProduct,
          },
          quantity: clampedQty,
        },
      ],
      regionId: region.id,
    })

    setButtonState("added")
    setTimeout(() => setButtonState("idle"), 1500)
  }

  // Server-computed dispatch & delivery ETA derived from backend availability state machine
  const dispatchCopy = useMemo(() => {
    if (resolvedAvailability) {
      if (!resolvedAvailability.can_purchase) {
        return resolvedAvailability.subtext
      }
      const d = resolvedAvailability.dispatch_business_days
      const deliv = resolvedAvailability.estimated_delivery_days
      const pickupText = resolvedAvailability.pickup_eligible
        ? `Click & Collect eligible (${resolvedAvailability.pickup_location_name || "Sydney Hub"}).`
        : "Delivery only (Click & Collect unavailable for this stock source)."

      if (resolvedAvailability.state === "SUPPLIER_CONFIRMED" && d !== null) {
        return `Available at Supplier · Dispatches in ${d} business day${
          d === 1 ? "" : "s"
        }${deliv ? ` (est. ${deliv} business days delivered)` : ""}. ${pickupText}`
      }
      if (d !== null) {
        return `Dispatches in ${d} business day${
          d === 1 ? "" : "s"
        }${deliv ? ` · Est. AU delivery ${deliv} business days` : ""}. ${pickupText}`
      }
      return resolvedAvailability.subtext
    }

    if (stockState === "out_of_stock") {
      return "Restock ETA unavailable — check back soon or contact support."
    }
    if (stockState === "supplier") {
      return "Supplier stock pending ETA confirmation."
    }

    if (!isHydrated) {
      return "Local warehouse dispatch available."
    }

    return "Ready for standard warehouse dispatch."
  }, [isHydrated, resolvedAvailability, stockState])

  const wishlisted = isWishlisted(pricedProduct.id)
  const visibleOptions = (pricedProduct.options ?? []).filter(
    (opt) => opt.title && opt.title !== "Default option"
  )

  return (
    <div className="flex flex-col gap-5 rounded-card border border-border-subtle bg-surface-page p-5 tablet:p-6 shadow-card-rest w-full">
      {/* Header Hierarchy: Brand -> H1 Title -> SKU / MPN */}
      <div id="product-info" className="flex flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
          {brandName}
        </span>

        <h1
          className="text-2xl tablet:text-display-lg font-bold text-corewave-graphite leading-tight"
          data-testid="product-title"
        >
          {pricedProduct.title}
        </h1>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-neutral-500">
          {selectedVariant?.sku && <span>SKU: {selectedVariant.sku}</span>}
          {variantMpn && (
            <>
              <span aria-hidden="true">·</span>
              <span>MPN: {variantMpn}</span>
            </>
          )}
          {typeof pricedProduct.metadata?.warranty === "string" && (
            <>
              <span aria-hidden="true">·</span>
              <span>{pricedProduct.metadata.warranty}</span>
            </>
          )}
        </div>
      </div>

      {/* Prominent AUD Price + GST Label + Sale Strikethrough */}
      <div className="flex flex-col gap-1 border-y border-border-subtle py-4">
        {activePrice ? (
          <>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span
                className={clx(
                  "font-mono text-3xl font-bold tabular-nums",
                  isOnSale ? "text-corewave-blue" : "text-corewave-graphite"
                )}
                data-testid="product-price"
                data-value={activePrice.calculated_price_number}
              >
                {activePrice.calculated_price}
              </span>

              {isOnSale && priceDrop.formattedWasPrice && (
                <>
                  <span
                    className="font-mono text-base text-neutral-600 line-through tabular-nums"
                    data-testid="original-product-price"
                    data-value={priceDrop.wasAmount ?? undefined}
                  >
                    Was {priceDrop.formattedWasPrice}
                  </span>
                  {priceDrop.discountPercent > 0 && (
                    <span
                      data-testid="price-drop-badge"
                      className="inline-flex items-center rounded-full bg-status-oos-bg px-2.5 py-0.5 font-mono text-xs font-semibold text-status-oos tabular-nums"
                    >
                      Save {priceDrop.formattedSavings} (-{priceDrop.discountPercent}%)
                    </span>
                  )}
                </>
              )}
            </div>
            <span className="text-xs text-neutral-500">
              {getTaxDisplayLabel({
                isTaxInclusive: activePrice.is_tax_inclusive,
                currencyCode: activePrice.currency_code,
              })}
            </span>
          </>
        ) : (
          <div className="h-9 w-36 rounded bg-surface-muted animate-pulse" />
        )}
      </div>

      {/* Stock Status Pill + Subtext */}
      <div className="flex flex-col gap-1.5">
        <span
          className={clx(
            "inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
            stockState === "in_stock" &&
              "bg-status-stock-bg text-status-stock",
            stockState === "supplier" &&
              "bg-status-supplier-bg text-status-supplier",
            stockState === "out_of_stock" &&
              "bg-status-oos-bg text-status-oos"
          )}
        >
          <span
            aria-hidden="true"
            className={clx(
              "h-2 w-2 rounded-full",
              stockState === "in_stock" && "bg-status-stock",
              stockState === "supplier" && "bg-status-supplier",
              stockState === "out_of_stock" && "bg-status-oos"
            )}
          />
          {stockHeadline}
        </span>
        <p className="text-xs text-neutral-600">{stockSubtext}</p>
      </div>

      {/* Condition Grading Badge & Warranty Note */}
      {(() => {
        const vm = (selectedVariant?.metadata ?? {}) as Record<string, unknown>
        const gradeCode =
          typeof vm.condition_grade === "string" ? vm.condition_grade : "new"
        const gradeLabel =
          typeof vm.condition_label === "string" ? vm.condition_label : null
        const condNote =
          typeof vm.condition_note === "string" ? vm.condition_note : null
        const warrantyMonths =
          typeof vm.warranty_months === "number" ? vm.warranty_months : null

        if (gradeCode === "new" && !gradeLabel) return null

        return (
          <div
            className="rounded-control border border-status-supplier/40 bg-status-supplier-bg p-3 flex flex-col gap-1"
            data-testid="pdp-condition-badge"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold text-status-supplier">
                {gradeLabel || gradeCode.replace(/_/g, " ")}
              </span>
              {warrantyMonths !== null && (
                <span
                  data-testid="pdp-warranty-note"
                  className="font-mono text-[11px] font-semibold text-corewave-graphite"
                >
                  {warrantyMonths} months warranty
                </span>
              )}
            </div>
            {condNote && (
              <p className="text-xs text-neutral-700 leading-snug">{condNote}</p>
            )}
          </div>
        )
      })()}

      {/* Option Selector for Multi-Variant Hardware */}
      {variants.length > 1 && visibleOptions.length > 0 && (
        <div className="flex flex-col gap-3">
          {visibleOptions.map((option) => (
            <OptionSelect
              key={option.id}
              option={option}
              current={selectedOptions[option.title ?? ""]}
              updateOption={updateOption}
              title={option.title ?? "Option"}
              disabled={buttonState === "adding"}
              data-testid="product-options"
            />
          ))}
        </div>
      )}

      {/* Quantity Stepper + Add to Cart + Wishlist */}
      <div className="flex flex-col mobile:flex-row items-stretch mobile:items-center gap-3">
        {/* Stepper */}
        <div
          className="inline-flex h-12 items-center justify-between rounded-control border border-border-subtle bg-surface-subtle px-1 shrink-0"
          role="group"
          aria-label="Quantity selector"
        >
          <MotionScaleButton
            type="button"
            aria-label="Decrease quantity"
            disabled={!canPurchase || clampedQty <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="inline-flex h-9 w-9 items-center justify-center rounded text-base font-semibold text-corewave-graphite hover:bg-white disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            −
          </MotionScaleButton>
          <span
            className="w-10 text-center font-mono text-sm font-semibold text-corewave-graphite tabular-nums"
            data-testid="buybox-quantity"
          >
            {clampedQty}
          </span>
          <MotionScaleButton
            type="button"
            aria-label="Increase quantity"
            disabled={!canPurchase || clampedQty >= maxQuantity}
            onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
            className="inline-flex h-9 w-9 items-center justify-center rounded text-base font-semibold text-corewave-graphite hover:bg-white disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            +
          </MotionScaleButton>
        </div>

        {/* Primary Add to Cart Button */}
        <MotionScaleButton
          type="button"
          onClick={handleAddToCart}
          disabled={!canPurchase || buttonState === "adding"}
          data-testid="add-product-button"
          className={clx(
            "flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-control px-5 text-sm font-semibold text-white transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-1",
            buttonState === "added"
              ? "bg-status-stock"
              : canPurchase
              ? "bg-corewave-blue hover:bg-corewave-blue-hover"
              : "cursor-not-allowed bg-neutral-300 text-neutral-600"
          )}
        >
          {buttonState === "adding" ? (
            <>
              <Spinner className="animate-spin" />
              <span>Adding to Cart...</span>
            </>
          ) : buttonState === "added" ? (
            <>
              <CheckMini />
              <span>Added to Cart</span>
            </>
          ) : canPurchase ? (
            <span>Add to Cart</span>
          ) : (
            <span>Out of Stock</span>
          )}
        </MotionScaleButton>

        {/* Wishlist Heart Button */}
        <MotionHeartButton
          active={wishlisted}
          onToggle={() => toggleWishlist(pricedProduct.id)}
          label={
            wishlisted ? "Remove from wishlist" : "Add to wishlist"
          }
          className={clx(
            "inline-flex h-12 px-4 items-center justify-center gap-2 rounded-control border text-sm font-medium transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
            wishlisted
              ? "border-status-oos/35 bg-status-oos-bg text-status-oos"
              : "border-border-subtle bg-surface-subtle text-corewave-graphite hover:border-border-strong hover:bg-white"
          )}
        >
          <HeartIcon filled={wishlisted} />
          <span className="mobile:hidden">
            {wishlisted ? "Saved to Wishlist" : "Add to Wishlist"}
          </span>
        </MotionHeartButton>
      </div>

      {/* Delivery Estimator Box */}
      <div className="flex items-start gap-3 rounded-control border border-border-subtle bg-surface-subtle p-3.5 text-xs text-neutral-600">
        <TruckFast className="text-corewave-blue shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-corewave-graphite">
            Delivery &amp; Dispatch Estimate
          </p>
          <p className="mt-0.5 leading-relaxed">{dispatchCopy}</p>
        </div>
      </div>

      {/* Preserved B2B Bulk Matrix Drawer/Accordion for multi-variant purchasing */}
      {variants.length > 1 && (
        <div className="border-t border-border-subtle pt-3">
          <button
            type="button"
            onClick={() => setShowBulkTable((v) => !v)}
            aria-expanded={showBulkTable}
            className="flex w-full items-center justify-between text-xs font-semibold text-corewave-graphite hover:text-corewave-blue rounded py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <span>Bulk / Multi-SKU Order Matrix ({variants.length} variants)</span>
            <ChevronDown
              className={clx(
                "transition-transform duration-ui",
                showBulkTable && "rotate-180"
              )}
            />
          </button>
          {showBulkTable && (
            <div className="mt-3">
              <ProductVariantsTable product={pricedProduct} region={region} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
