import { PageTransition } from "@/lib/motion"
import { FAQ_ITEMS } from "@/lib/util/editorial-content"
import {
  buildBreadcrumbStructuredData,
  buildFaqStructuredData,
  toJsonLd,
} from "@/lib/util/product-structured-data"
import { getSiteOrigin } from "@/lib/util/site"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import FaqAccordion from "@/modules/content/components/faq-accordion"
import { ArrowRight } from "@medusajs/icons"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Frequently Asked Questions | CoreWave Commerce Australia",
  description:
    "Answers covering 10% Australian GST pricing, Sydney dispatch & Click & Collect, Custom PC Builder QC, B2B quotes, and ACL warranty support.",
}

export default async function FaqPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const origin = await getSiteOrigin()
  const structuredData = [
    buildFaqStructuredData(FAQ_ITEMS),
    buildBreadcrumbStructuredData([
      { name: "Home", url: `${origin}/${countryCode}` },
      { name: "FAQ & Help Centre", url: `${origin}/${countryCode}/faq` },
    ]),
  ]

  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh] py-10 small:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }}
      />
      <div className="content-container flex flex-col gap-8 max-w-4xl">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-corewave-blue">
            Help Centre
          </span>
          <h1 className="mt-2 text-3xl font-bold text-corewave-graphite">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Direct answers covering Australian GST pricing, Sydney warehouse
            fulfilment, PC Builder compatibility checks, corporate quoting, and
            ACL returns.
          </p>
        </div>

        <FaqAccordion items={FAQ_ITEMS} />

        <div className="rounded-card border border-border-subtle bg-surface-page p-6 flex flex-col small:flex-row items-start small:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-corewave-graphite">
              Still need help with an order or hardware quote?
            </h2>
            <p className="text-xs text-text-secondary mt-1">
              Reach our Sydney customer support desk or review our full shipping
              and ACL warranty guides.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <LocalizedClientLink
              href="/contact"
              className="inline-flex items-center gap-1.5 rounded-control bg-corewave-blue px-4 py-2 text-xs font-semibold text-white hover:bg-corewave-blue-hover transition-colors"
            >
              <span>Contact Support</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/guides"
              className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface-subtle px-4 py-2 text-xs font-semibold text-corewave-graphite hover:border-corewave-cyan transition-colors"
            >
              <span>Buying Guides</span>
            </LocalizedClientLink>
          </div>
        </div>
      </div>
    </PageTransition>
  )
}
