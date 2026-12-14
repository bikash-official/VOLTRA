import type { StoreHomepageSection } from "@/lib/data/merchandising"

export default function AboutBlurbStrip({
  section,
}: {
  section?: StoreHomepageSection | null
}) {
  return (
    <section
      aria-label="About CoreWave Commerce"
      className="bg-surface-subtle border-t border-border-subtle py-6"
      data-testid="about-blurb-strip"
    >
      <div className="content-container text-center">
        {section?.subtitle ? (
          <p className="text-xs small:text-sm font-medium text-text-secondary max-w-4xl mx-auto leading-relaxed">
            <span className="font-bold text-corewave-graphite">
              {section.title}
            </span>{" "}
            {section.subtitle}
          </p>
        ) : (
          <p className="text-xs small:text-sm font-medium text-text-secondary max-w-4xl mx-auto leading-relaxed">
            <span className="font-bold text-corewave-graphite">
              CoreWave Commerce
            </span>{" "}
            supplies desktop components, compatibility-checked custom PCs,
            high-refresh displays, and commercial B2B quotes across Australia —
            backed by Sydney warehouse fulfilment, 6-point workshop QC, and
            10% GST-inclusive AUD pricing.
          </p>
        )}
      </div>
    </section>
  )
}
