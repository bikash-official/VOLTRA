import { Metadata } from "next"

import { STORE_NAME } from "@/lib/util/site"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { PolicyPage } from "@/modules/policies/templates"

export const revalidate = 60

export const metadata: Metadata = {
  title: `Warranty & Australian Consumer Law | ${STORE_NAME}`,
  description:
    "Australian Consumer Law guarantees, manufacturer component warranties, Sydney workshop serial tracking, and RMA procedures at CoreWave Commerce.",
}

export default function WarrantyPage() {
  return (
    <PolicyPage
      title="Warranty & Australian Consumer Law"
      eyebrow="CoreWave Commerce Australia · Consumer Guarantees"
    >
      <p className="text-corewave-graphite font-medium">
        Our goods come with guarantees that cannot be excluded under the{" "}
        <strong>Australian Consumer Law (ACL)</strong>. You are entitled to a
        replacement or refund for a major failure and compensation for any other
        reasonably foreseeable loss or damage. You are also entitled to have the
        goods repaired or replaced if the goods fail to be of acceptable quality
        and the failure does not amount to a major failure.
      </p>

      <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-corewave-graphite">
          Component &amp; Workshop System Coverage
        </h2>
        <ul className="list-disc pl-5 text-xs small:text-sm text-text-secondary space-y-1.5">
          <li>
            <strong>Individual PC Components:</strong> Covered by the stated
            manufacturer warranty period shown on each product specification
            sheet (typically 2 to 7 years depending on SKU category).
          </li>
          <li>
            <strong>Custom &amp; Prebuilt Workshop Systems:</strong> Every
            motherboard, CPU, GPU, and PSU installed by our Sydney technicians
            is logged by serial number during mandatory 6-point QC sign-off to
            streamline future diagnostics.
          </li>
          <li>
            <strong>Open Box &amp; Graded Refurbished Items:</strong> Carry the
            exact warranty duration disclosed on the product card and Buy Box,
            in addition to applicable statutory ACL guarantees.
          </li>
        </ul>
      </div>

      <p className="text-xs small:text-sm text-text-secondary">
        Keep your CoreWave tax invoice from{" "}
        <LocalizedClientLink
          href="/account/orders"
          className="font-semibold text-corewave-blue hover:text-corewave-blue-hover"
        >
          Order History
        </LocalizedClientLink>{" "}
        and lodge claims directly via the{" "}
        <LocalizedClientLink
          href="/account/rma"
          className="font-semibold text-corewave-blue hover:text-corewave-blue-hover"
        >
          RMA Portal
        </LocalizedClientLink>
        .
      </p>
    </PolicyPage>
  )
}
