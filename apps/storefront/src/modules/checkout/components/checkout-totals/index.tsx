"use client"

import { convertToLocale } from "@/lib/util/money"
import Divider from "@/modules/common/components/divider"
import { B2BCart, B2BOrder } from "@/types"
import { Text } from "@medusajs/ui"
import React from "react"

const CheckoutTotals: React.FC<{
  cartOrOrder: B2BCart | B2BOrder
}> = ({ cartOrOrder }) => {
  if (!cartOrOrder) return null

  const {
    currency_code,
    total,
    item_subtotal,
    tax_total,
    shipping_total,
    discount_total,
    gift_card_total,
  } = cartOrOrder

  const isAud = currency_code?.toLowerCase() === "aud"

  return (
    <div className="w-full">
      <div className="flex flex-col gap-y-2.5 text-sm text-text-secondary">
        <div className="flex items-center justify-between gap-2">
          <Text>Subtotal</Text>
          <Text
            className="font-medium text-corewave-graphite tabular-nums"
            data-testid="cart-item-subtotal"
            data-value={item_subtotal || 0}
          >
            {convertToLocale({ amount: item_subtotal ?? 0, currency_code })}
          </Text>
        </div>
        {!!discount_total && (
          <div className="flex items-center justify-between gap-2">
            <Text>Discount</Text>
            <Text
              className="font-medium text-status-stock tabular-nums"
              data-testid="cart-discount"
              data-value={discount_total || 0}
            >
              -{" "}
              {convertToLocale({ amount: discount_total ?? 0, currency_code })}
            </Text>
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <Text>Shipping</Text>
          <Text
            className="font-medium text-corewave-graphite tabular-nums"
            data-testid="cart-shipping"
            data-value={shipping_total || 0}
          >
            {shipping_total === 0
              ? convertToLocale({ amount: 0, currency_code })
              : convertToLocale({ amount: shipping_total ?? 0, currency_code })}
          </Text>
        </div>
        <div className="flex items-center justify-between gap-2">
          <Text>{isAud ? "GST (10% Tax Component)" : "Taxes"}</Text>
          <Text
            className="font-medium text-corewave-graphite tabular-nums"
            data-testid="cart-taxes"
            data-value={tax_total || 0}
          >
            {convertToLocale({ amount: tax_total ?? 0, currency_code })}
          </Text>
        </div>
        {!!gift_card_total && (
          <div className="flex items-center justify-between gap-2">
            <Text>Gift card</Text>
            <Text
              className="font-medium text-status-stock tabular-nums"
              data-testid="cart-gift-card-amount"
              data-value={gift_card_total || 0}
            >
              -{" "}
              {convertToLocale({ amount: gift_card_total ?? 0, currency_code })}
            </Text>
          </div>
        )}
      </div>
      <Divider className="my-3" />
      <div className="flex items-center justify-between text-corewave-graphite">
        <div className="flex flex-col">
          <Text className="text-base font-bold">Total</Text>
          {isAud && (
            <span className="text-[11px] font-mono text-text-muted uppercase tracking-wide">
              AUD · Includes GST
            </span>
          )}
        </div>
        <Text
          className="text-xl font-bold tabular-nums text-corewave-graphite"
          data-testid="cart-total"
          data-value={total || 0}
        >
          {convertToLocale({ amount: total ?? 0, currency_code })}
        </Text>
      </div>
    </div>
  )
}

export default CheckoutTotals
