"use client"

import { useWishlist } from "@/lib/context/wishlist-store"
import { addToCartEventBus } from "@/lib/data/cart-event-bus"
import { MotionHeartButton, MotionScaleButton } from "@/lib/motion"
import type { CandidateCompatibilityStatus } from "@/lib/pc-builder/compatibility-engine"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import PlaceholderImage from "@/modules/common/icons/placeholder-image"
import SafeImage from "@/modules/common/components/safe-image"
import { isTestSvgAsset } from "@/lib/util/home-media"
import ShoppingBag from "@/modules/common/icons/shopping-bag"
import { CheckMini, ExclamationCircle } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"
import { useState } from "react"

export type StockBadgeTone =
  | "in_stock"
  | "supplier"
  | "out_of_stock"
  | "neutral"

export interface ProductCardProps {
  id: string
  title: string
  handle: string
  thumbnail?: string | null
  brand: string
  sku?: string | null
  formattedPrice: string | null
  formattedOriginalPrice?: string | null
  isOnSale?: boolean
  discountPercentage?: number
  taxLabel?: string | null
  stockLabel: string
  stockTone: StockBadgeTone
  conditionLabel?: string | null
  warrantyMonths?: number | null
  isRangePrice?: boolean
  priority?: boolean
  // Optional direct add-to-cart payload when hydrated from Medusa /store/products
  quickAdd?: {
    variant: HttpTypes.StoreProductVariant
    product: HttpTypes.StoreProduct
    regionId: string
    canPurchase: boolean
  }
  // Optional PC Builder selection mode controls (keeps ProductCard shared across PLP & PC Builder)
  pcBuilder?: {
    selected: boolean
    compatibilityStatus: CandidateCompatibilityStatus
    compatibilityReason?: string
    specChips?: string[]
    variants?: HttpTypes.StoreProductVariant[]
    selectedVariantId?: string
    onSelectVariant?: (variantId: string) => void
    onSelect: () => void
    onRemove: () => void
    disableSelect?: boolean
  }
}

