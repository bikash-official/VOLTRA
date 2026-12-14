"use client"

import { isAdyen, isManual, isPaypal, isStripeLike } from "@/lib/constants"
import { createCartApproval, placeOrder } from "@/lib/data/cart"
import { VT_EASE_EXPO, MotionScaleButton } from "@/lib/motion"
import { getPaymentErrorMessage } from "@/lib/util/payment-error"
import ErrorMessage from "@/modules/checkout/components/error-message"
import Button from "@/modules/common/components/button"
import Spinner from "@/modules/common/icons/spinner"
import { B2BCart } from "@/types"
import { ApprovalStatusType } from "@/types/approval"
import { Container, Text, toast } from "@medusajs/ui"
import { OnApproveActions, OnApproveData } from "@paypal/paypal-js"
import { PayPalButtons, usePayPalScriptReducer } from "@paypal/react-paypal-js"
import { useElements, useStripe } from "@stripe/react-stripe-js"
import { LockClosedSolid, ShieldCheck } from "@medusajs/icons"
import { AnimatePresence, m } from "motion/react"
import { useParams } from "next/navigation"
import React, { useState } from "react"
import AdyenPaymentButton from "./adyen-payment-button"

type PaymentButtonProps = {
  cart: B2BCart
  "data-testid": string
}

const isNextRedirectError = (err: any) => {
  return (
    typeof err?.digest === "string" && err.digest.startsWith("NEXT_REDIRECT")
  ) || (typeof err?.message === "string" && err.message.includes("NEXT_REDIRECT"))
}

const completeCart = async (cart: B2BCart) => {
  const response = await placeOrder(cart.id).catch((err) => {
    if (!isNextRedirectError(err)) {
      const msg =
        typeof err?.message === "string" && err.message.trim()
          ? err.message
          : "Payment failed, please try again."
      throw new Error(msg)
    }
    throw err
  })

  if (response?.type === "cart") {
    throw new Error(response.error.message || "Could not complete your order.")
  }
}

