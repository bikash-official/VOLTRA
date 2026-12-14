import { Metadata } from "next"

import { STORE_NAME } from "@/lib/util/site"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { PolicyPage } from "@/modules/policies/templates"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `Commercial terms governing retail hardware orders, Custom PC builds, and B2B procurement at ${STORE_NAME}.`,
}

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms & Conditions"
      eyebrow="CoreWave Commerce Australia · Conditions of Sale"
    >
      <p className="text-corewave-graphite font-medium">
        By placing an order, accepting a B2B quote, or submitting a Custom PC
        Build through {STORE_NAME}, you agree to the trading terms below.
      </p>

      <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-corewave-graphite">
          Pricing, Stock Allocation &amp; Orders
        </h2>
        <ul className="list-disc pl-5 text-xs small:text-sm text-text-secondary space-y-1.5">
          <li>
            <strong>AUD &amp; GST:</strong> All Australian storefront prices are
            quoted in Australian Dollars (AUD) inclusive of 10% GST unless
            explicitly flagged GST-Exempt.
          </li>
          <li>
            <strong>Inventory Reservations:</strong> Cart items hold temporary
            stock reservations during checkout. An order is accepted once
            payment or approved B2B invoice authorisation clears and a tax
            invoice is issued.
          </li>
          <li>
            <strong>Supplier Allocations:</strong> Items sourced from Australian
            distributors are subject to supplier stock confirmation; if an
            allocation cannot be fulfilled, we will offer an equivalent
            alternative or full AUD refund.
          </li>
          <li>
            <strong>B2B Quotes &amp; Approvals:</strong> Corporate quotes remain
            valid until the expiry date shown on the quote record. Employee
            orders exceeding company spending caps require company administrator
            approval before dispatch.
          </li>
          <li>
            <strong>Governing Law:</strong> These terms are governed by the
            laws of New South Wales, Australia, without limiting your
            non-excludable rights under the Australian Consumer Law.
          </li>
        </ul>
      </div>

      <p className="text-xs text-text-muted">
        See also our{" "}
        <LocalizedClientLink
          href="/warranty"
          className="font-semibold text-corewave-blue hover:text-corewave-blue-hover"
        >
          Warranty &amp; ACL Policy
        </LocalizedClientLink>{" "}
        and{" "}
        <LocalizedClientLink
          href="/returns"
          className="font-semibold text-corewave-blue hover:text-corewave-blue-hover"
        >
          Returns &amp; RMA Policy
        </LocalizedClientLink>
        .
      </p>
    </PolicyPage>
  )
}
