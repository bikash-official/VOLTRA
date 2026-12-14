import { Metadata } from "next"

import { STORE_NAME } from "@/lib/util/site"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { PolicyPage } from "@/modules/policies/templates"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${STORE_NAME} collects, stores, and protects personal information in accordance with the Australian Privacy Principles.`,
}

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Privacy Policy"
      eyebrow="CoreWave Commerce Australia · Data & Privacy"
    >
      <p className="text-corewave-graphite font-medium">
        {STORE_NAME} handles personal information in line with the Australian
        Privacy Principles (APPs) under the <em>Privacy Act 1988 (Cth)</em>.
      </p>

      <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-corewave-graphite">
          Information We Collect &amp; Why
        </h2>
        <ul className="list-disc pl-5 text-xs small:text-sm text-text-secondary space-y-1.5">
          <li>
            <strong>Order &amp; Fulfilment Details:</strong> Name, email
            address, Australian delivery/billing addresses, and phone contact
            needed to dispatch orders, issue 10% GST tax invoices, and notify
            Click &amp; Collect readiness.
          </li>
          <li>
            <strong>B2B &amp; Workshop Records:</strong> Company ABN/account
            profile, authorised employee spending limits, quote history, RMA
            diagnostics, and hardware serial numbers linked to assembled PCs.
          </li>
          <li>
            <strong>Payment Security:</strong> Full card numbers are tokenised
            directly by our PCI-DSS payment gateway and are never stored in
            CoreWave application databases.
          </li>
          <li>
            <strong>Essential Cookies &amp; Local Preferences:</strong> Used to
            preserve your shopping cart, signed-in session, saved PC Builder
            configurations, and recently viewed hardware history.
          </li>
        </ul>
      </div>

      <p className="text-xs small:text-sm text-text-secondary">
        You may request access to, or correction of, personal information held
        about you at any time via{" "}
        <LocalizedClientLink
          href="/account/profile"
          className="font-semibold text-corewave-blue hover:text-corewave-blue-hover"
        >
          Account Profile
        </LocalizedClientLink>{" "}
        or by contacting our privacy desk on the{" "}
        <LocalizedClientLink
          href="/contact"
          className="font-semibold text-corewave-blue hover:text-corewave-blue-hover"
        >
          Contact Support
        </LocalizedClientLink>{" "}
        page.
      </p>
    </PolicyPage>
  )
}