const SecuringOrderOverlay = ({ visible }: { visible: boolean }) => {
  return (
    <AnimatePresence>
      {visible && (
        <m.div
          key="securing-order-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: VT_EASE_EXPO }}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="securing-order-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-voltra-dark/70 backdrop-blur-sm p-4"
          data-testid="placing-order-overlay"
        >
          <m.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2, ease: VT_EASE_EXPO }}
            className="w-full max-w-sm rounded-card border border-border-subtle bg-surface-page p-7 text-center shadow-2xl"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-voltra-cyan-text/10 text-voltra-cyan-text">
              <Spinner size={28} />
            </div>
            <h2
              id="securing-order-title"
              className="text-lg font-bold text-voltra-dark"
            >
              Securing your hardware...
            </h2>
            <p className="mt-1.5 text-sm text-text-secondary">
              Confirming inventory allocation and registering your VOLTRA
              order.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-status-stock">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Local checkout verification in progress</span>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  )
}

const PaymentButton: React.FC<PaymentButtonProps> = ({
  cart,
  "data-testid": dataTestId,
}) => {
  const notReady =
    !cart ||
    !cart.shipping_address ||
    !cart.billing_address ||
    !cart.email ||
    (cart.shipping_methods?.length ?? 0) < 1

  const { requires_admin_approval, requires_sales_manager_approval } =
    cart.company?.approval_settings || {}

  const requiresApproval =
    requires_admin_approval || requires_sales_manager_approval

  const cartApprovalStatus = cart?.approval_status?.status

  if (requiresApproval && cartApprovalStatus !== ApprovalStatusType.APPROVED) {
    return <RequestApprovalButton cart={cart} notReady={notReady} />
  }

  const paymentSession =
    cart.payment_collection?.payment_sessions?.find(
      (s) => s.status === "pending"
    ) ?? cart.payment_collection?.payment_sessions?.[0]

  switch (true) {
    case isStripeLike(paymentSession?.provider_id):
      return (
        <StripePaymentButton
          notReady={notReady}
          cart={cart}
          data-testid={dataTestId}
        />
      )
    case isAdyen(paymentSession?.provider_id):
      return (
        <AdyenPaymentButton
          notReady={notReady}
          cart={cart}
          data-testid={dataTestId}
        />
      )
    case isManual(paymentSession?.provider_id):
      return (
        <ManualTestPaymentButton
          notReady={notReady}
          data-testid={dataTestId}
          cart={cart}
        />
      )
    case isPaypal(paymentSession?.provider_id):
      return (
        <PayPalPaymentButton
          notReady={notReady}
          cart={cart}
          data-testid={dataTestId}
        />
      )
    default:
      return (
        <div className="flex flex-col gap-1.5">
          <MotionScaleButton
            type="button"
            disabled
            className="w-full h-11 rounded-control bg-neutral-200 text-text-muted font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-not-allowed"
          >
            <LockClosedSolid className="w-4 h-4" aria-hidden="true" />
            <span>Complete steps above to Place Order</span>
          </MotionScaleButton>
        </div>
      )
  }
}

const RequestApprovalButton = ({
  cart,
  notReady,
}: {
  cart: B2BCart
  notReady: boolean
}) => {
  const [submitting, setSubmitting] = useState(false)

  const { requires_admin_approval, requires_sales_manager_approval } =
    cart.company?.approval_settings || {}

  const cartApprovalStatus = cart?.approval_status?.status
  const isPendingAdminApproval =
    cartApprovalStatus === ApprovalStatusType.PENDING

  const createApproval = async () => {
    setSubmitting(true)

    await createCartApproval(cart.id, cart.customer!.id).catch((err) => {
      toast.error(err.message)
    })

    setSubmitting(false)
  }

  return (
    <Container className="flex flex-col gap-y-2.5 p-0 shadow-none bg-transparent">
      <div className="rounded-control border border-voltra-cyan/30 bg-voltra-cyan/5 p-3 text-center">
        <Text className="text-voltra-dark text-xs leading-relaxed">
          {isPendingAdminApproval
            ? "An approval request has been sent to your company administrator for approval."
            : requires_admin_approval && requires_sales_manager_approval
            ? "This order requires approval by both a company admin and a sales manager."
            : requires_admin_approval
            ? "This order requires approval by a company admin."
            : "This order requires approval by a sales manager."}
        </Text>
      </div>
      <MotionScaleButton
        type="button"
        className="w-full h-11 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover text-voltra-black font-semibold font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        disabled={notReady || isPendingAdminApproval || submitting}
        onClick={createApproval}
      >
        {submitting ? (
          <>
            <Spinner />
            <span>Submitting approval...</span>
          </>
        ) : isPendingAdminApproval ? (
          "Approval Requested"
        ) : (
          "Request Approval"
        )}
      </MotionScaleButton>
    </Container>
  )
}

const StripePaymentButton = ({
  cart,
  notReady,
  "data-testid": dataTestId,
}: {
  cart: B2BCart
  notReady: boolean
  "data-testid"?: string
}) => {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const onPaymentCompleted = async () => {
    try {
      await completeCart(cart)
    } catch (err: any) {
      if (isNextRedirectError(err)) {
        return
      }
      const message = err?.message || "Payment failed, please try again."
      setErrorMessage(message)
      toast.error(message)
      setSubmitting(false)
    }
  }

  const stripe = useStripe()
  const elements = useElements()
  const { countryCode } = useParams()

  const disabled = !stripe || !elements ? true : false

  const handlePayment = async () => {
    setErrorMessage(null)
    setSubmitting(true)

    if (!stripe || !elements || !cart) {
      setSubmitting(false)
      return
    }

    await stripe
      .confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/api/payment-return?cart_id=${cart.id}&country_code=${countryCode}`,
          payment_method_data: {
            billing_details: {
              name:
                cart.billing_address?.first_name +
                " " +
                cart.billing_address?.last_name,
              address: {
                city: cart.billing_address?.city ?? undefined,
                country: cart.billing_address?.country_code ?? undefined,
                line1: cart.billing_address?.address_1 ?? undefined,
                line2: cart.billing_address?.address_2 ?? undefined,
                postal_code: cart.billing_address?.postal_code ?? undefined,
                state: cart.billing_address?.province ?? undefined,
              },
              email: cart.email,
              phone: cart.billing_address?.phone ?? undefined,
            },
          },
        },
        redirect: "if_required",
      })
      .then(({ error, paymentIntent }) => {
        if (error) {
          const pi = error.payment_intent

          if (
            (pi && pi.status === "requires_capture") ||
            (pi && pi.status === "succeeded")
          ) {
            return onPaymentCompleted()
          }

          const message =
            getPaymentErrorMessage(error) ?? "Payment failed, please try again."
          setErrorMessage(message)
          toast.error(message)
          setSubmitting(false)
          return
        }

        if (
          paymentIntent &&
          (paymentIntent.status === "requires_capture" ||
            paymentIntent.status === "succeeded")
        ) {
          return onPaymentCompleted()
        }

        setSubmitting(false)
      })
      .catch((error) => {
        const message =
          getPaymentErrorMessage(error) ?? "Payment failed, please try again."
        setErrorMessage(message)
        toast.error(message)
        setSubmitting(false)
      })
  }

  return (
    <>
      <SecuringOrderOverlay visible={submitting} />
      <MotionScaleButton
        type="button"
        className="w-full h-11 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover text-voltra-black font-semibold font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        disabled={disabled || notReady || submitting}
        onClick={handlePayment}
        data-testid={dataTestId}
      >
        {submitting ? (
          <>
            <Spinner />
            <span>Securing your hardware...</span>
          </>
        ) : (
          "Place Order"
        )}
      </MotionScaleButton>
      <ErrorMessage
        error={errorMessage}
        data-testid="stripe-payment-error-message"
      />
    </>
  )
}

const PayPalPaymentButton = ({
  cart,
  notReady,
  "data-testid": dataTestId,
}: {
  cart: B2BCart
  notReady: boolean
  "data-testid"?: string
}) => {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const onPaymentCompleted = async () => {
    try {
      await completeCart(cart)
    } catch (err: any) {
      if (isNextRedirectError(err)) {
        return
      }
      const message = err?.message || "Payment failed, please try again."
      setErrorMessage(message)
      toast.error(message)
      setSubmitting(false)
    }
  }

  const session = cart.payment_collection?.payment_sessions?.find(
    (s) => s.status === "pending"
  )

  const handlePayment = async (
    _data: OnApproveData,
    actions: OnApproveActions
  ) => {
    setErrorMessage(null)
    setSubmitting(true)
    actions?.order
      ?.authorize()
      .then((authorization) => {
        if (authorization.status !== "COMPLETED") {
          const message = `An error occurred, status: ${authorization.status}`
          setErrorMessage(message)
          toast.error(message)
          setSubmitting(false)
          return
        }
        onPaymentCompleted()
      })
      .catch(() => {
        const message = "An unknown error occurred, please try again."
        setErrorMessage(message)
        toast.error(message)
        setSubmitting(false)
      })
  }

  const [{ isPending, isResolved }] = usePayPalScriptReducer()

  if (isPending) {
    return <Spinner />
  }

  if (isResolved) {
    return (
      <>
        <SecuringOrderOverlay visible={submitting} />
        <PayPalButtons
          style={{ layout: "horizontal" }}
          createOrder={async () => session?.data.id as string}
          onApprove={handlePayment}
          disabled={notReady || submitting || isPending}
          data-testid={dataTestId}
        />
        <ErrorMessage
          error={errorMessage}
          data-testid="paypal-payment-error-message"
        />
      </>
    )
  }

  return null
}

const ManualTestPaymentButton = ({
  notReady,
  cart,
  "data-testid": dataTestId = "submit-order-button",
}: {
  notReady: boolean
  cart: B2BCart
  "data-testid"?: string
}) => {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const onPaymentCompleted = async () => {
    try {
      await completeCart(cart)
    } catch (err: any) {
      if (isNextRedirectError(err)) {
        return
      }
      const message = err?.message || "Payment failed, please try again."
      setErrorMessage(message)
      toast.error(message)
      setSubmitting(false)
    }
  }

  const handlePayment = () => {
    setErrorMessage(null)
    setSubmitting(true)
    onPaymentCompleted()
  }

  return (
    <>
      <SecuringOrderOverlay visible={submitting} />
      <MotionScaleButton
        type="button"
        className="w-full h-11 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover text-voltra-black font-semibold font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        disabled={notReady || submitting}
        onClick={handlePayment}
        data-testid={dataTestId}
      >
        {submitting ? (
          <>
            <Spinner />
            <span>Securing your hardware...</span>
          </>
        ) : (
          "Place Order"
        )}
      </MotionScaleButton>
      <ErrorMessage
        error={errorMessage}
        data-testid="manual-payment-error-message"
      />
    </>
  )
}

export default PaymentButton
