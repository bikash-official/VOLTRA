import { listPublishedCmsPages } from "@/lib/data/phase-10-4e"
import { PageTransition } from "@/lib/motion"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ArrowRight } from "@medusajs/icons"
import { Metadata } from "next"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Hardware Buying Guides | VOLTRA Australia",
  description:
    "Clear Australian hardware buying guides covering GPUs, DDR4/DDR5 memory, storage, and PSU wattage sizing.",
}

export default async function GuidesIndexPage() {
  const guides = await listPublishedCmsPages("guide")

  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh] py-10 small:py-14">
      <div className="content-container flex flex-col gap-8 max-w-5xl">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-voltra-cyan-text">
            VOLTRA Technical Guides · Australia
          </span>
          <h1 className="mt-2 text-3xl font-bold text-voltra-dark">
            Hardware Buying Guides
          </h1>
          <p className="mt-2 text-sm text-text-secondary max-w-2xl">
            Specification checklists and compatibility guidance written by
            VOLTRA Sydney Workshop technicians for Australian builders.
          </p>
        </div>

        {guides.length === 0 ? (
          <div
            className="rounded-card border border-border-subtle bg-surface-page p-10 text-center"
            data-testid="guides-empty-state"
          >
            <h2 className="text-base font-bold text-voltra-dark">
              No buying guides published yet
            </h2>
            <p className="mt-1.5 text-xs text-text-secondary">
              Explore our PC Builder compatibility engine or hardware categories directly.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 small:grid-cols-3 gap-5">
            {guides.map((guide) => (
              <article
                key={guide.id}
                className="rounded-card border border-border-subtle bg-surface-page p-6 flex flex-col justify-between gap-4 hover:border-voltra-cyan transition-colors"
              >
                <div>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-voltra-cyan-text">
                    {guide.category_label || "Hardware Guide"}
                  </span>
                  <h2 className="mt-1.5 text-lg font-bold text-voltra-dark">
                    <LocalizedClientLink
                      href={`/guides/${guide.slug}`}
                      className="hover:text-voltra-cyan-text transition-colors"
                    >
                      {guide.title}
                    </LocalizedClientLink>
                  </h2>
                  {guide.excerpt && (
                    <p className="mt-2 text-xs text-text-secondary leading-relaxed">
                      {guide.excerpt}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border-subtle/60">
                  <LocalizedClientLink
                    href={`/guides/${guide.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-voltra-cyan-text hover:text-voltra-cyan-hover"
                  >
                    <span>Read guide</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </LocalizedClientLink>
                  <LocalizedClientLink
                    href={guide.cta_href || "/store"}
                    className="text-[11px] font-medium text-text-muted hover:text-voltra-dark"
                  >
                    Shop category
                  </LocalizedClientLink>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  )
}