const HeartSvg = ({ filled }: { filled: boolean }) => (
  <svg
    width="16"
    height="16"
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

export function ProductCard({
  id,
  title,
  handle,
  thumbnail,
  brand,
  sku,
  formattedPrice,
  formattedOriginalPrice,
  isOnSale = false,
  discountPercentage = 0,
  taxLabel,
  stockLabel,
  stockTone,
  conditionLabel,
  isRangePrice = false,
  priority = false,
  quickAdd,
  pcBuilder,
}: ProductCardProps) {
  const { isWishlisted, toggleWishlist } = useWishlist()
  const [justAdded, setJustAdded] = useState(false)

  const wishlisted = isWishlisted(id)

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()

    if (!quickAdd?.canPurchase || !quickAdd.variant?.id) {
      return
    }

    addToCartEventBus.emitCartAdd({
      lineItems: [
        {
          productVariant: {
            ...quickAdd.variant,
            product: quickAdd.product,
          },
          quantity: 1,
        },
      ],
      regionId: quickAdd.regionId,
    })

    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1600)
  }

  return (
    <article
      data-testid="product-wrapper"
      className={clx(
        "group relative flex h-full flex-col justify-between rounded-card border bg-surface-page p-4 hover:-translate-y-1 transition-[transform,border-color,box-shadow,opacity] duration-200 ease-out",
        !pcBuilder && "min-h-[398px] small:min-h-[416px]",
        pcBuilder?.selected
          ? "border-voltra-cyan ring-2 ring-voltra-cyan shadow-card-hover"
          : "border-border-subtle shadow-card-rest hover:border-voltra-cyan hover:shadow-card-hover",
        pcBuilder &&
          !pcBuilder.selected &&
          pcBuilder.compatibilityStatus === "incompatible" &&
          "opacity-50 hover:opacity-80 focus-within:opacity-95"
      )}
    >
      <div>
        {/* Fixed aspect-ratio image area + top-right Wishlist button */}
        <div className="relative mb-3 aspect-[4/3] w-full overflow-hidden rounded-control bg-surface-subtle">
          <LocalizedClientLink
            href={`/products/${handle}`}
            aria-label={`View ${title}`}
            className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded-control"
          >
            {thumbnail ? (
              <SafeImage
                src={thumbnail}
                alt={title}
                fill
                priority={priority}
                loading={priority ? "eager" : "lazy"}
                fetchPriority={priority ? "high" : undefined}
                sizes="(max-width: 767px) 92vw, (max-width: 1023px) 46vw, 24vw"
                className={clx(
                  "transition-transform duration-ui ease-standard group-hover:scale-[1.03]",
                  isTestSvgAsset(thumbnail)
                    ? "object-contain p-4"
                    : "object-cover"
                )}
                draggable={false}
                fallback={
                  <div className="flex h-full w-full items-center justify-center">
                    <PlaceholderImage size={28} />
                  </div>
                }
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <PlaceholderImage size={28} />
              </div>
            )}
          </LocalizedClientLink>

          {isOnSale && !isRangePrice && discountPercentage > 0 && (
            <span className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center rounded-full bg-status-oos px-2 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums">
              -{discountPercentage}%
            </span>
          )}

          {pcBuilder && (
            <div className="absolute left-2.5 top-2.5 z-10 flex flex-col gap-1">
              {pcBuilder.selected && (
                <span className="inline-flex items-center gap-1 rounded-full bg-voltra-cyan px-2.5 py-0.5 text-[11px] font-bold text-voltra-dark shadow-sm">
                  <CheckMini />
                  <span>Selected</span>
                </span>
              )}
              {pcBuilder.compatibilityStatus === "incompatible" && (
                <span
                  title={pcBuilder.compatibilityReason}
                  tabIndex={0}
                  aria-label={`Incompatible: ${pcBuilder.compatibilityReason || "Hardware mismatch"}`}
                  className="group/tip relative inline-flex items-center gap-1 rounded-full bg-status-oos px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm cursor-help focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <ExclamationCircle className="w-3 h-3 shrink-0" />
                  <span>Incompatible</span>
                  {pcBuilder.compatibilityReason && (
                    <span
                      role="tooltip"
                      className="pointer-events-none invisible opacity-0 group-hover/tip:visible group-hover/tip:opacity-100 group-focus/tip:visible group-focus/tip:opacity-100 transition-opacity absolute left-0 top-full mt-1.5 z-30 w-56 rounded-control border border-border-subtle bg-voltra-dark p-2.5 text-[11px] font-normal leading-snug text-white shadow-lg"
                    >
                      {pcBuilder.compatibilityReason}
                    </span>
                  )}
                </span>
              )}
              {pcBuilder.compatibilityStatus === "warning" && (
                <span
                  title={pcBuilder.compatibilityReason}
                  tabIndex={0}
                  aria-label={`Compatibility warning: ${pcBuilder.compatibilityReason || "Check clearance or wattage"}`}
                  className="group/tip relative inline-flex items-center gap-1 rounded-full bg-status-supplier px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm cursor-help focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <ExclamationCircle className="w-3 h-3 shrink-0" />
                  <span>Warning</span>
                  {pcBuilder.compatibilityReason && (
                    <span
                      role="tooltip"
                      className="pointer-events-none invisible opacity-0 group-hover/tip:visible group-hover/tip:opacity-100 group-focus/tip:visible group-focus/tip:opacity-100 transition-opacity absolute left-0 top-full mt-1.5 z-30 w-56 rounded-control border border-border-subtle bg-voltra-dark p-2.5 text-[11px] font-normal leading-snug text-white shadow-lg"
                    >
                      {pcBuilder.compatibilityReason}
                    </span>
                  )}
                </span>
              )}
            </div>
          )}

          <div className="absolute right-2.5 top-2.5 z-10">
            <MotionHeartButton
              active={wishlisted}
              onToggle={() => toggleWishlist(id)}
              label={
                wishlisted
                  ? `Remove ${title} from wishlist`
                  : `Add ${title} to wishlist`
              }
              className={clx(
                "flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                wishlisted
                  ? "border-status-oos/30 bg-status-oos-bg text-status-oos"
                  : "border-border-subtle bg-white/95 text-neutral-500 hover:border-border-strong hover:text-voltra-dark"
              )}
            >
              <HeartSvg filled={wishlisted} />
            </MotionHeartButton>
          </div>
        </div>

        {/* Brand + Product Title */}
        <LocalizedClientLink
          href={`/products/${handle}`}
          className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
        >
          <p className="mb-1 truncate text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
            {brand}
          </p>
          <h3
            data-testid="product-title"
            className="font-sans text-sm font-semibold leading-[1.25] tracking-[-0.01em] text-voltra-dark line-clamp-2 min-h-[2.25rem] transition-colors duration-micro group-hover:text-voltra-cyan-text"
          >
            {title}
          </h3>
        </LocalizedClientLink>

        <p className="mt-1 min-h-[1rem] truncate font-mono text-[11px] text-neutral-600">
          {sku ? `SKU: ${sku}` : "\u00A0"}
        </p>

        {conditionLabel && (
          <div className="mt-1.5">
            <span
              data-testid="card-condition-badge"
              className="inline-flex items-center rounded-full bg-status-supplier-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-status-supplier"
            >
              {conditionLabel}
            </span>
          </div>
        )}

        {pcBuilder?.specChips && pcBuilder.specChips.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {pcBuilder.specChips.map((chip) => (
              <span
                key={chip}
                className="inline-flex items-center rounded bg-surface-subtle border border-border-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-text-secondary"
              >
                {chip}
              </span>
            ))}
          </div>
        )}

        {pcBuilder?.compatibilityReason &&
          pcBuilder.compatibilityStatus !== "compatible" && (
            <p
              className={clx(
                "mt-2 text-[11px] leading-snug font-medium line-clamp-2",
                pcBuilder.compatibilityStatus === "incompatible"
                  ? "text-status-oos"
                  : "text-status-supplier"
              )}
            >
              {pcBuilder.compatibilityReason}
            </p>
          )}

        {pcBuilder?.variants && pcBuilder.variants.length > 1 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {pcBuilder.variants.map((variant) => {
              const active = variant.id === pcBuilder.selectedVariantId
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => pcBuilder.onSelectVariant?.(variant.id)}
                  className={clx(
                    "rounded-control border px-2 py-0.5 text-[11px] font-mono transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                    active
                      ? "border-voltra-cyan-text bg-voltra-cyan-text/10 font-semibold text-voltra-dark"
                      : "border-border-subtle bg-surface-subtle text-text-secondary hover:border-border-strong"
                  )}
                >
                  {variant.title}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Pricing & Stock + Quick Add Footer */}
      <div className="mt-3 flex flex-col gap-3">
        <div className="min-h-[3rem] flex flex-col justify-end">
          <div className="flex flex-wrap items-baseline gap-x-2">
            {formattedPrice ? (
              <span
                data-testid="price"
                className={clx(
                  "font-mono text-base small:text-lg font-semibold tabular-nums tracking-[-0.01em]",
                  isOnSale ? "text-voltra-cyan-text" : "text-voltra-dark"
                )}
              >
                {formattedPrice}
              </span>
            ) : (
              <span className="text-xs font-medium text-neutral-600">
                View pricing
              </span>
            )}
            {isOnSale && !isRangePrice && formattedOriginalPrice && (
              <span
                data-testid="original-price"
                className="font-mono text-xs text-neutral-600 line-through tabular-nums"
              >
                Was {formattedOriginalPrice}
              </span>
            )}
          </div>
          {taxLabel && (
            <span className="text-[11px] text-neutral-500">{taxLabel}</span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
          <span
            className={clx(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
              stockTone === "in_stock" &&
                "bg-status-stock-bg text-status-stock",
              stockTone === "supplier" &&
                "bg-status-supplier-bg text-status-supplier",
              stockTone === "out_of_stock" &&
                "bg-status-oos-bg text-status-oos",
              stockTone === "neutral" &&
                "bg-surface-muted text-neutral-600"
            )}
          >
            {stockLabel}
          </span>

          {pcBuilder ? (
            <MotionScaleButton
              type="button"
              disabled={pcBuilder.disableSelect}
              onClick={
                pcBuilder.selected ? pcBuilder.onRemove : pcBuilder.onSelect
              }
              aria-pressed={pcBuilder.selected}
              className={clx(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-control px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                pcBuilder.selected
                  ? "bg-voltra-dark text-white hover:bg-status-oos"
                  : pcBuilder.disableSelect
                  ? "cursor-not-allowed bg-surface-muted text-neutral-600"
                  : pcBuilder.compatibilityStatus === "incompatible"
                  ? "border border-status-oos/40 bg-status-oos-bg text-status-oos hover:bg-status-oos hover:text-white"
                  : "bg-voltra-cyan text-voltra-black hover:bg-voltra-cyan-hover"
              )}
            >
              {pcBuilder.selected ? (
                <>
                  <CheckMini />
                  <span>Selected</span>
                </>
              ) : pcBuilder.compatibilityStatus === "incompatible" ? (
                <span>Select Anyway</span>
              ) : (
                <span>Select Part</span>
              )}
            </MotionScaleButton>
          ) : quickAdd ? (
            <button
              type="button"
              disabled={!quickAdd.canPurchase}
              onClick={handleQuickAdd}
              className={clx(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-control px-3 text-xs font-semibold active:scale-[0.98] transition-[opacity,transform,background-color] duration-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                "small:opacity-0 small:translate-y-1 small:group-hover:opacity-100 small:group-hover:translate-y-0 small:group-focus-within:opacity-100 small:group-focus-within:translate-y-0",
                justAdded
                  ? "bg-status-stock text-white small:opacity-100 small:translate-y-0"
                  : quickAdd.canPurchase
                  ? "bg-voltra-dark text-white hover:bg-voltra-cyan hover:text-voltra-black"
                  : "cursor-not-allowed bg-surface-muted text-neutral-600"
              )}
            >
              {justAdded ? (
                <>
                  <CheckMini />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag fill="currentColor" />
                  <span>
                    {quickAdd.canPurchase ? "Quick Add" : "Unavailable"}
                    <span className="sr-only"> {title}</span>
                  </span>
                </>
              )}
            </button>
          ) : (
            <LocalizedClientLink
              href={`/products/${handle}`}
              className="inline-flex h-8 shrink-0 items-center rounded-control border border-border-subtle bg-surface-subtle px-2.5 text-xs font-semibold text-voltra-dark hover:border-voltra-cyan-text hover:text-voltra-cyan-text transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              View Specs
            </LocalizedClientLink>
          )}
        </div>
      </div>
    </article>
  )
}

export default ProductCard
