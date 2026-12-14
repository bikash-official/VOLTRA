"use client"

import {
  getMedusaPaymentsAccount,
  isMedusaPayments,
  isPaypal,
  isStripeLike,
} from "@/lib/constants"
import { isStripePublishableKeyConfigured } from "@/lib/util/stripe-config"
import { B2BCart } from "@/types"
import type { Stripe } from "@stripe/stripe-js"
import dynamic from "next/dynamic"
import React, { createContext } from "react"

const StripeWrapper = dynamic(() => import("./stripe-wrapper"), { ssr: false })
const PayPalScriptProvider = dynamic(
  () =>
    import("@paypal/react-paypal-js").then((mod) => mod.PayPalScriptProvider),
  { ssr: false }
)

type WrapperProps = {
  cart: B2BCart
  stripePublishableKey?: string
  children: React.ReactNode
}

export const StripeContext = createContext(false)

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_KEY
const medusaPaymentsKey =
  process.env.NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY

// loadStripe should only be called once per configuration, so we cache the promises.
const stripePromises = new Map<string, Promise<Stripe | null>>()

const getStripePromise = (key: string, stripeAccount?: string) => {
  const cacheKey = `${key}:${stripeAccount ?? ""}`
  if (!stripePromises.has(cacheKey)) {
    stripePromises.set(
      cacheKey,
      import("@stripe/stripe-js").then(({ loadStripe }) =>
        loadStripe(key, stripeAccount ? { stripeAccount } : undefined)
      )
    )
  }

  return stripePromises.get(cacheKey)!
}

const paypalClientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID

const Wrapper: React.FC<WrapperProps> = ({
  cart,
  stripePublishableKey,
  children,
}) => {
  const paymentSession = cart.payment_collection?.payment_sessions?.find(
    (s) => s.status === "pending"
  )

  const configuredStripeKey = isStripePublishableKeyConfigured(
    stripePublishableKey
  )
    ? stripePublishableKey!.trim()
    : isStripePublishableKeyConfigured(stripeKey)
    ? stripeKey!.trim()
    : undefined

  // CoreWave connected card payments bind to the configured Stripe connected account,
  // so Stripe.js is initialized with that account identifier when enabled.
  const key = isMedusaPayments(paymentSession?.provider_id)
    ? medusaPaymentsKey
    : configuredStripeKey
  const stripePromise = key
    ? getStripePromise(key, getMedusaPaymentsAccount(paymentSession))
    : null

  if (
    isStripeLike(paymentSession?.provider_id) &&
    paymentSession &&
    stripePromise
  ) {
    return (
      <StripeContext.Provider value={true}>
        <StripeWrapper
          paymentSession={paymentSession}
          stripeKey={key}
          stripePromise={stripePromise}
        >
          {children}
        </StripeWrapper>
      </StripeContext.Provider>
    )
  }

  if (
    isPaypal(paymentSession?.provider_id) &&
    paypalClientId !== undefined &&
    cart
  ) {
    return (
      <PayPalScriptProvider
        options={{
          "client-id": process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "test",
          currency: cart?.currency_code.toUpperCase(),
          intent: "authorize",
          components: "buttons",
        }}
      >
        {children}
      </PayPalScriptProvider>
    )
  }

  return <div>{children}</div>
}

export default Wrapper
