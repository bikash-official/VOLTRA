import { Metadata } from "next"

import { getStorePolicies } from "@/lib/data/store-policies"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import {
  PoliciesUnavailable,
  PolicyPage,
  ShippingSummary,
} from "@/modules/policies/templates"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Shipping, Dispatch & Click & Collect",
  description:
    "Australian metro, regional, express courier rates, Sydney warehouse dispatch cut-offs, and Click & Collect eligibility at CoreWave Commerce.",
}

export default async function ShippingPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { current, currencyCode } = await getStorePolicies(countryCode)

  return (
    <PolicyPage
      title="Shipping, Dispatch & Click & Collect"
      eyebrow="CoreWave Commerce Australia · Fulfilment & Logistics"
    >
      {current ? (
        <>
          <p className="text-corewave-graphite font-medium">
            In-stock components are picked and packed at our Sydney hub for
            tracked Australia-wide delivery or Greater Sydney Click &amp;
            Collect.
          </p>

          <ShippingSummary policies={current} currencyCode={currencyCode} />

          <div className="grid grid-cols-1 mobile:grid-cols-2 gap-4">
            <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-1.5">
              <h2 className="text-sm font-semibold text-corewave-graphite">
                Standard Metro &amp; Regional Couriers
              </h2>
              <p className="text-xs small:text-sm text-text-secondary">
                Orders containing Sydney-stocked items typically leave the
                warehouse within 1–2 business days. Metro deliveries arrive in
                2–5 business days; regional NSW, QLD, VIC, SA, WA, TAS, and NT
                postcodes allow 3–7 business days.
              </p>
            </div>

            <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-1.5">
              <h2 className="text-sm font-semibold text-corewave-graphite">
                Express Air &amp; Click &amp; Collect
              </h2>
              <p className="text-xs small:text-sm text-text-secondary">
                Express Courier targets 1–2 business days between major east
                coast capitals. Greater Sydney postcodes (2000–2234, 2555–2574,
                2745–2770) qualify for Click &amp; Collect when every line item
                is in stock locally.
              </p>
            </div>
          </div>

          <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-corewave-graphite">
              Supplier Stock &amp; Custom PC Assembly Timelines
            </h2>
            <ul className="list-disc pl-5 text-xs small:text-sm text-text-secondary space-y-1.5">
              <li>
                Items marked <strong>Available at Supplier</strong> reflect live
                Australian distributor lead times plus 1 business day for Sydney
                hub consolidation before courier handover.
              </li>
              <li>
                Custom PC Builder and prebuilt systems include dedicated
                workshop assembly, cable routing, BIOS validation, and 6-point
                QC stress testing before shipment in foam-stabilised packaging.
              </li>
              <li>
                Exact courier rates and eligibility are calculated automatically
                from your delivery postcode at checkout.
              </li>
            </ul>
          </div>

          <p className="text-xs text-text-muted">
            Need help with a multi-pallet B2B delivery or scheduled commercial
            drop?{" "}
            <LocalizedClientLink
              href="/contact"
              className="font-semibold text-corewave-blue hover:text-corewave-blue-hover"
            >
              Contact our Sydney dispatch desk
            </LocalizedClientLink>
            .
          </p>
        </>
      ) : (
        <PoliciesUnavailable />
      )}
    </PolicyPage>
  )
}
