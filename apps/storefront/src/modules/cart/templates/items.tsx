"use client"

import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import { convertToLocale } from "@/lib/util/money"
import ItemFull from "@/modules/cart/components/item-full"
import { B2BCart } from "@/types/global"
import { StoreCartLineItem } from "@medusajs/types"
import { Text } from "@medusajs/ui"
import { AnimatePresence } from "motion/react"
import { useMemo } from "react"

type ItemsTemplateProps = {
  cart: B2BCart
  showBorders?: boolean
  showTotal?: boolean
  compact?: boolean
}

const ItemsTemplate = ({
  cart,
  showBorders = true,
  showTotal = true,
  compact = false,
}: ItemsTemplateProps) => {
  const items = cart?.items ?? []
  const totalQuantity = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  )

  const { isPendingAdminApproval, isPendingSalesManagerApproval } =
    getCartApprovalStatus(cart)

  const isPendingApproval =
    isPendingAdminApproval || isPendingSalesManagerApproval

  return (
    <div className="w-full flex flex-col gap-y-2.5">
      <div className="flex flex-col gap-y-2.5 w-full">
        <AnimatePresence mode="popLayout" initial={false}>
          {items.map((item: StoreCartLineItem) => (
            <ItemFull
              key={item.id}
              disabled={isPendingApproval}
              currencyCode={cart?.currency_code}
              showBorders={showBorders}
              compact={compact}
              item={
                item as StoreCartLineItem & {
                  metadata?: { note?: string }
                }
              }
            />
          ))}
        </AnimatePresence>
      </div>

      {showTotal && (
        <div className="flex items-center justify-between rounded-card border border-border-subtle bg-surface-page px-4 py-3 text-sm shadow-card-rest">
          <Text className="text-neutral-600 font-medium">
            Items subtotal ({totalQuantity}{" "}
            {totalQuantity === 1 ? "unit" : "units"})
          </Text>
          <Text className="font-mono font-bold text-corewave-graphite tabular-nums">
            {convertToLocale({
              amount: cart?.item_total ?? 0,
              currency_code: cart?.currency_code,
            })}
          </Text>
        </div>
      )}
    </div>
  )
}

export default ItemsTemplate
