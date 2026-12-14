import { getPaymentInfo, isManual } from "@/lib/constants"
import PaymentTest from "@/modules/checkout/components/payment-test"
import Radio from "@/modules/common/components/radio"
import { RadioGroup } from "@headlessui/react"
import { Text, clx } from "@medusajs/ui"
import React from "react"

type PaymentContainerProps = {
  paymentProviderId: string
  selectedPaymentOptionId: string | null
  disabled?: boolean
  stripeEnabled?: boolean
}

const PaymentContainer: React.FC<PaymentContainerProps> = ({
  paymentProviderId,
  selectedPaymentOptionId,
  disabled = false,
  stripeEnabled = false,
}) => {
  const isDevelopment = process.env.NODE_ENV === "development"
  const paymentInfo = getPaymentInfo(paymentProviderId, { stripeEnabled })
  const isPlaceholder = Boolean(paymentInfo?.isUiOnlyPlaceholder)
  const effectiveDisabled = disabled || isPlaceholder
  const isSelected =
    !effectiveDisabled && selectedPaymentOptionId === paymentProviderId
  const manual = isManual(paymentProviderId)

  return (
    <RadioGroup.Option
      key={paymentProviderId}
      value={paymentProviderId}
      disabled={effectiveDisabled}
      aria-disabled={effectiveDisabled ? "true" : undefined}
      className={clx(
        "flex flex-col gap-y-2 text-sm rounded-control border p-4 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
        effectiveDisabled
          ? "opacity-55 cursor-not-allowed bg-surface-subtle border-dashed border-border-subtle select-none pointer-events-none"
          : "cursor-pointer",
        !effectiveDisabled && isSelected
          ? "border-corewave-blue bg-corewave-blue/5 ring-1 ring-corewave-blue/20"
          : !effectiveDisabled &&
              "border-border-subtle bg-surface-page hover:border-border-strong"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-x-3">
          <Radio checked={isSelected} />
          <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
              <Text className="text-sm font-semibold text-corewave-graphite">
                {paymentInfo?.title || paymentProviderId}
              </Text>
              {manual && !effectiveDisabled && (
                <span className="inline-flex items-center rounded-full bg-status-stock-bg px-2 py-0.5 text-[11px] font-semibold text-status-stock">
                  Active Local Provider
                </span>
              )}
              {isPlaceholder && (
                <span className="inline-flex items-center rounded-full bg-surface-page border border-border-subtle px-2 py-0.5 text-[10px] font-semibold text-text-muted">
                  Sandbox — not enabled in this build
                </span>
              )}
            </div>
            {manual && (
              <span className="text-xs text-text-secondary mt-0.5">
                Creates an order locally for sandbox testing without external
                card capture.
              </span>
            )}
          </div>
          {manual && isDevelopment && (
            <PaymentTest className="hidden small:block" />
          )}
        </div>
        <span className="justify-self-end text-corewave-graphite shrink-0">
          {paymentInfo?.icon}
        </span>
      </div>
      {manual && isDevelopment && (
        <PaymentTest className="small:hidden text-[10px]" />
      )}
    </RadioGroup.Option>
  )
}

export default PaymentContainer
