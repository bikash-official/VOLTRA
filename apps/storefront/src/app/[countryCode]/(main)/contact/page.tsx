import { Metadata } from "next"

import { STORE_NAME } from "@/lib/util/site"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { PolicyPage } from "@/modules/policies/templates"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Contact CoreWave Support",
  description: `Reach ${STORE_NAME} Sydney customer service, workshop PC build technicians, RMA claims, and B2B procurement specialists.`,
}

export default function ContactPage() {
  return (
    <PolicyPage
      title="Contact CoreWave Support"
      eyebrow="CoreWave Commerce Australia · Sydney Help Centre"
    >
      <p className="text-corewave-graphite font-medium">
        Have a question about stock availability, custom PC compatibility,
        corporate quoting, or an existing order? Reach the right Sydney team
        below with your order ID or SKU handy.
      </p>

      <div className="grid grid-cols-1 mobile:grid-cols-2 gap-4">
        <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-1.5">
          <h2 className="text-sm font-semibold text-corewave-graphite">
            Orders, Shipping &amp; General Enquiries
          </h2>
          <p className="text-xs small:text-sm text-text-secondary">
            Lodge a tracked support ticket linked directly to your order from
            your customer portal for faster dispatch and tracking responses.
          </p>
          <LocalizedClientLink
            href="/account/support"
            className="mt-1 text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover"
          >
            Open Support Ticket Portal →
          </LocalizedClientLink>
        </div>

        <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-1.5">
          <h2 className="text-sm font-semibold text-corewave-graphite">
            Warranty, DOA &amp; RMA Claims
          </h2>
          <p className="text-xs small:text-sm text-text-secondary">
            Submit hardware fault reports and serial numbers directly to our
            Sydney RMA technicians for assessment and replacement tracking.
          </p>
          <LocalizedClientLink
            href="/account/rma"
            className="mt-1 text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover"
          >
            Lodge RMA Claim →
          </LocalizedClientLink>
        </div>

        <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-1.5">
          <h2 className="text-sm font-semibold text-corewave-graphite">
            B2B Quotes &amp; Trade Procurement
          </h2>
          <p className="text-xs small:text-sm text-text-secondary">
            Request fleet pricing, education quotes, or corporate account
            onboarding with employee spending limits and approval rules.
          </p>
          <LocalizedClientLink
            href="/business"
            className="mt-1 text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover"
          >
            Explore CoreWave Business →
          </LocalizedClientLink>
        </div>

        <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-1.5">
          <h2 className="text-sm font-semibold text-corewave-graphite">
            Sydney Warehouse &amp; Operating Hours
          </h2>
          <p className="text-xs small:text-sm text-text-secondary">
            Unit 12, Lidcombe Technology Park NSW 2141 (Staging Placeholder).
            <br />
            Mon–Fri: 9:00am – 5:30pm AEST · Sat: 10:00am – 4:00pm AEST
          </p>
        </div>
      </div>

      <p className="text-xs text-text-muted">
        Looking for quick answers on 10% GST, Click &amp; Collect postcodes, or
        Custom PC Builder checks? Visit our{" "}
        <LocalizedClientLink
          href="/faq"
          className="font-semibold text-corewave-blue hover:text-corewave-blue-hover"
        >
          FAQ &amp; Help Centre
        </LocalizedClientLink>
        .
      </p>
    </PolicyPage>
  )
}
