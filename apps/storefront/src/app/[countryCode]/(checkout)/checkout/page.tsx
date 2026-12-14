import { retrieveCart } from "@/lib/data/cart"
import { retrieveCustomer } from "@/lib/data/customer"
import { getRuntimeStripePublishableKey } from "@/lib/util/stripe-config"
import MobileOrderSummary from "@/modules/checkout/components/mobile-order-summary"
import Wrapper from "@/modules/checkout/components/payment-wrapper"
import CheckoutForm from "@/modules/checkout/templates/checkout-form"
import CheckoutSummary from "@/modules/checkout/templates/checkout-summary"
import { B2BCart } from "@/types/global"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
  title: "Checkout",
}

export default async function Checkout(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const searchParams = await props.searchParams
  const cartId = searchParams.cartId as string
  const cart = (await retrieveCart(cartId)) as B2BCart

  if (!cart) {
    return notFound()
  }

  const customer = await retrieveCustomer()
  const stripePublishableKey = getRuntimeStripePublishableKey()

  return (
    <Wrapper cart={cart} stripePublishableKey={stripePublishableKey}>
      <div className="content-container py-6 small:py-10">
        <div className="mb-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-corewave-cyan-hover font-semibold">
            CoreWave Checkout
          </p>
          <h1 className="text-2xl small:text-3xl font-bold text-corewave-graphite mt-0.5">
            Complete your hardware order
          </h1>
        </div>

        <MobileOrderSummary cart={cart} />

        <div className="grid grid-cols-1 small:grid-cols-[1fr_416px] gap-6 items-start">
          <CheckoutForm
            cart={cart}
            customer={customer}
            stripePublishableKey={stripePublishableKey}
          />
          <div className="relative">
            <CheckoutSummary cart={cart} />
          </div>
        </div>
      </div>
    </Wrapper>
  )
}
