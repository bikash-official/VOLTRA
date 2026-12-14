import { Metadata } from "next"

import { getStorePolicies } from "@/lib/data/store-policies"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { PoliciesUnavailable, PolicyPage } from "@/modules/policies/templates"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Returns & RMA Policy",
  description:
    "How to lodge a Dead-on-Arrival (DOA), faulty hardware RMA, or change-of-mind return at CoreWave Commerce Australia.",
}

export default async function ReturnsPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { current } = await getStorePolicies(countryCode)

  return (
    <PolicyPage
      title="Returns & RMA Policy"
      eyebrow="CoreWave Commerce Australia · After-Sales & RMA"
    >
      {current ? (
        <>
          <p className="text-corewave-graphite font-medium">
            Eligible unopened retail purchases may be returned within{" "}
            <strong className="font-mono">{current.returnWindowDays}</strong>{" "}
            days of delivery. Faulty or Dead-on-Arrival (DOA) hardware is
            prioritised under our Sydney RMA assessment workflow and your
            statutory Australian Consumer Law (ACL) rights.
          </p>

          <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-corewave-graphite">
              How to Lodge a Return Authorisation (RMA)
            </h2>
            <ol className="list-decimal pl-5 text-xs small:text-sm text-text-secondary space-y-1.5">
              <li>
                Sign in to your{" "}
                <LocalizedClientLink
                  href="/account/rma"
                  className="font-semibold text-corewave-blue hover:text-corewave-blue-hover"
                >
                  Account RMA Portal
                </LocalizedClientLink>{" "}
                and select the affected order and SKU.
              </li>
              <li>
                Record the hardware serial number (where applicable) and concise
                fault diagnostics or reason for return.
              </li>
              <li>
                Once our support team issues an authorised RMA reference, pack
                the item in anti-static and rigid outer packaging with your RMA
                slip clearly visible.
              </li>
              <li>
                {current.freeReturns
                  ? "Return postage for approved claims is covered by CoreWave Commerce."
                  : "Change-of-mind return freight is payable by the customer; verified DOA and ACL fault return postage is reimbursed or prepaid by CoreWave Commerce."}
              </li>
            </ol>
          </div>

          <div className="rounded-control border border-border-subtle bg-surface-subtle p-4 flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-corewave-graphite">
              Assessment, Refunds &amp; Exclusions
            </h2>
            <ul className="list-disc pl-5 text-xs small:text-sm text-text-secondary space-y-1.5">
              <li>
                Approved refunds are issued in AUD to the original payment
                method once Sydney workshop technicians verify serial matching
                and physical condition.
              </li>
              <li>
                Change-of-mind returns require factory-sealed retail packaging.
                Custom-built PCs assembled to customer specification and
                redeemed digital software licences are excluded from
                change-of-mind returns unless faulty.
              </li>
              <li>
                Nothing in this policy limits or excludes non-excludable
                consumer guarantees under the Australian Consumer Law.
              </li>
            </ul>
          </div>
        </>
      ) : (
        <PoliciesUnavailable />
      )}
    </PolicyPage>
  )
}
