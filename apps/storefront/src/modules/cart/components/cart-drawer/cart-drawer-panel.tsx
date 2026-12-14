"use client"

import { VT_EASE_EXPO, rightDrawerVariants } from "@/lib/motion"
import { getCheckoutStep } from "@/lib/util/get-checkout-step"
import { convertToLocale } from "@/lib/util/money"
import AppliedPromotions from "@/modules/cart/components/applied-promotions"
import ApprovalStatusBanner from "@/modules/cart/components/approval-status-banner"
import ItemsTemplate from "@/modules/cart/templates/items"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import ShoppingBag from "@/modules/common/icons/shopping-bag"
import FreeShippingPriceNudge from "@/modules/shipping/components/free-shipping-price-nudge"
import { B2BCart, B2BCustomer } from "@/types"
import { StoreFreeShippingPrice } from "@/types/shipping-option/http"
import {
  ArrowRight,
  ExclamationCircle,
  LockClosedSolidMini,
  XMark,
} from "@medusajs/icons"
import { StoreCart } from "@medusajs/types"
import { Text } from "@medusajs/ui"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"

export default function CartDrawerPanel({
  isOpen,
  close,
  cancelTimer,
  cart,
  customer,
  freeShippingPrices,
  totalItems,
  subtotal,
  taxTotal,
  total,
  spendLimitExceeded,
}: {
  isOpen: boolean
  close: () => void
  cancelTimer: () => void
  cart: B2BCart | null | undefined
  customer: B2BCustomer | null
  freeShippingPrices: StoreFreeShippingPrice[]
  totalItems: number
  subtotal: number
  taxTotal: number
  total: number
  spendLimitExceeded: boolean
}) {
  const shouldReduceMotion = useReducedMotion()
  const [isMounted, setIsMounted] = useState(false)
  const items = cart?.items || []
  const promotions = cart?.promotions || []
  const checkoutStep = cart ? getCheckoutStep(cart) : undefined
  const checkoutPath = checkoutStep
    ? `/checkout?step=${checkoutStep}`
    : "/checkout"
  const isAud = cart?.currency_code?.toLowerCase() === "aud"

  useEffect(() => {
    setIsMounted(true)
  }, [])

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") {
      return
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  if (!isMounted || typeof document === "undefined") {
    return null
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[90]"
          data-testid="cart-drawer-portal"
        >
          <m.div
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2, ease: VT_EASE_EXPO }}
            onClick={close}
            aria-hidden="true"
            data-testid="cart-drawer-backdrop"
            className="fixed inset-0 z-[90] bg-voltra-black/75 backdrop-blur-sm"
          />

          <m.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            onMouseEnter={cancelTimer}
            variants={shouldReduceMotion ? undefined : rightDrawerVariants}
            initial={shouldReduceMotion ? false : "hidden"}
            animate="visible"
            exit={shouldReduceMotion ? undefined : "exit"}
            className="fixed inset-y-0 right-0 z-[100] flex h-dvh w-full max-w-md flex-col bg-white shadow-drawer border-l border-border-subtle"
            data-testid="cart-drawer"
          >
            <div className="flex items-center justify-between border-b border-border-subtle bg-white px-6 h-[72px] shrink-0">
              <div>
                <h2 className="font-display text-base font-semibold text-voltra-dark">
                  Shopping Cart
                </h2>
                <p className="text-xs text-text-muted tabular-nums">
                  {totalItems} {totalItems === 1 ? "item" : "items"}
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close cart drawer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-transparent text-text-secondary hover:bg-surface-muted hover:text-voltra-dark active:scale-[0.98] transition-[background-color,color,transform] duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
              >
                <XMark />
              </button>
            </div>

            {cart && items.length > 0 ? (
              <div className="flex flex-1 flex-col justify-between overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
                  {cart.approvals && cart.approvals.length > 0 && (
                    <ApprovalStatusBanner cart={cart} />
                  )}
                  {promotions.length > 0 && (
                    <AppliedPromotions promotions={promotions} />
                  )}
                  <ItemsTemplate
                    cart={cart}
                    showBorders={false}
                    showTotal={false}
                    compact
                  />
                </div>

                <div className="border-t border-border-subtle bg-white p-4 flex flex-col gap-3 shrink-0">
                  {freeShippingPrices && (
                    <FreeShippingPriceNudge
                      variant="inline"
                      cart={cart as StoreCart}
                      freeShippingPrices={freeShippingPrices}
                    />
                  )}

                  <div className="flex flex-col gap-1.5 text-xs">
                    <div className="flex justify-between text-neutral-600">
                      <span>Subtotal</span>
                      <span className="font-mono font-medium text-voltra-dark tabular-nums">
                        {convertToLocale({
                          amount: subtotal,
                          currency_code: cart.currency_code,
                        })}
                      </span>
                    </div>
                    <div className="flex justify-between text-neutral-600">
                      <span>{isAud ? "Estimated GST (Incl.)" : "Taxes"}</span>
                      <span className="font-mono tabular-nums">
                        {convertToLocale({
                          amount: taxTotal,
                          currency_code: cart.currency_code,
                        })}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-border-subtle pt-2 text-sm font-semibold text-voltra-dark">
                      <span>Total</span>
                      <span className="font-mono text-base font-bold tabular-nums">
                        {convertToLocale({
                          amount: total,
                          currency_code: cart.currency_code,
                        })}
                      </span>
                    </div>
                  </div>

                  {spendLimitExceeded && (
                    <div className="flex items-center gap-x-2 rounded-control border border-status-supplier/30 bg-status-supplier-bg p-3 text-xs text-voltra-dark">
                      <ExclamationCircle className="text-status-supplier shrink-0" />
                      <p>
                        This order exceeds your spending limit. Please contact
                        your manager for approval.
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    <LocalizedClientLink
                      href="/cart"
                      onClick={close}
                      className="inline-flex h-10 w-full items-center justify-center rounded-control border border-border-subtle bg-surface-subtle text-sm font-semibold text-voltra-dark hover:border-border-strong hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                    >
                      View Cart
                    </LocalizedClientLink>

                    <LocalizedClientLink
                      href={checkoutPath}
                      onClick={close}
                      className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-control text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan ${
                        spendLimitExceeded
                          ? "pointer-events-none bg-neutral-300 text-neutral-600"
                          : "bg-voltra-cyan text-voltra-black hover:bg-voltra-cyan-hover"
                      }`}
                    >
                      <LockClosedSolidMini />
                      <span>
                        {spendLimitExceeded
                          ? "Spending Limit Exceeded"
                          : "Checkout"}
                      </span>
                    </LocalizedClientLink>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center bg-white p-8 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-voltra-cyan-soft text-voltra-cyan-text border border-voltra-cyan-text/20">
                  <ShoppingBag fill="currentColor" />
                </div>
                <Text className="text-base font-semibold text-voltra-dark">
                  Your cart is empty
                </Text>
                <Text className="mt-1.5 mb-6 text-xs text-neutral-600 max-w-xs leading-relaxed">
                  Browse VOLTRA CPUs, graphics cards, memory kits, and
                  workstation builds to get started.
                </Text>
                <LocalizedClientLink
                  href="/store"
                  onClick={close}
                  className="inline-flex h-10 items-center gap-2 rounded-control bg-voltra-cyan px-5 text-sm font-semibold text-voltra-black hover:bg-voltra-cyan-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <span>Start Shopping</span>
                  <ArrowRight />
                </LocalizedClientLink>
              </div>
            )}
          </m.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
