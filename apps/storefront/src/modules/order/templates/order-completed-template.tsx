import { PageTransition } from "@/lib/motion"
import CheckoutTotals from "@/modules/checkout/components/checkout-totals"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import Help from "@/modules/order/components/help"
import Items from "@/modules/order/components/items"
import OrderDetails from "@/modules/order/components/order-details"
import PaymentDetails from "@/modules/order/components/payment-details"
import ShippingDetails from "@/modules/order/components/shipping-details"
import { B2BOrder } from "@/types/global"
import { ArrowRight, CheckCircleSolid } from "@medusajs/icons"
import { Heading } from "@medusajs/ui"

type OrderCompletedTemplateProps = {
  order: B2BOrder
}

export default async function OrderCompletedTemplate({
  order,
}: OrderCompletedTemplateProps) {
  return (
    <PageTransition className="py-8 small:py-12 min-h-[calc(100vh-64px)] bg-surface-subtle">
      <div className="content-container flex flex-col justify-center items-center max-w-4xl w-full">
        <div
          className="flex flex-col gap-6 w-full rounded-card border border-border-subtle bg-surface-page p-6 small:p-10 shadow-card-rest"
          data-testid="order-complete-container"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-subtle pb-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-status-stock-bg text-status-stock">
                <CheckCircleSolid className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-status-stock font-semibold">
                  Order Confirmed
                </p>
                <Heading
                  level="h1"
                  className="text-2xl small:text-3xl font-bold text-corewave-graphite mt-0.5"
                >
                  Thank you for your CoreWave order
                </Heading>
                <p className="text-sm text-text-secondary mt-1">
                  Your hardware order has been recorded and queued for
                  fulfilment.
                </p>
              </div>
            </div>

            <LocalizedClientLink
              href="/store"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-control bg-corewave-blue hover:bg-corewave-blue-hover px-5 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </LocalizedClientLink>
          </div>

          <OrderDetails order={order} />

          <div className="flex flex-col gap-y-4">
            <Heading
              level="h2"
              className="text-lg font-bold text-corewave-graphite"
            >
              Order Summary
            </Heading>
            <Items items={order.items} order={order} />
            <div className="rounded-control border border-border-subtle bg-surface-subtle p-4">
              <CheckoutTotals cartOrOrder={order} />
            </div>
          </div>

          <div className="grid grid-cols-1 small:grid-cols-2 gap-6 border-t border-border-subtle pt-6">
            <div>
              <ShippingDetails order={order} />
            </div>
            <div>
              <PaymentDetails order={order} />
            </div>
          </div>

          <div className="border-t border-border-subtle pt-4">
            <Help />
          </div>
        </div>
      </div>
    </PageTransition>
  )
}
