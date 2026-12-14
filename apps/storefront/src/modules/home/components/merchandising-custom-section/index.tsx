import type { StoreHomepageSection } from "@/lib/data/merchandising"
import { HOME_MEDIA } from "@/lib/util/home-media"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"
import { ArrowRight } from "@medusajs/icons"

export default function MerchandisingCustomSection({
  section,
}: {
  section: StoreHomepageSection
}) {
  const href =
    section.cta_href ||
    (section.linked_collection?.handle
      ? `/collections/${section.linked_collection.handle}`
      : "/deals")

  return (
    <section
      className="content-container py-6"
      data-testid={`merch-section-${section.id}`}
    >
      <div className="relative overflow-hidden rounded-card border border-border-subtle bg-voltra-black text-white p-6 small:p-8 flex flex-col small:flex-row items-start small:items-center justify-between gap-6 shadow-card-rest">
        {section.image_url && (
          <>
            <SafeImage
              src={section.image_url || HOME_MEDIA.bannerCoreFest.url}
              alt={section.title}
              fill
              sizes="(max-width: 1023px) 100vw, 1200px"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-voltra-black/95 via-voltra-black/85 to-voltra-black/45"
            />
          </>
        )}

        <div className="relative z-10 max-w-2xl">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-voltra-cyan">
            {section.linked_collection?.title || section.kind.replace(/_/g, " ")}
          </span>
          <h2 className="mt-1 font-display text-xl small:text-2xl font-semibold tracking-[-0.015em] text-white">
            {section.title}
          </h2>
          {section.subtitle && (
            <p className="mt-1.5 text-xs small:text-sm text-slate-200 leading-relaxed">
              {section.subtitle}
            </p>
          )}
        </div>

        <div className="relative z-10 shrink-0">
          <LocalizedClientLink
            href={href}
            className="inline-flex items-center gap-2 rounded-control bg-voltra-cyan px-4 py-2.5 text-xs font-bold text-voltra-black hover:bg-sky-300 transition-colors"
          >
            <span>{section.cta_label || "Explore Now"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </LocalizedClientLink>
        </div>
      </div>
    </section>
  )
}
