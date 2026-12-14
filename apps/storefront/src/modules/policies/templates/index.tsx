import { PageTransition } from "@/lib/motion"
import { convertToLocale } from "@/lib/util/money"
import { formatDayRange, StorePolicies } from "@/lib/util/store-policies"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"

export const formatShippingRate = (rate: number, currencyCode: string) =>
  rate === 0
    ? "Free"
    : convertToLocale({ amount: rate, currency_code: currencyCode })

export const PolicyPage = ({
  title,
  eyebrow = "CoreWave Commerce Australia · Store Policy",
  children,
}: {
  title: string
  eyebrow?: string
  children: React.ReactNode
}) => (
  <PageTransition className="bg-surface-subtle min-h-[65vh] py-10 small:py-14">
    <div className="content-container max-w-4xl" data-testid="policy-page">
      <div className="rounded-card border border-border-subtle bg-corewave-navy text-white p-6 small:p-8 mb-6 shadow-sm">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold mb-2">
          {eyebrow}
        </p>
        <h1 className="text-2xl small:text-3xl font-bold tracking-tight">
          {title}
        </h1>
      </div>

      <div className="rounded-card border border-border-subtle bg-surface-page p-6 small:p-8 shadow-card-rest">
        <div className="mb-5">
          <PlaceholderNotice />
        </div>
        <div className="flex flex-col gap-5 text-sm small:text-base text-text-secondary leading-relaxed">
          {children}
        </div>

        <div className="mt-8 pt-6 border-t border-border-subtle flex flex-wrap gap-3 text-xs font-semibold">
          <LocalizedClientLink
            href="/shipping"
            className="text-corewave-blue hover:text-corewave-blue-hover"
          >
            Shipping &amp; Dispatch
          </LocalizedClientLink>
          <span className="text-border-strong" aria-hidden="true">
            ·
          </span>
          <LocalizedClientLink
            href="/warranty"
            className="text-corewave-blue hover:text-corewave-blue-hover"
          >
            Warranty &amp; ACL
          </LocalizedClientLink>
          <span className="text-border-strong" aria-hidden="true">
            ·
          </span>
          <LocalizedClientLink
            href="/returns"
            className="text-corewave-blue hover:text-corewave-blue-hover"
          >
            Returns Policy
          </LocalizedClientLink>
          <span className="text-border-strong" aria-hidden="true">
            ·
          </span>
          <LocalizedClientLink
            href="/contact"
            className="text-corewave-blue hover:text-corewave-blue-hover"
          >
            Contact Support
          </LocalizedClientLink>
        </div>
      </div>
    </div>
  </PageTransition>
)

export const PoliciesUnavailable = () => (
  <p className="text-text-secondary">
    Regional policy details for this market are configured in the CoreWave
    administration backend and will appear here once published.
  </p>
)

export const ShippingSummary = ({
  policies,
  currencyCode,
}: {
  policies: StorePolicies
  currencyCode: string
}) => (
  <dl className="grid grid-cols-1 mobile:grid-cols-3 gap-4 rounded-control border border-border-subtle bg-surface-subtle p-4">
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-medium text-text-muted uppercase tracking-wide">
        Standard Rate
      </dt>
      <dd className="text-base font-bold text-corewave-graphite tabular-nums">
        {formatShippingRate(policies.shippingRate, currencyCode)}
      </dd>
    </div>
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-medium text-text-muted uppercase tracking-wide">
        Warehouse Processing
      </dt>
      <dd className="text-base font-bold text-corewave-graphite tabular-nums">
        {formatDayRange(policies.handlingDays)} business days
      </dd>
    </div>
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-medium text-text-muted uppercase tracking-wide">
        Transit Window
      </dt>
      <dd className="text-base font-bold text-corewave-graphite tabular-nums">
        {formatDayRange(policies.transitDays)} business days
      </dd>
    </div>
  </dl>
)

export const PlaceholderNotice = () => (
  <div
    className="rounded-control border border-amber-500/40 bg-status-supplier-bg px-4 py-3 text-xs text-corewave-graphite"
    data-testid="policy-placeholder"
  >
    <p className="font-mono font-bold uppercase tracking-wider text-status-supplier mb-1">
      REVIEW WITH AUSTRALIAN LEGAL BEFORE GO-LIVE
    </p>
    <p>
      CoreWave Commerce operates this storefront in localhost sandbox mode.
      Confirm final ABN, Australian Consumer Law (ACL) warranty wording,
      privacy disclosures, and Greater Sydney dispatch terms with qualified
      Australian legal counsel prior to public cutover.
    </p>
  </div>
)
