"use client"

import { useCart } from "@/lib/context/cart-context"
import { MotionScaleButton } from "@/lib/motion"
import { convertToLocale } from "@/lib/util/money"
import { getCheckoutStep } from "@/lib/util/get-checkout-step"
import CartToCsvButton from "@/modules/cart/components/cart-to-csv-button"
import CartTotals from "@/modules/cart/components/cart-totals"
import PromotionCode from "@/modules/checkout/components/promotion-code"
import Button from "@/modules/common/components/button"
import Divider from "@/modules/common/components/divider"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { RequestQuoteConfirmation } from "@/modules/quotes/components/request-quote-confirmation"
import { RequestQuotePrompt } from "@/modules/quotes/components/request-quote-prompt"
import { B2BCustomer } from "@/types"
import { ApprovalStatusType } from "@/types/approval"
import { ArrowRight, ExclamationCircle, ShieldCheck } from "@medusajs/icons"
import { Container } from "@medusajs/ui"

type SummaryProps = {
  customer: B2BCustomer | null
  spendLimitExceeded: boolean
}

const Summary = ({ customer, spendLimitExceeded }: SummaryProps) => {
  const { handleEmptyCart, cart } = useCart()

  if (!cart) return null

  const checkoutStep = getCheckoutStep(cart)
  const checkoutPath = checkoutStep
    ? `/checkout?step=${checkoutStep}`
    : "/checkout"

  const checkoutButtonLink = checkoutPath

  const isPendingApproval = cart?.approvals?.some(
    (approval) => approval?.status === ApprovalStatusType.PENDING
  )

  const formattedLimit =
    customer?.employee?.spending_limit &&
    customer.employee.spending_limit > 0
      ? convertToLocale({
          amount: customer.employee.spending_limit,
          currency_code: cart.currency_code,
        })
      : null

  return (
    <Container className="flex flex-col gap-y-4 rounded-card border border-border-subtle bg-surface-page p-5 shadow-card-rest">
      <div className="flex items-center justify-between border-b border-border-subtle pb-3">
        <h2 className="text-base font-bold text-voltra-dark">
          Order Summary
        </h2>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-status-stock">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          AU Local Sandbox
        </span>
      </div>
      <CartTotals />
      <Divider />
      <PromotionCode cart={cart} />
      <Divider className="my-1" />
      {spendLimitExceeded && (
        <div className="flex items-start gap-x-2 bg-status-supplier-bg border border-status-supplier/30 p-3 rounded-control">
          <ExclamationCircle className="text-status-supplier w-4 h-4 mt-0.5 shrink-0" />
          <p className="text-voltra-dark text-xs leading-relaxed">
            This order exceeds your spending limit
            {formattedLimit ? (
              <span className="font-mono font-semibold tabular-nums">
                {" "}
                of {formattedLimit}
              </span>
            ) : null}
            . Use Request Quote below to send it to your company administrator
            for approval.
          </p>
        </div>
      )}
      <LocalizedClientLink
        href={checkoutButtonLink}
        data-testid="checkout-button"
        className="w-full"
      >
        <MotionScaleButton
          type="button"
          className="w-full h-11 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover text-voltra-black font-semibold font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          disabled={spendLimitExceeded}
        >
          <span>
            {spendLimitExceeded
              ? "Spending Limit Exceeded"
              : "Proceed to Checkout"}
          </span>
          {!spendLimitExceeded && (
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          )}
        </MotionScaleButton>
      </LocalizedClientLink>
      <div className="flex flex-col gap-y-2 pt-1">
        {!!customer && (
          <RequestQuoteConfirmation>
            <Button
              className="w-full h-10 rounded-control border border-border-subtle shadow-none hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-border-focus"
              variant="secondary"
              disabled={isPendingApproval}
            >
              Request Quote
            </Button>
          </RequestQuoteConfirmation>
        )}
        {!customer && (
          <RequestQuotePrompt>
            <Button
              className="w-full h-10 rounded-control border border-border-subtle shadow-none hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-border-focus"
              variant="secondary"
              disabled={isPendingApproval}
            >
              Request Quote
            </Button>
          </RequestQuotePrompt>
        )}
        <CartToCsvButton cart={cart} />
        <Button
          onClick={handleEmptyCart}
          className="w-full h-10 rounded-control border border-border-subtle shadow-none text-text-secondary hover:text-status-oos hover:bg-status-oos-bg/50 focus-visible:ring-2 focus-visible:ring-border-focus"
          variant="secondary"
          disabled={isPendingApproval}
        >
          Empty Cart
        </Button>
      </div>
    </Container>
  )
}

export default Summary
