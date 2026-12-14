"use client"

import { MotionScaleButton } from "@/lib/motion"
import { checkSpendingLimit } from "@/lib/util/check-spending-limit"
import { convertToLocale } from "@/lib/util/money"
import PaymentButton from "@/modules/checkout/components/payment-button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { RequestQuoteConfirmation } from "@/modules/quotes/components/request-quote-confirmation"
import { B2BCart, B2BCustomer } from "@/types"
import { ExclamationCircle } from "@medusajs/icons"
import { Text } from "@medusajs/ui"

const Review = ({
  cart,
  customer,
}: {
  cart: B2BCart
  customer: B2BCustomer | null
}) => {
  const spendLimitExceeded = customer
    ? checkSpendingLimit(cart, customer)
    : false

  const formattedLimit =
    customer?.employee?.spending_limit &&
    customer.employee.spending_limit > 0
      ? convertToLocale({
          amount: customer.employee.spending_limit,
          currency_code: cart.currency_code,
        })
      : null

  return (
    <div className="flex flex-col gap-y-3">
      <Text className="text-xs leading-relaxed text-text-muted">
        By completing this order, I agree to CoreWave Commerce&apos;s{" "}
        <LocalizedClientLink
          href="/terms"
          className="font-medium text-text-secondary underline hover:text-corewave-graphite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
          target="_blank"
        >
          Terms of Service
        </LocalizedClientLink>{" "}
        and{" "}
        <LocalizedClientLink
          href="/privacy"
          className="font-medium text-text-secondary underline hover:text-corewave-graphite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
          target="_blank"
        >
          Privacy Policy
        </LocalizedClientLink>
        .
      </Text>

      {spendLimitExceeded ? (
        <>
          <div className="flex items-start gap-x-2.5 bg-status-supplier-bg border border-status-supplier/40 p-3.5 rounded-control">
            <ExclamationCircle className="text-status-supplier w-4 h-4 mt-0.5 shrink-0" />
            <p className="text-corewave-graphite text-xs leading-relaxed">
              This order exceeds your spending limit
              {formattedLimit ? (
                <span className="font-mono font-bold tabular-nums">
                  {" "}
                  of {formattedLimit}
                </span>
              ) : null}
              . A quote request can be sent to your company administrator for
              approval.
            </p>
          </div>
          <RequestQuoteConfirmation>
            <MotionScaleButton
              type="button"
              className="w-full h-11 rounded-control bg-corewave-cyan hover:bg-corewave-cyan-hover text-corewave-graphite font-bold text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              Send Quote Request for Approval
            </MotionScaleButton>
          </RequestQuoteConfirmation>
          <MotionScaleButton
            type="button"
            className="w-full h-10 rounded-control bg-neutral-200 text-text-muted font-semibold text-xs cursor-not-allowed"
            disabled
          >
            Place Order (Over Limit)
          </MotionScaleButton>
        </>
      ) : (
        <PaymentButton cart={cart} data-testid="submit-order-button" />
      )}
    </div>
  )
}

export default Review
