"use client"

import { useCart } from "@/lib/context/cart-context"
import { PageTransition } from "@/lib/motion"
import { checkSpendingLimit } from "@/lib/util/check-spending-limit"
import ApprovalStatusBanner from "@/modules/cart/components/approval-status-banner"
import EmptyCartMessage from "@/modules/cart/components/empty-cart-message"
import SignInPrompt from "@/modules/cart/components/sign-in-prompt"
import ItemsTemplate from "@/modules/cart/templates/items"
import Summary from "@/modules/cart/templates/summary"
import { B2BCustomer } from "@/types/global"
import { Heading } from "@medusajs/ui"
import { useMemo } from "react"

const CartTemplate = ({ customer }: { customer: B2BCustomer | null }) => {
  const { cart } = useCart()

  const spendLimitExceeded = useMemo(
    () => checkSpendingLimit(cart, customer),
    [cart, customer]
  )

  const totalItems = useMemo(
    () => cart?.items?.reduce((acc, item) => acc + item.quantity, 0) || 0,
    [cart?.items]
  )

  return (
    <PageTransition className="small:py-12 py-6 bg-surface-subtle min-h-[70vh]">
      <div className="content-container" data-testid="cart-container">
        {cart?.items?.length ? (
          <div className="flex flex-col py-4 gap-y-6">
            <div className="pb-2 flex items-baseline justify-between gap-4 flex-wrap border-b border-border-subtle">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-corewave-cyan-hover font-semibold">
                  Shopping Cart
                </p>
                <Heading className="text-2xl small:text-3xl font-bold text-corewave-graphite mt-0.5">
                  You have{" "}
                  <span className="tabular-nums text-corewave-blue">
                    {totalItems}
                  </span>{" "}
                  {totalItems === 1 ? "item" : "items"} in your cart
                </Heading>
              </div>
              <span className="text-xs font-mono text-text-muted tabular-nums">
                Prices include AU GST where applicable
              </span>
            </div>
            <div className="grid grid-cols-1 small:grid-cols-[1fr_380px] gap-6 items-start">
              <div className="flex flex-col gap-y-4">
                {!customer && <SignInPrompt />}
                {cart?.approvals && cart.approvals.length > 0 && (
                  <ApprovalStatusBanner cart={cart} />
                )}
                <ItemsTemplate cart={cart} />
              </div>
              <div className="relative">
                <div className="flex flex-col gap-y-6 small:sticky small:top-24">
                  {cart && cart.region && (
                    <Summary
                      customer={customer}
                      spendLimitExceeded={spendLimitExceeded}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-6">
            <EmptyCartMessage />
          </div>
        )}
      </div>
    </PageTransition>
  )
}

export default CartTemplate
