import { convertToLocale } from "@/lib/util/money"
import OrderCard from "@/modules/account/components/order-card"
import PreviouslyPurchasedProducts from "@/modules/account/components/previously-purchased"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { B2BCustomer } from "@/types/global"
import { HttpTypes } from "@medusajs/types"
import { ArrowRight, Buildings, CheckCircle, ShieldCheck } from "@medusajs/icons"
import { Heading } from "@medusajs/ui"

type OverviewProps = {
  customer: B2BCustomer | null
  orders: HttpTypes.StoreOrder[] | null
  region?: HttpTypes.StoreRegion | null
  numPendingApprovals?: number
}

const Overview = ({
  customer,
  orders,
  numPendingApprovals = 0,
}: OverviewProps) => {
  const company = customer?.employee?.company
  const employee = customer?.employee
  const companyCurrency = company?.currency_code || "aud"
  const formattedSpendingLimit =
    employee && typeof employee.spending_limit === "number" && employee.spending_limit > 0
      ? convertToLocale({
          amount: employee.spending_limit,
          currency_code: companyCurrency,
        })
      : "Unlimited / Admin"

  return (
    <div
      className="flex flex-col gap-6"
      data-testid="overview-page-wrapper"
    >
      {/* Account Greeting Header */}
      <div className="rounded-card border border-border-subtle bg-surface-page p-5 small:p-6 shadow-card-rest flex flex-col tablet:flex-row tablet:items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-corewave-cyan-hover font-semibold">
            {company ? "B2B Corporate Account" : "Customer Dashboard"}
          </p>
          <h1
            className="text-2xl font-bold text-corewave-graphite mt-0.5"
            data-testid="welcome-message"
            data-value={customer?.first_name}
          >
            Hello {customer?.first_name || customer?.email}
          </h1>
        </div>
        <div className="text-xs text-text-secondary bg-surface-subtle border border-border-subtle rounded-control px-3 py-2">
          Signed in as:{" "}
          <span
            className="font-semibold font-mono text-corewave-graphite"
            data-testid="customer-email"
            data-value={customer?.email}
          >
            {customer?.email}
          </span>
        </div>
      </div>

      {/* B2B Company, Spending Limit & Pending Approvals Cards */}
      {company && (
        <div className="grid grid-cols-1 mobile:grid-cols-3 gap-4">
          <div className="rounded-card border border-border-subtle bg-surface-page p-5 shadow-card-rest flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span className="font-mono uppercase tracking-wider font-semibold">
                Company Name
              </span>
              <Buildings className="w-4 h-4 text-corewave-blue" />
            </div>
            <p
              className="text-lg font-bold text-corewave-graphite truncate"
              data-testid="overview-company-name"
            >
              {company.name}
            </p>
            <LocalizedClientLink
              href="/account/company"
              className="inline-flex items-center gap-1 text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus w-fit"
            >
              <span>Manage company</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </LocalizedClientLink>
          </div>

          <div className="rounded-card border border-border-subtle bg-surface-page p-5 shadow-card-rest flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span className="font-mono uppercase tracking-wider font-semibold">
                Spending Limit
              </span>
              <ShieldCheck className="w-4 h-4 text-corewave-cyan-hover" />
            </div>
            <p
              className="text-lg font-bold font-mono tabular-nums text-corewave-graphite"
              data-testid="overview-spending-limit"
            >
              {formattedSpendingLimit}
            </p>
            <span className="text-xs text-text-secondary">
              Reset: {company.spending_limit_reset_frequency || "Monthly"}
            </span>
          </div>

          <div className="rounded-card border border-border-subtle bg-surface-page p-5 shadow-card-rest flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span className="font-mono uppercase tracking-wider font-semibold">
                Pending Approvals
              </span>
              <CheckCircle className="w-4 h-4 text-status-supplier" />
            </div>
            <p
              className="text-lg font-bold font-mono tabular-nums text-corewave-graphite"
              data-testid="overview-pending-approvals"
            >
              {numPendingApprovals}{" "}
              <span className="text-xs font-sans font-normal text-text-secondary">
                {numPendingApprovals === 1 ? "request" : "requests"}
              </span>
            </p>
            <LocalizedClientLink
              href="/account/approvals"
              className="inline-flex items-center gap-1 text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus w-fit"
            >
              <span>Review approvals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </LocalizedClientLink>
          </div>
        </div>
      )}

      {/* Profile & Addresses Quick Stats */}
      <div className="grid grid-cols-2 gap-4 rounded-card border border-border-subtle bg-surface-page p-5 shadow-card-rest">
        <div className="flex flex-col gap-y-1">
          <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-text-muted">
            Profile Completion
          </h3>
          <div className="flex items-baseline gap-x-2">
            <span
              className="text-3xl font-bold font-mono tabular-nums text-corewave-graphite"
              data-testid="customer-profile-completion"
              data-value={getProfileCompletion(customer)}
            >
              {getProfileCompletion(customer)}%
            </span>
            <span className="text-xs text-text-secondary">Completed</span>
          </div>
        </div>

        <div className="flex flex-col gap-y-1 border-l border-border-subtle pl-5">
          <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-text-muted">
            Saved Addresses
          </h3>
          <div className="flex items-baseline gap-x-2">
            <span
              className="text-3xl font-bold font-mono tabular-nums text-corewave-graphite"
              data-testid="addresses-count"
              data-value={customer?.addresses?.length || 0}
            >
              {customer?.addresses?.length || 0}
            </span>
            <span className="text-xs text-text-secondary">Saved</span>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="flex flex-col gap-y-3">
        <Heading level="h3" className="text-lg font-bold text-corewave-graphite">
          Recent Orders
        </Heading>
        <div className="flex flex-col gap-y-2.5" data-testid="orders-wrapper">
          {orders && orders.length > 0 ? (
            orders
              .slice(0, 5)
              .map((order) => <OrderCard order={order} key={order.id} />)
          ) : (
            <div
              className="rounded-card border border-dashed border-border-subtle bg-surface-page p-6 text-sm text-text-muted"
              data-testid="no-orders-message"
            >
              No recent orders yet.
            </div>
          )}
        </div>
      </div>

      {/* Previously Purchased Hardware */}
      <div className="flex flex-col gap-y-3">
        <Heading level="h3" className="text-lg font-bold text-corewave-graphite">
          Previously Purchased Items
        </Heading>
        <div
          className="flex flex-col gap-y-2.5"
          data-testid="previously-purchased-items-wrapper"
        >
          {orders && orders.length > 0 ? (
            <PreviouslyPurchasedProducts orders={orders} />
          ) : (
            <div
              className="rounded-card border border-dashed border-border-subtle bg-surface-page p-6 text-sm text-text-muted"
              data-testid="no-previously-purchased-items-message"
            >
              No previously purchased items.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const getProfileCompletion = (customer: B2BCustomer | null) => {
  let count = 0

  if (!customer) {
    return 0
  }

  if (customer.email) {
    count++
  }

  if (customer.first_name && customer.last_name) {
    count++
  }

  if (customer.phone) {
    count++
  }

  const billingAddress = customer.addresses?.find(
    (addr) => addr.is_default_billing
  )

  if (billingAddress) {
    count++
  }

  return (count / 4) * 100
}

export default Overview
