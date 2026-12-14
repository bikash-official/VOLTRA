import { Metadata } from "next"

import { STORE_NAME } from "@/lib/util/site"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { PolicyPage } from "@/modules/policies/templates"

export const revalidate = 60

export const metadata: Metadata = {
  title: `About ${STORE_NAME}`,
  description:
    "Australian computer hardware retailer and B2B IT supplier. Sydney warehouse dispatch, compatibility-checked custom PCs, and 6-point workshop QC.",
}

export default function AboutPage() {
  return (
    <PolicyPage
      title="About CoreWave Commerce"
      eyebrow="Technology. Performance. Possibility."
    >
      <p className="text-corewave-graphite font-medium">
        CoreWave Commerce is an independent Australian computer hardware
        retailer and B2B technology supplier built for PC builders, content
        workstations, and commercial IT teams.
      </p>

      <p>
        Every SKU in our catalogue carries explicit AUD pricing inclusive of 10%
        Australian GST, verified manufacturer part numbers (MPNs), and live
        dispatch visibility separating Sydney warehouse stock from confirmed
        Australian distributor allocations.
      </p>

      <div className="grid grid-cols-1 mobile:grid-cols-2 gap-4 my-2">
        <div className="rounded-control border border-border-subtle bg-surface-subtle p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-corewave-cyan-hover font-semibold mb-1">
            01 · Transparent AUD &amp; GST Pricing
          </p>
          <p className="text-sm text-text-secondary">
            Retail hardware prices are displayed in AUD inclusive of 10% GST
            with itemised tax invoices and real-time fulfilment status from our
            Sydney logistics hub.
          </p>
        </div>

        <div className="rounded-control border border-border-subtle bg-surface-subtle p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-corewave-cyan-hover font-semibold mb-1">
            02 · Rule-Checked Custom PC Builder
          </p>
          <p className="text-sm text-text-secondary">
            Our interactive configurator verifies CPU socket, DDR4/DDR5 memory
            generation, GPU length in millimetres, cooler clearance, and 20% PSU
            wattage headroom before you check out.
          </p>
        </div>

        <div className="rounded-control border border-border-subtle bg-surface-subtle p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-corewave-cyan-hover font-semibold mb-1">
            03 · 6-Point Workshop QC &amp; Serial Logging
          </p>
          <p className="text-sm text-text-secondary">
            Custom PC orders generate dedicated Assembly Work Orders with
            component serial-number tracking, BIOS/EXPO validation, and a
            mandatory thermal stress check before dispatch.
          </p>
        </div>

        <div className="rounded-control border border-border-subtle bg-surface-subtle p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-corewave-cyan-hover font-semibold mb-1">
            04 · Corporate &amp; Education Procurement
          </p>
          <p className="text-sm text-text-secondary">
            Australian businesses and institutions can manage authorised team
            buyers, monthly spending caps, formal PDF quotes, and manager
            approval workflows in one account portal.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <LocalizedClientLink
          href="/store"
          className="inline-flex h-10 items-center rounded-control bg-corewave-blue hover:bg-corewave-blue-hover px-5 text-sm font-semibold text-white transition-colors"
        >
          Browse Hardware Catalogue
        </LocalizedClientLink>
        <LocalizedClientLink
          href="/pc-builder"
          className="inline-flex h-10 items-center rounded-control border border-border-strong bg-surface-page hover:bg-surface-muted px-5 text-sm font-semibold text-corewave-graphite transition-colors"
        >
          Launch Custom PC Builder
        </LocalizedClientLink>
      </div>
    </PolicyPage>
  )
}
