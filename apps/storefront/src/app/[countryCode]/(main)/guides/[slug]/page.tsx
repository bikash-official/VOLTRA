import { getPublishedCmsPageBySlug } from "@/lib/data/phase-10-4e"
import { PageTransition } from "@/lib/motion"
import { getSiteOrigin } from "@/lib/util/site"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ArrowLeft, ArrowRight, CheckCircleSolid } from "@medusajs/icons"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const dynamic = "force-dynamic"

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string; slug: string }>
}): Promise<Metadata> {
  const { countryCode, slug } = await props.params
  const [guide, origin] = await Promise.all([
    getPublishedCmsPageBySlug(slug),
    getSiteOrigin(),
  ])
  if (!guide || guide.type !== "guide") {
    return { title: "Guide Not Found | CoreWave Commerce" }
  }
  return {
    title: guide.seo?.title || `${guide.title} | CoreWave Commerce Australia`,
    description: guide.seo?.description || guide.excerpt || guide.title,
    openGraph: {
      title: guide.seo?.title || guide.title,
      description: guide.seo?.description || guide.excerpt || guide.title,
      type: "article",
      url: `${origin}/${countryCode}/guides/${guide.slug}`,
    },
  }
}

export default async function BuyingGuideDetailPage(props: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await props.params
  const guide = await getPublishedCmsPageBySlug(slug)
  if (!guide || guide.type !== "guide") {
    notFound()
  }

  const highlights = Array.isArray(guide.highlights) ? guide.highlights : []
  const bodyBlocks = String(guide.body || "")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)

  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh] py-10 small:py-14">
      <div className="content-container max-w-3xl flex flex-col gap-6">
        <LocalizedClientLink
          href="/guides"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover w-fit"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Buying Guides</span>
        </LocalizedClientLink>

        <article className="rounded-card border border-border-subtle bg-surface-page p-7 small:p-10 flex flex-col gap-6">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-corewave-blue">
              {guide.category_label || "Hardware Buying Guide"}
            </span>
            <h1 className="mt-2 text-2xl small:text-3xl font-bold text-corewave-graphite">
              {guide.title}
            </h1>
            {guide.excerpt && (
              <p className="mt-3 text-sm text-text-secondary leading-relaxed">
                {guide.excerpt}
              </p>
            )}
          </div>

          {highlights.length > 0 && (
            <div className="flex flex-col gap-4 border-t border-border-subtle pt-5">
              {highlights.map((item) => (
                <div
                  key={item.label}
                  className="flex items-start gap-3 rounded-control bg-surface-subtle p-4"
                >
                  <CheckCircleSolid className="w-4 h-4 text-status-stock shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-bold text-corewave-graphite">
                      {item.label}
                    </h2>
                    <p className="mt-1 text-xs text-text-secondary leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {bodyBlocks.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-border-subtle pt-5">
              {bodyBlocks.map((block, idx) =>
                block.startsWith("## ") ? (
                  <h2 key={idx} className="text-base font-bold text-corewave-graphite">
                    {block.replace(/^##\s+/, "")}
                  </h2>
                ) : (
                  <p key={idx} className="text-sm text-text-secondary leading-relaxed">
                    {block}
                  </p>
                )
              )}
            </div>
          )}

          <div className="border-t border-border-subtle pt-5 flex flex-wrap items-center justify-between gap-3">
            <LocalizedClientLink
              href={guide.cta_href || "/store"}
              className="inline-flex items-center gap-1.5 rounded-control bg-corewave-blue px-4 py-2 text-xs font-semibold text-white hover:bg-corewave-blue-hover transition-colors"
            >
              <span>Shop {guide.category_label || "Hardware"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/pc-builder"
              className="text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover"
            >
              Verify Compatibility in PC Builder
            </LocalizedClientLink>
          </div>
        </article>
      </div>
    </PageTransition>
  )
}
