"use client"

import { CW_EASE_OUT } from "@/lib/motion"
import { convertToLocale } from "@/lib/util/money"
import ItemsPreviewTemplate from "@/modules/cart/templates/preview"
import CheckoutTotals from "@/modules/checkout/components/checkout-totals"
import PromotionCode from "@/modules/checkout/components/promotion-code"
import Divider from "@/modules/common/components/divider"
import { B2BCart } from "@/types"
import { ChevronDown, ShoppingBag } from "@medusajs/icons"
import { AnimatePresence, m } from "motion/react"
import { useState } from "react"

const MobileOrderSummary = ({ cart }: { cart: B2BCart }) => {
  const [isOpen, setIsOpen] = useState(false)
  const itemCount =
    cart?.items?.reduce((acc, item) => acc + item.quantity, 0) || 0

  return (
    <div className="small:hidden rounded-card border border-border-subtle bg-surface-page shadow-card-rest overflow-hidden mb-2">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="mobile-checkout-summary-panel"
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        <div className="flex items-center gap-2.5">
          <ShoppingBag
            className="w-4 h-4 text-corewave-blue shrink-0"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold text-corewave-graphite">
            {isOpen ? "Hide order summary" : "Show order summary"}
          </span>
          <span className="font-mono text-xs text-text-muted tabular-nums">
            ({itemCount} {itemCount === 1 ? "item" : "items"})
          </span>
          <ChevronDown
            className={`w-4 h-4 text-text-secondary transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </div>
        <span className="text-base font-bold text-corewave-graphite tabular-nums">
          {convertToLocale({
            amount: cart?.total ?? 0,
            currency_code: cart?.currency_code,
          })}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <m.div
            id="mobile-checkout-summary-panel"
            key="mobile-order-summary"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: CW_EASE_OUT }}
            className="overflow-hidden border-t border-border-subtle"
          >
            <div className="p-4 flex flex-col gap-y-4">
              <ItemsPreviewTemplate
                items={cart?.items}
                currencyCode={cart.currency_code}
              />
              <Divider />
              <CheckoutTotals cartOrOrder={cart} />
              <Divider />
              <PromotionCode cart={cart} />
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default MobileOrderSummary
