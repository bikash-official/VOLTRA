import { retrieveCustomer } from "@/lib/data/customer"
import ItemsPreviewTemplate from "@/modules/cart/templates/preview"
import CheckoutTotals from "@/modules/checkout/components/checkout-totals"
import PromotionCode from "@/modules/checkout/components/promotion-code"
import Review from "@/modules/checkout/components/review"
import Divider from "@/modules/common/components/divider"
import { B2BCart } from "@/types"
import { ShieldCheck } from "@medusajs/icons"
import { Container, Heading } from "@medusajs/ui"

const CheckoutSummary = async ({ cart }: { cart: B2BCart }) => {
  const customer = await retrieveCustomer()
  const itemCount =
    cart?.items?.reduce((acc, item) => acc + item.quantity, 0) || 0

  return (
    <Container className="small:sticky small:top-24 h-fit w-full flex flex-col gap-y-4 rounded-card border border-border-subtle bg-surface-page p-5 small:p-6 shadow-card-rest">
      <div className="hidden small:flex items-center justify-between border-b border-border-subtle pb-3">
        <div>
          <Heading
            level="h2"
            className="text-base font-bold text-corewave-graphite"
          >
            Order Summary
          </Heading>
          <p className="text-xs text-text-muted font-mono tabular-nums mt-0.5">
            {itemCount} {itemCount === 1 ? "item" : "items"} in order
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-status-stock">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          AU GST Ready
        </span>
      </div>

      <div className="hidden small:block">
        <ItemsPreviewTemplate
          items={cart?.items}
          currencyCode={cart.currency_code}
        />
        <Divider className="my-4" />
      </div>

      <CheckoutTotals cartOrOrder={cart} />
      <Divider />
      <PromotionCode cart={cart} />
      <Divider />
      <Review cart={cart} customer={customer} />
    </Container>
  )
}

export default CheckoutSummary
