"use client"

import { getPaymentInfo, isCardPayment, isManual, isStripeLike } from "@/lib/constants"
import { initiatePaymentSession } from "@/lib/data/cart"
import { MotionScaleButton } from "@/lib/motion"
import { getPaymentErrorMessage } from "@/lib/util/payment-error"
import { isStripePublishableKeyConfigured } from "@/lib/util/stripe-config"
import ErrorMessage from "@/modules/checkout/components/error-message"
import PaymentContainer from "@/modules/checkout/components/payment-container"
import { StripeContext } from "@/modules/checkout/components/payment-wrapper"
import Bancontact from "@/modules/common/icons/bancontact"
import Divider from "@/modules/common/components/divider"
import Ideal from "@/modules/common/icons/ideal"
import PayPal from "@/modules/common/icons/paypal"
import Spinner from "@/modules/common/icons/spinner"
import { ApprovalStatusType } from "@/types"
import { RadioGroup } from "@headlessui/react"
import {
  CheckCircleSolid,
  CreditCard,
  LockClosedSolid,
} from "@medusajs/icons"
import { Container, Heading, Text, clx } from "@medusajs/ui"
import { PaymentElement } from "@stripe/react-stripe-js"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useContext, useEffect, useState } from "react"

const Payment = ({
  cart,
  availablePaymentMethods,
  stripePublishableKey,
}: {
  cart: any
  availablePaymentMethods: any[]
  stripePublishableKey?: string
}) => {
  const activeSession = cart.payment_collection?.payment_sessions?.find(
    (paymentSession: any) => paymentSession.status === "pending"
  )

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stripeMethodType, setStripeMethodType] = useState<string | null>(null)
  const [cardComplete, setCardComplete] = useState(false)

  const hasValidStripeKey = isStripePublishableKeyConfigured(
    stripePublishableKey || process.env.NEXT_PUBLIC_STRIPE_KEY
  )
  const hasStripeBackend = availablePaymentMethods?.some((m) =>
    isStripeLike(m.id)
  )
  const stripeEnabled = Boolean(hasValidStripeKey && hasStripeBackend)

  const selectableMethods = (availablePaymentMethods ?? []).filter(
    (m) => !getPaymentInfo(m.id, { stripeEnabled })?.isUiOnlyPlaceholder
  )
  const defaultMethodId =
    selectableMethods.find((m) => isManual(m.id))?.id ??
    selectableMethods[0]?.id ??
    ""

  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(
    activeSession?.provider_id &&
      !getPaymentInfo(activeSession.provider_id, { stripeEnabled })
        ?.isUiOnlyPlaceholder
      ? activeSession.provider_id
      : defaultMethodId
  )

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const isOpen = searchParams.get("step") === "payment"
  const cartApprovalStatus = cart.approval_status?.status
  const stripeReady = useContext(StripeContext)

  const paidByGiftcard =
    cart?.gift_cards && cart?.gift_cards?.length > 0 && cart?.total === 0

  const paymentReady =
    (activeSession && (cart?.shipping_methods?.length ?? 0) !== 0) ||
    paidByGiftcard

  const hasPaypalBackend = availablePaymentMethods?.some((m) =>
    String(m.id || "").includes("paypal")
  )
  const hasIdealBackend = availablePaymentMethods?.some((m) =>
    String(m.id || "").includes("ideal")
  )
  const hasBancontactBackend = availablePaymentMethods?.some((m) =>
    String(m.id || "").includes("bancontact")
  )

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams)
      params.set(name, value)
      return params.toString()
    },
    [searchParams]
  )

  const handleEdit = () => {
    router.push(pathname + "?" + createQueryString("step", "payment"), {
      scroll: false,
    })
  }

  const handleSubmit = async () => {
    setError(null)
    setIsLoading(true)
    try {
      const hasActiveSelectedSession = Boolean(
        activeSession && activeSession.provider_id === selectedPaymentMethod
      )
      const shouldInputCard =
        isStripeLike(selectedPaymentMethod) && !hasActiveSelectedSession

      if (!hasActiveSelectedSession) {
        await initiatePaymentSession(cart, {
          provider_id: selectedPaymentMethod,
        })
      }

      if (!shouldInputCard) {
        router.push(pathname + "?" + createQueryString("step", "review"), {
          scroll: false,
        })
      }
    } catch (err: any) {
      setError(err?.message || "Failed to select payment method.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    setError(null)
  }, [isOpen])

  return (
    <Container className="rounded-card border border-border-subtle bg-surface-page p-5 small:p-6 shadow-card-rest">
      <div className="flex flex-col gap-y-3">
        <div className="flex flex-row items-center justify-between w-full">
          <Heading
            level="h2"
            className={clx(
              "flex flex-row text-lg small:text-xl font-bold text-voltra-dark gap-x-2.5 items-center",
              {
                "opacity-50 pointer-events-none select-none":
                  !isOpen && !paymentReady,
              }
            )}
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-voltra-dark text-white text-xs font-mono">
              5
            </span>
            <span>Payment Method</span>
            {!isOpen && paymentReady && (
              <CheckCircleSolid className="text-status-stock" />
            )}
          </Heading>
          {!isOpen &&
            paymentReady &&
            cartApprovalStatus !== ApprovalStatusType.PENDING && (
              <button
                type="button"
                onClick={handleEdit}
                className="text-sm font-semibold text-voltra-cyan-text hover:text-voltra-cyan-hover rounded-control px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                data-testid="edit-payment-button"
              >
                Edit
              </button>
            )}
        </div>
        {(isOpen || (cart && paymentReady && activeSession)) && <Divider />}
      </div>

      <div className={isOpen ? "block pt-3" : "hidden"}>
        {!paidByGiftcard && availablePaymentMethods?.length ? (
          <>
            <RadioGroup
              value={selectedPaymentMethod}
              onChange={(value: string) => {
                if (
                  getPaymentInfo(value, { stripeEnabled })?.isUiOnlyPlaceholder
                )
                  return
                setSelectedPaymentMethod(value)
              }}
              className="flex flex-col gap-2.5"
            >
              {[...availablePaymentMethods]
                .sort((a, b) => String(a.id).localeCompare(String(b.id)))
                .map((paymentMethod) => (
                  <PaymentContainer
                    paymentProviderId={paymentMethod.id}
                    key={paymentMethod.id}
                    selectedPaymentOptionId={selectedPaymentMethod}
                    stripeEnabled={stripeEnabled}
                  />
                ))}
            </RadioGroup>

            <div className="mt-3 flex flex-col gap-2" data-testid="disabled-payment-placeholders">
              {[
                !hasStripeBackend && {
                  id: "stripe-card",
                  label: "Credit / Debit Card (Stripe)",
                  icon: <CreditCard className="text-text-muted shrink-0" />,
                },
                !hasPaypalBackend && {
                  id: "paypal-express",
                  label: "PayPal Express Checkout",
                  icon: <PayPal />,
                },
                !hasIdealBackend && {
                  id: "stripe-ideal",
                  label: "iDeal",
                  icon: <Ideal />,
                },
                !hasBancontactBackend && {
                  id: "stripe-bancontact",
                  label: "Bancontact",
                  icon: <Bancontact />,
                },
              ]
                .filter(Boolean)
                .map((item: any) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled
                    aria-disabled="true"
                    data-testid={`disabled-payment-${item.id}`}
                    className="w-full text-left flex items-center justify-between gap-3 rounded-control border border-dashed border-border-subtle bg-surface-subtle p-3.5 opacity-60 cursor-not-allowed select-none"
                  >
                    <div className="flex items-center gap-3">
                      {item.icon}
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-text-secondary">
                            {item.label}
                          </span>
                          <span className="rounded-full bg-surface-page border border-border-subtle px-2 py-0.5 text-[10px] font-semibold text-text-muted">
                            Sandbox — not enabled in this build
                          </span>
                        </div>
                        <p className="text-xs text-text-muted mt-0.5">
                          Non-interactive placeholder — gateway disabled in local mode.
                        </p>
                      </div>
                    </div>
                    <LockClosedSolid
                      className="w-4 h-4 text-text-muted shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                ))}
            </div>

            <p
              className="mt-3 text-xs text-text-muted"
              data-testid="payment-env-note"
            >
              Live card/PayPal providers are configured in the AWS deployment phase.
            </p>

            {stripeReady && isCardPayment(selectedPaymentMethod) && (
              <div className="mt-5 transition-all duration-150 ease-in-out">
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  Enter your payment details:
                </Text>

                <PaymentElement
                  options={{ layout: "accordion" }}
                  onChange={(e) => {
                    setStripeMethodType(e.value.type)
                    setError(null)
                    setCardComplete(e.complete)
                  }}
                  onLoadError={(e) => {
                    setCardComplete(false)
                    setError(
                      getPaymentErrorMessage(e.error) ??
                        "Could not load the payment methods."
                    )
                  }}
                />
              </div>
            )}
          </>
        ) : null}

        {paidByGiftcard && (
          <div className="flex flex-col w-1/3">
            <Text
              className="txt-medium text-ui-fg-subtle"
              data-testid="payment-method-summary"
            >
              Gift card
            </Text>
          </div>
        )}

        <div className="flex flex-col gap-y-2 items-end mt-5">
          <ErrorMessage
            error={error}
            data-testid="payment-method-error-message"
          />

          <MotionScaleButton
            type="button"
            onClick={handleSubmit}
            disabled={
              isLoading ||
              (stripeReady &&
                isCardPayment(selectedPaymentMethod) &&
                !cardComplete) ||
              (!selectedPaymentMethod && !paidByGiftcard)
            }
            className="h-10 px-6 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover text-voltra-black font-semibold font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            data-testid="submit-payment-button"
          >
            {isLoading ? (
              <>
                <Spinner />
                <span>Initializing payment...</span>
              </>
            ) : (!activeSession ||
                activeSession.provider_id !== selectedPaymentMethod) &&
              isStripeLike(selectedPaymentMethod) ? (
              "Enter payment details"
            ) : (
              "Review & Place Order"
            )}
          </MotionScaleButton>
        </div>
      </div>

      <div className={isOpen ? "hidden" : "block"}>
        {cart && paymentReady && activeSession ? (
          <div className="flex items-center justify-between gap-3 w-full pt-3">
            <Text
              className="text-sm font-medium text-text-secondary"
              data-testid="payment-method-summary"
            >
              {getPaymentInfo(selectedPaymentMethod, { stripeEnabled })
                ?.title || selectedPaymentMethod}
            </Text>
            <div
              className="flex gap-2 text-xs text-text-secondary items-center bg-surface-subtle border border-border-subtle rounded-control px-2.5 py-1.5"
              data-testid="payment-details-summary"
            >
              {getPaymentInfo(selectedPaymentMethod, { stripeEnabled })
                ?.icon || <CreditCard />}
              <span>
                {isStripeLike(selectedPaymentMethod) && stripeMethodType
                  ? formatStripeMethodType(stripeMethodType)
                  : getPaymentInfo(selectedPaymentMethod, { stripeEnabled })
                      ?.title}
              </span>
            </div>
          </div>
        ) : paidByGiftcard ? (
          <div className="flex flex-col w-1/3 pt-3">
            <Text className="txt-medium-plus text-ui-fg-base mb-1">
              Payment method
            </Text>
            <Text
              className="txt-medium text-ui-fg-subtle"
              data-testid="payment-method-summary"
            >
              Gift card
            </Text>
          </div>
        ) : null}
      </div>
    </Container>
  )
}

const formatStripeMethodType = (type: string) => {
  const label = type.replace(/_/g, " ")
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export default Payment
