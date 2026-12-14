import { listCartShippingMethods } from "@/lib/data/fulfillment"
import { listCartPaymentMethods } from "@/lib/data/payment"
import ApprovalStatusBanner from "@/modules/cart/components/approval-status-banner"
import SignInPrompt from "@/modules/cart/components/sign-in-prompt"
import BillingAddress from "@/modules/checkout/components/billing-address"
import Company from "@/modules/checkout/components/company"
import ContactDetails from "@/modules/checkout/components/contact-details"
import Payment from "@/modules/checkout/components/payment"
import Shipping from "@/modules/checkout/components/shipping"
import ShippingAddress from "@/modules/checkout/components/shipping-address"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ApprovalStatusType, B2BCart, B2BCustomer } from "@/types"
import { ArrowLeft } from "@medusajs/icons"

export default async function CheckoutForm({
  cart,
  customer,
  stripePublishableKey,
}: {
  cart: B2BCart | null
  customer: B2BCustomer | null
  stripePublishableKey?: string
}) {
  if (!cart) {
    return null
  }

  const shippingMethods = await listCartShippingMethods(cart.id)
  const paymentMethods = await listCartPaymentMethods(cart.region?.id ?? "")
  const requiresApproval =
    cart.company?.approval_settings?.requires_admin_approval ||
    cart.company?.approval_settings?.requires_sales_manager_approval

  if (!shippingMethods || !paymentMethods) {
    return null
  }

  return (
    <div className="w-full flex flex-col gap-y-4">
      <div className="flex items-center justify-between gap-3 pb-1">
        <LocalizedClientLink
          className="inline-flex items-center gap-2 text-sm font-semibold text-text-secondary hover:text-corewave-graphite rounded-control px-2.5 py-1.5 bg-surface-page border border-border-subtle shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus w-fit"
          href="/cart"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to shopping cart</span>
        </LocalizedClientLink>
        <span className="hidden small:inline-block font-mono text-xs text-text-muted">
          AUD · GST Included where applicable
        </span>
      </div>

      {!customer ? <SignInPrompt /> : null}

      {cart.approval_status &&
        cart.approval_status.status !== ApprovalStatusType.APPROVED && (
          <ApprovalStatusBanner cart={cart} />
        )}

      {cart?.company && <Company cart={cart} />}

      <ShippingAddress cart={cart} customer={customer} />

      <BillingAddress cart={cart} />

      <Shipping cart={cart} availableShippingMethods={shippingMethods} />

      <ContactDetails cart={cart} customer={customer} />

      {(customer?.employee?.is_admin &&
        cart.approval_status?.status === ApprovalStatusType.APPROVED) ||
      !requiresApproval ? (
        <Payment
          cart={cart}
          availablePaymentMethods={paymentMethods}
          stripePublishableKey={stripePublishableKey}
        />
      ) : null}
    </div>
  )
}
