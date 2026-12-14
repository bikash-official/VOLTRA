"use client"

import type { BrandSummary } from "@/lib/util/brands"
import { getBrandLogoUrl } from "@/lib/util/home-media"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"
import { ArrowRight } from "@medusajs/icons"

function BrandTextTileFallback({ brand }: { brand: BrandSummary }) {
  return (
    <div
      data-testid="brand-text-tile"
      className="flex h-full w-full flex-col items-center justify-center rounded-control bg-white px-2.5 py-2 text-center"
    >
      <span className="font-mono text-xs font-bold tracking-tight text-voltra-dark line-clamp-2">
        {brand.name}
      </span>
      <span className="mt-1 font-mono text-[10px] text-text-muted tabular-nums">
        {brand.productCount} {brand.productCount === 1 ? "SKU" : "SKUs"}
      </span>
    </div>
  )
}

export default function FeaturedBrandsStrip({
  brands,
  title = "Featured Brand Store",
  subtitle = "Genuine hardware ranges curated in VOLTRA Brand Manager",
}: {
  brands: BrandSummary[]
  title?: string
  subtitle?: string | null
}) {
  if (brands.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="featured-brands-heading"
      className="bg-surface-page border-t border-border-subtle py-8 small:py-10 overflow-x-clip"
      data-testid="featured-brands-section"
    >
      <div className="content-container flex flex-col gap-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="featured-brands-heading"
              className="font-display text-xl small:text-2xl font-semibold tracking-[-0.015em] text-voltra-dark"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-text-muted mt-0.5">{subtitle}</p>
            )}
          </div>
          <LocalizedClientLink
            href="/brands"
            className="inline-flex items-center gap-1 text-xs font-semibold text-voltra-cyan-text hover:text-voltra-cyan-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </LocalizedClientLink>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x py-1">
          {brands.slice(0, 12).map((brand) => {
            const logoUrl = brand.logo_url || getBrandLogoUrl(brand.name)
            return (
              <LocalizedClientLink
                key={brand.handle}
                href={`/brands/${brand.handle}`}
                data-testid="featured-brand-tile"
                className="group snap-start shrink-0 w-[164px] h-[86px] rounded-card border border-border-subtle bg-white p-2 shadow-card-rest hover:-translate-y-0.5 hover:border-voltra-cyan hover:ring-2 hover:ring-voltra-cyan/30 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                {logoUrl ? (
                  <div className="relative flex h-full w-full items-center justify-center">
                    <SafeImage
                      src={logoUrl}
                      alt={brand.name}
                      width={120}
                      height={48}
                      sizes="140px"
                      className="max-h-11 w-auto object-contain"
                      fallback={<BrandTextTileFallback brand={brand} />}
                    />
                  </div>
                ) : (
                  <BrandTextTileFallback brand={brand} />
                )}
              </LocalizedClientLink>
            )
          })}
        </div>
      </div>
    </section>
  )
}
