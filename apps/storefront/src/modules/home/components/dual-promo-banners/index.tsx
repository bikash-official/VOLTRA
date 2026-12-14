import { HOME_MEDIA } from "@/lib/util/home-media"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"
import { ArrowRight } from "@medusajs/icons"

const DUAL_BANNERS = [
  {
    id: "gpus-promo",
    eyebrow: "DISCRETE GRAPHICS CARDS",
    title: "8 GB to 24 GB GPUs Stocked in Sydney",
    subcopy:
      "Compare VRAM bandwidth, exact card length in millimetres, and ATX 3.0 power specs before you buy.",
    ctaLabel: "Shop Graphics Cards",
    href: "/categories/gpus",
    image: HOME_MEDIA.bannerCustomPc.url,
    imageAlt: HOME_MEDIA.bannerCustomPc.alt,
    pillClass: "bg-voltra-cyan text-voltra-black hover:bg-sky-300",
  },
  {
    id: "gaming-pcs-promo",
    eyebrow: "SYDNEY WORKSHOP SYSTEMS",
    title: "Prebuilt Gaming & Creator Workstations",
    subcopy:
      "Assembled in Sydney with component serial tracking, BIOS/EXPO validation, and 15-minute thermal stress tests.",
    ctaLabel: "Shop Gaming PCs",
    href: "/categories/gaming-pcs",
    image: HOME_MEDIA.promoGamingBonus.url,
    imageAlt: HOME_MEDIA.promoGamingBonus.alt,
    pillClass: "bg-white text-voltra-black hover:bg-voltra-cyan",
  },
] as const

export default function DualPromoBanners() {
  return (
    <section
      aria-label="Featured hardware categories"
      className="content-container py-6 small:py-8"
      data-testid="dual-promo-banners"
    >
      <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
        {DUAL_BANNERS.map((banner) => (
          <LocalizedClientLink
            key={banner.id}
            href={banner.href}
            className="group relative overflow-hidden rounded-card border border-border-subtle bg-voltra-black p-6 small:p-8 min-h-[220px] flex flex-col justify-between text-white shadow-card-rest hover:border-voltra-cyan/60 hover:shadow-card-hover transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <SafeImage
              src={banner.image}
              alt={banner.imageAlt}
              fill
              sizes="(max-width: 1023px) 100vw, 50vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-voltra-black/95 via-voltra-black/75 to-voltra-black/30"
            />

            <div className="relative z-10 max-w-md flex flex-col gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-voltra-cyan">
                {banner.eyebrow}
              </span>
              <h3 className="font-display text-xl small:text-2xl font-semibold tracking-[-0.015em] leading-snug text-white">
                {banner.title}
              </h3>
              <p className="text-xs small:text-sm text-slate-200 leading-relaxed">
                {banner.subcopy}
              </p>
            </div>

            <div className="relative z-10 pt-5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wide transition-colors ${banner.pillClass}`}
              >
                <span>{banner.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </LocalizedClientLink>
        ))}
      </div>
    </section>
  )
}
