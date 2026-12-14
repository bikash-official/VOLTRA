"use client"

import { useCart } from "@/lib/context/cart-context"
import { CW_EASE_OUT, MotionScaleButton } from "@/lib/motion"
import AddNoteButton from "@/modules/cart/components/add-note-button"
import LineItemPrice from "@/modules/common/components/line-item-price"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import Spinner from "@/modules/common/icons/spinner"
import Thumbnail from "@/modules/products/components/thumbnail"
import { Trash } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"
import { m, useReducedMotion } from "motion/react"
import { useState } from "react"

type ItemProps = {
  item: HttpTypes.StoreCartLineItem
  showBorders?: boolean
  currencyCode: string
  disabled?: boolean
  compact?: boolean
}

const ItemFull = ({
  item,
  showBorders = true,
  currencyCode,
  disabled,
  compact = false,
}: ItemProps) => {
  const shouldReduceMotion = useReducedMotion()
  const [pendingAction, setPendingAction] = useState<
    "dec" | "inc" | "delete" | null
  >(null)

  const { handleDeleteItem, handleUpdateCartQuantity } = useCart()
  const maxQuantity = item.variant?.inventory_quantity ?? 99
  const isBusy = pendingAction !== null

  const stepQuantity = async (
    direction: "dec" | "inc",
    nextQuantity: number
  ) => {
    if (disabled || isBusy) return
    if (nextQuantity < 1) {
      setPendingAction("delete")
      try {
        await handleDeleteItem(item.id)
      } finally {
        setPendingAction(null)
      }
      return
    }
    setPendingAction(direction)
    try {
      await handleUpdateCartQuantity(item.id, nextQuantity)
    } finally {
      setPendingAction(null)
    }
  }

  const handleRemove = async () => {
    if (disabled || isBusy) return
    setPendingAction("delete")
    try {
      await handleDeleteItem(item.id)
    } finally {
      setPendingAction(null)
    }
  }

  const brandName =
    typeof item.product?.metadata?.brand === "string" &&
    item.product.metadata.brand.trim()
      ? item.product.metadata.brand.trim()
      : null

  return (
    <m.div
      layout={!shouldReduceMotion}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={shouldReduceMotion ? undefined : { opacity: 0, y: -12 }}
      transition={{ duration: 0.2, ease: CW_EASE_OUT }}
      className={clx(
        "flex gap-3.5 w-full items-start justify-between rounded-card bg-surface-page p-3.5 transition-colors",
        showBorders
          ? "border border-border-subtle shadow-card-rest"
          : "border border-border-subtle/70"
      )}
      data-testid="cart-item-row"
    >
      <div className="flex gap-3.5 items-start min-w-0 flex-1">
        <LocalizedClientLink
          href={`/products/${item.product_handle}`}
          className="shrink-0 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <Thumbnail
            thumbnail={item.thumbnail}
            size="square"
            type="preview"
            alt={item.product_title || item.title}
            className={clx(
              "rounded-control bg-surface-subtle border border-border-subtle",
              compact ? "w-16 h-16" : "w-20 h-20"
            )}
          />
        </LocalizedClientLink>

        <div className="flex flex-col gap-1.5 min-w-0 flex-1">
          <div className="flex flex-col">
            {brandName && (
              <span className="text-[11px] font-medium text-neutral-500 truncate">
                {brandName}
              </span>
            )}
            <LocalizedClientLink
              href={`/products/${item.product_handle}`}
              className="text-sm font-semibold text-corewave-graphite hover:text-corewave-blue line-clamp-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
            >
              {item.product?.title || item.title}
            </LocalizedClientLink>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 font-mono text-[11px] text-neutral-500">
              {item.variant?.title &&
                item.variant.title !== "Default variant" && (
                  <span>{item.variant.title}</span>
                )}
              {item.variant_sku && (
                <span className="text-neutral-400">SKU: {item.variant_sku}</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {/* Inline Stepper (- / qty / +) */}
            <div
              className="inline-flex h-8 items-center rounded-control border border-border-subtle bg-surface-subtle px-0.5"
              role="group"
              aria-label={`Quantity for ${item.product?.title || item.title}`}
            >
              <MotionScaleButton
                type="button"
                aria-label="Decrease quantity"
                disabled={item.quantity <= 1 || disabled || isBusy}
                onClick={() => stepQuantity("dec", item.quantity - 1)}
                className="inline-flex h-7 w-7 items-center justify-center rounded text-sm font-semibold text-corewave-graphite hover:bg-white disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                {pendingAction === "dec" ? <Spinner size="12" /> : "−"}
              </MotionScaleButton>

              <span
                className="w-8 text-center font-mono text-xs font-semibold text-corewave-graphite tabular-nums"
                data-testid="line-item-quantity"
              >
                {item.quantity}
              </span>

              <MotionScaleButton
                type="button"
                aria-label="Increase quantity"
                disabled={item.quantity >= maxQuantity || disabled || isBusy}
                onClick={() => stepQuantity("inc", item.quantity + 1)}
                className="inline-flex h-7 w-7 items-center justify-center rounded text-sm font-semibold text-corewave-graphite hover:bg-white disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                {pendingAction === "inc" ? <Spinner size="12" /> : "+"}
              </MotionScaleButton>
            </div>

            {/* Trash Icon Remove Button */}
            <MotionScaleButton
              type="button"
              onClick={handleRemove}
              disabled={disabled || isBusy}
              aria-label={`Remove ${item.product?.title || item.title} from cart`}
              data-testid="remove-cart-item"
              className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border-subtle bg-surface-subtle text-neutral-500 hover:border-status-oos/40 hover:bg-status-oos-bg hover:text-status-oos disabled:opacity-40 disabled:pointer-events-none transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {pendingAction === "delete" ? <Spinner size="12" /> : <Trash />}
            </MotionScaleButton>

            {!compact && (
              <AddNoteButton
                item={item as HttpTypes.StoreCartLineItem}
                disabled={disabled || isBusy}
              />
            )}
          </div>

          <div className="small:hidden pt-1">
            <LineItemPrice
              item={item}
              currencyCode={currencyCode}
              style="tight"
            />
          </div>
        </div>
      </div>

      <div className="hidden small:flex flex-col items-end justify-between shrink-0 self-stretch">
        <LineItemPrice
          item={item}
          currencyCode={currencyCode}
          style="default"
        />
      </div>
    </m.div>
  )
}

export default ItemFull
