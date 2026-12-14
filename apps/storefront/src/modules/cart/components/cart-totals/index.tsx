"use client"

import { useCart } from "@/lib/context/cart-context"
import { convertToLocale } from "@/lib/util/money"
import Divider from "@/modules/common/components/divider"
import { Text } from "@medusajs/ui"
import React from "react"

const CartTotals: React.FC = () => {
  const { isUpdatingCart, cart } = useCart()

  if (!cart) return null

  const {
    currency_code,
    total,
    item_subtotal,
    tax_total,
    shipping_total,
    discount_total,
    gift_card_total,
  } = cart

  const isAud = currency_code?.toLowerCase() === "aud"

  return (
    <div className="text-sm">
      <div className="flex flex-col gap-y-2.5 text-neutral-600">
        <div className="flex items-center justify-between gap-2">
          <Text className="text-xs small:text-sm">
            Subtotal (excl. shipping &amp; {isAud ? "GST" : "tax"})
          </Text>
          <Text
            data-testid="cart-item-subtotal"
            data-value={item_subtotal || 0}
            className="font-mono font-medium text-corewave-graphite tabular-nums"
          >
            {convertToLocale({ amount: item_subtotal ?? 0, currency_code })}
          </Text>
        </div>

        {!!discount_total && (
          <div className="flex items-center justify-between gap-2">
            <Text className="text-xs small:text-sm">Discount</Text>
            <Text
              className="font-mono font-medium text-status-stock tabular-nums"
              data-testid="cart-discount"
              data-value={discount_total || 0}
            >
              −{" "}
              {convertToLocale({ amount: discount_total ?? 0, currency_code })}
            </Text>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <Text className="text-xs small:text-sm">Shipping</Text>
          <Text
            data-testid="cart-shipping"
            data-value={shipping_total || 0}
            className="font-mono text-corewave-graphite tabular-nums"
          >
            {shipping_total
              ? convertToLocale({ amount: shipping_total, currency_code })
              : "Calculated at checkout"}
          </Text>
        </div>

        <div className="flex justify-between gap-2">
          <Text className="text-xs small:text-sm">
            {isAud ? "Estimated GST (10% Incl.)" : "Taxes"}
          </Text>
          <Text
            data-testid="cart-taxes"
            data-value={tax_total || 0}
            className="font-mono text-corewave-graphite tabular-nums"
          >
            {convertToLocale({ amount: tax_total ?? 0, currency_code })}
          </Text>
        </div>

        {!!gift_card_total && (
          <div className="flex items-center justify-between gap-2">
            <Text className="text-xs small:text-sm">Gift card</Text>
            <Text
              className="font-mono text-status-stock tabular-nums"
              data-testid="cart-gift-card-amount"
              data-value={gift_card_total || 0}
            >
              −{" "}
              {convertToLocale({ amount: gift_card_total ?? 0, currency_code })}
            </Text>
          </div>
        )}
      </div>

      <Divider className="my-3" />

      <div className="flex items-center justify-between text-corewave-graphite">
        <Text className="text-sm font-semibold">Total</Text>
        <Text
          className="font-mono text-xl font-bold tabular-nums"
          data-testid="cart-total"
          data-value={total || 0}
        >
          {isUpdatingCart ? (
            <span className="inline-block h-6 w-24 rounded bg-surface-muted animate-pulse" />
          ) : (
            convertToLocale({ amount: total ?? 0, currency_code })
          )}
        </Text>
      </div>
    </div>
  )
}

export default CartTotals
