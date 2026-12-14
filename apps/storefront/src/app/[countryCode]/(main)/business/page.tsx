import { listProducts } from "@/lib/data/products"
import { PageTransition } from "@/lib/motion"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ArrowRight, Buildings, CheckCircleSolid, ReceiptPercent, TruckFast } from "@medusajs/icons"
import { Metadata } from "next"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "CoreWave Business & Corporate Procurement | Australia",
  description:
    "B2B hardware supply, bulk corporate quotes, spending approvals, GST invoicing, and dedicated Sydney workshop dispatch across Australia.",
}

export default async function BusinessPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { response } = await listProducts({
    countryCode,
    queryParams: { limit: 1 },
  }).catch(() => ({ response: { products: [], count: 0 } }))

  const skuCount = response.count ?? 0
  const catalogueStat =
    skuCount > 0
      ? `${skuCount} stocked hardware SKUs`
      : "Expanding enterprise hardware catalogue"

  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh] py-10 small:py-14">
      <div className="content-container flex flex-col gap-10">
        <section className="rounded-card bg-gradient-to-br from-corewave-navy to-corewave-graphite p-8 small:p-12 text-white shadow-card">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="inline-flex rounded-pill bg-corewave-cyan/20 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-corewave-cyan">
              CoreWave Business · B2B Procurement
            </span>
            <span
              data-testid="business-sku-count"
              className="inline-flex rounded-pill border border-white/20 bg-white/10 px-3 py-1 font-mono text-[11px] font-semibold text-slate-200 tabular-nums"
            >
              {catalogueStat}
            </span>
          </div>
          <h1 className="text-3xl small:text-4xl font-bold tracking-tight max-w-2xl">
            Enterprise Hardware &amp; Custom Workstations Across Australia
          </h1>
          <p className="mt-4 text-sm small:text-base text-slate-300 max-w-2xl leading-relaxed">
            Built for IT managers, universities, creative studios, and SMBs.
            Manage company employees, configure monthly spending limits, request
            formal quotes from cart, and review tax invoices with full 10% GST
            clarity.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <LocalizedClientLink
              href="/account?view=register"
              className="inline-flex items-center gap-2 rounded-control bg-corewave-cyan px-5 py-3 text-sm font-bold text-corewave-graphite hover:bg-cyan-300 transition-colors"
            >
              <span>Request a Corporate Account</span>
              <ArrowRight className="w-4 h-4" />
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/account/quotes"
              className="inline-flex items-center gap-2 rounded-control border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <span>View B2B Quote Portal</span>
            </LocalizedClientLink>
          </div>
        </section>

        <section className="grid grid-cols-1 small:grid-cols-3 gap-5">
          <div className="rounded-card border border-border-subtle bg-surface-page p-6">
            <Buildings className="w-6 h-6 text-corewave-blue mb-3" />
            <h2 className="text-base font-bold text-corewave-graphite">
              Approval Workflows &amp; Spending Limits
            </h2>
            <p className="mt-2 text-xs text-text-secondary leading-relaxed">
              Assign company approvers and employee caps. Orders exceeding an
              employee limit seamlessly route for administrator approval.
            </p>
          </div>
          <div className="rounded-card border border-border-subtle bg-surface-page p-6">
            <ReceiptPercent className="w-6 h-6 text-corewave-blue mb-3" />
            <h2 className="text-base font-bold text-corewave-graphite">
              Formal B2B Quotes &amp; AUD GST Invoices
            </h2>
            <p className="mt-2 text-xs text-text-secondary leading-relaxed">
              Convert carts directly into formal quote requests, negotiate unit
              pricing with CoreWave operations, and settle via company invoice.
            </p>
          </div>
          <div className="rounded-card border border-border-subtle bg-surface-page p-6">
            <TruckFast className="w-6 h-6 text-corewave-blue mb-3" />
            <h2 className="text-base font-bold text-corewave-graphite">
              Sydney Workshop Assembly &amp; QC
            </h2>
            <p className="mt-2 text-xs text-text-secondary leading-relaxed">
              Order custom workstations at scale with serial number logging,
              POST/memory/thermal QC certification, and fast metro dispatch.
            </p>
          </div>
        </section>

        <section
          id="affiliates"
          className="rounded-card border border-border-subtle bg-surface-page p-7 flex flex-col small:flex-row items-start small:items-center justify-between gap-6"
        >
          <div className="max-w-2xl">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-corewave-blue">
              Affiliate &amp; System Integrator Partners
            </span>
            <h2 className="mt-1 text-xl font-bold text-corewave-graphite">
              Partner with CoreWave Commerce
            </h2>
            <ul className="mt-3 flex flex-col gap-1.5 text-xs text-text-secondary">
              <li className="flex items-center gap-2">
                <CheckCircleSolid className="w-4 h-4 text-status-stock shrink-0" />
                <span>
                  Transparent AUD pricing with live Sydney warehouse stock indicators.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircleSolid className="w-4 h-4 text-status-stock shrink-0" />
                <span>
                  Dedicated account onboarding and custom hardware build manifests.
                </span>
              </li>
            </ul>
          </div>
          <LocalizedClientLink
            href="/contact"
            className="inline-flex shrink-0 items-center gap-2 rounded-control bg-corewave-graphite px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            <span>Contact B2B Partnerships</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </LocalizedClientLink>
        </section>
      </div>
    </PageTransition>
  )
}
