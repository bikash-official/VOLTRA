import type { StoreHomepageSection } from "@/lib/data/merchandising"
import { HOME_MEDIA } from "@/lib/util/home-media"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"

const TRENDING_TILES = [
  {
    id: "ready-to-ship",
    label: "Ready to Ship",
    href: "/store?stock=in_stock",
    image: HOME_MEDIA.cases.url,
    imageAlt: HOME_MEDIA.cases.alt,
  },
  {
    id: "laptops",
    label: "Laptops",
    href: "/categories/laptops",
    image: HOME_MEDIA.laptops.url,
    imageAlt: HOME_MEDIA.laptops.alt,
  },
  {
    id: "gaming-mice",
    label: "Gaming Mice & Gear",
    href: "/categories/peripherals",
    image: HOME_MEDIA.peripherals.url,
    imageAlt: HOME_MEDIA.peripherals.alt,
  },
  {
    id: "monitors",
    label: "Monitors",
    href: "/categories/monitors",
    image: HOME_MEDIA.monitors.url,
    imageAlt: HOME_MEDIA.monitors.alt,
  },
  {
    id: "gpus",
    label: "Graphics Cards",
    href: "/categories/gpus",
    image: HOME_MEDIA.bannerCustomPc.url,
    imageAlt: HOME_MEDIA.bannerCustomPc.alt,
  },
  {
    id: "clearance",
    label: "Clearance",
    href: "/collections/clearance",
    image: HOME_MEDIA.bannerFlashDeals.url,
    imageAlt: HOME_MEDIA.bannerFlashDeals.alt,
  },
] as const

export default function TrendingNow({
  section,
}: {
  section?: StoreHomepageSection | null
}) {
  return (
    <section
      aria-labelledby="trending-now-heading"
      className="content-container py-8 small:py-10"
      data-testid="trending-now-section"
    >
      <div className="flex items-center justify-between mb-5">
        <h2
          id="trending-now-heading"
          className="font-display text-xl small:text-2xl font-semibold tracking-[-0.015em] text-voltra-dark flex items-center gap-2"
        >
          <span>{section?.title || "Trending Now"}</span>
          <span
            className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-800"
            aria-hidden="true"
          >
            HOT
          </span>
        </h2>
        <LocalizedClientLink
          href={section?.cta_href || "/deals"}
          className="text-xs font-semibold text-voltra-cyan-text hover:text-voltra-cyan-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
        >
          {section?.cta_label || "View Deals"} →
        </LocalizedClientLink>
      </div>

      <div className="grid grid-cols-2 tablet:grid-cols-3 small:grid-cols-6 gap-3.5">
        {TRENDING_TILES.map((tile) => (
          <LocalizedClientLink
            key={tile.id}
            href={tile.href}
            className="group relative aspect-square overflow-hidden rounded-card border border-border-subtle bg-voltra-black shadow-card-rest hover:border-voltra-cyan hover:shadow-card-hover transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <SafeImage
              src={tile.image}
              alt={tile.imageAlt}
              fill
              sizes="(max-width: 767px) 48vw, (max-width: 1023px) 31vw, 16vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-voltra-cyan/0 group-hover:bg-voltra-cyan/15 transition-colors duration-300"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent"
            />
            <div className="absolute inset-x-2.5 bottom-2.5">
              <span className="block w-full truncate rounded-control bg-white/95 px-2.5 py-1.5 text-center text-xs font-bold text-voltra-dark shadow-sm group-hover:bg-voltra-cyan group-hover:text-voltra-black transition-colors">
                {tile.label}
              </span>
            </div>
          </LocalizedClientLink>
        ))}
      </div>
    </section>
  )
}
