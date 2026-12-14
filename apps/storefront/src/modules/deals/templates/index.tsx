import type {
  StoreBundle,
  StoreCampaign,
  StoreCountdownPayload,
} from "@/lib/data/merchandising"
import { PageTransition } from "@/lib/motion"
import { getCollectionCampaignMeta } from "@/lib/util/collections"
import { HOME_MEDIA } from "@/lib/util/home-media"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"
import BundleCard from "@/modules/deals/components/bundle-card"
import DealCountdown from "@/modules/deals/components/deal-countdown"
import ProductPreview from "@/modules/products/components/product-preview"
import { ArrowRight, Tag } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"

const PRIMARY_DEAL_HANDLES = [
  "flash-deals",
  "combo-deals",
  "specials",
  "clearance",
] as const

const SECONDARY_DEAL_HANDLES = [
  "bundles",
  "open-box",
  "refurbished",
  "new-arrivals",
] as const

export default function DealsTemplate({
  collections,
  dealProducts,
  region,
  campaigns = [],
  bundles = [],
  countdown,
}: {
  collections: HttpTypes.StoreCollection[]
  dealProducts: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion | null
  campaigns?: StoreCampaign[]
  bundles?: StoreBundle[]
  countdown?: StoreCountdownPayload | null
}) {
  const productCountByHandle = new Map<string, number>()
  for (const col of collections) {
    if (col.handle) {
      productCountByHandle.set(col.handle, col.products?.length ?? 0)
    }
  }

  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh] py-6 small:py-10">
      <div className="content-container flex flex-col gap-8">
        {/* Hero Banner */}
        <section className="rounded-card border border-border-subtle bg-gradient-to-br from-voltra-black via-voltra-dark to-voltra-elevated p-6 small:p-10 text-white shadow-card-rest overflow-hidden relative">
          <SafeImage
            src={HOME_MEDIA.bannerFlashDeals.url}
            alt={HOME_MEDIA.bannerFlashDeals.alt}
            fill
            priority
            sizes="(max-width: 1023px) 100vw, 1280px"
            className="object-cover opacity-25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-voltra-black/95 via-voltra-black/80 to-voltra-black/65"
          />
          <div className="relative z-10 flex flex-col large:flex-row large:items-end justify-between gap-6">
            <div className="max-w-2xl flex flex-col gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-voltra-cyan/35 bg-voltra-cyan/10 px-3 py-1 w-fit font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-voltra-cyan">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>VOLTRA Deals &amp; Promotions</span>
              </div>
              <h1 className="text-3xl small:text-4xl font-bold tracking-tight">
                {countdown?.campaign?.headline ||
                  "Deals, Combos & Clearance Hardware"}
              </h1>
              <p className="text-sm small:text-base text-slate-300 leading-relaxed">
                Timed markdowns, matched component combos, and multi-part
                bundles stocked for Australian dispatch. Every price displays in{" "}
                <span className="font-mono text-voltra-cyan">AUD</span>{" "}
                inclusive of 10% GST where applicable.
              </p>
            </div>

            <div className="flex flex-col items-start large:items-end gap-3 shrink-0">
              <DealCountdown
                serverTimeIso={countdown?.server_time}
                endsAtIso={countdown?.ends_at}
                label={
                  countdown?.campaign?.name
                    ? `${countdown.campaign.name} ends in`
                    : "Offer ends in"
                }
              />
              {countdown?.campaign?.promo_code && (
                <LocalizedClientLink
                  href={countdown.campaign.cta_href || "/collections/flash-deals"}
                  className="inline-flex items-center gap-2 rounded-control border border-voltra-cyan/40 bg-voltra-cyan/15 px-3.5 py-2 text-xs font-semibold text-voltra-cyan hover:bg-voltra-cyan/25 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                >
                  <span>Use Code: {countdown.campaign.promo_code}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </LocalizedClientLink>
              )}
            </div>
          </div>
        </section>

        {/* Live Admin-Managed Campaigns */}
        {campaigns.length > 0 && (
          <section
            aria-labelledby="live-campaigns-heading"
            className="flex flex-col gap-4"
            data-testid="deals-live-campaigns"
          >
            <h2
              id="live-campaigns-heading"
              className="text-lg small:text-xl font-bold text-voltra-dark"
            >
              Active Storefront Campaigns
            </h2>
            <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
              {campaigns.map((cmp) => {
                const targetHref =
                  cmp.cta_href ||
                  (cmp.collection?.handle
                    ? `/collections/${cmp.collection.handle}`
                    : "/store")
                return (
                  <article
                    key={cmp.id}
                    data-testid={`campaign-card-${cmp.id}`}
                    className="flex flex-col justify-between rounded-card border border-white/15 bg-voltra-card p-5 text-white shadow-card-rest hover:border-voltra-cyan hover:shadow-cyan-glow transition-all"
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="rounded-full border border-voltra-cyan/35 bg-voltra-cyan/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-voltra-cyan">
                          {cmp.badge_label || cmp.type.replace(/_/g, " ")}
                        </span>
                        {cmp.discount_rule && cmp.discount_rule.value > 0 && (
                          <span className="rounded-full bg-status-stock/20 border border-status-stock/40 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                            {cmp.discount_rule.type === "percent"
                              ? `${cmp.discount_rule.value}% OFF`
                              : `$${cmp.discount_rule.value} AUD OFF`}
                            {cmp.promo_code ? ` · Code: ${cmp.promo_code}` : " · Auto"}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-white">
                        {cmp.headline || cmp.name}
                      </h3>
                      {cmp.subcopy && (
                        <p className="text-xs text-voltra-muted leading-relaxed">
                          {cmp.subcopy}
                        </p>
                      )}
                      {cmp.ends_at && (
                        <div className="pt-1">
                          <DealCountdown
                            serverTimeIso={countdown?.server_time}
                            endsAtIso={cmp.ends_at}
                            label="Ends in"
                          />
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                      <span className="font-mono text-xs text-slate-400">
                        {cmp.collection?.title || "VOLTRA Catalogue"}
                      </span>
                      <LocalizedClientLink
                        href={targetHref}
                        className="inline-flex items-center gap-1.5 rounded-control bg-voltra-cyan px-3 py-1.5 text-xs font-bold text-voltra-black hover:bg-voltra-cyan-hover transition-colors"
                      >
                        <span>{cmp.cta_label || "Shop Campaign"}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </LocalizedClientLink>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        )}

        {/* Active Hardware Bundles */}
        {bundles.length > 0 && (
          <section
            aria-labelledby="hardware-bundles-heading"
            className="flex flex-col gap-4"
            data-testid="deals-bundles-section"
          >
            <div className="flex items-center justify-between gap-4">
              <h2
                id="hardware-bundles-heading"
                className="text-lg small:text-xl font-bold text-voltra-dark"
              >
                Hardware Bundles
              </h2>
              <LocalizedClientLink
                href="/collections/bundles"
                className="inline-flex items-center gap-1 text-xs font-semibold text-voltra-cyan-text hover:underline"
              >
                <span>View Bundle Collection</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </LocalizedClientLink>
            </div>
            <div className="grid grid-cols-1 tablet:grid-cols-2 large:grid-cols-3 gap-4">
              {bundles.map((bundle) => (
                <BundleCard
                  key={bundle.id}
                  bundle={bundle}
                  regionId={region?.id}
                />
              ))}
            </div>
          </section>
        )}

        {/* Primary 4 Deal Collection Tiles */}
        <section aria-labelledby="primary-deals-heading" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="primary-deals-heading"
              className="text-lg small:text-xl font-bold text-voltra-dark"
            >
              Featured Deal Collections
            </h2>
            <LocalizedClientLink
              href="/store"
              className="inline-flex items-center gap-1 text-xs font-semibold text-voltra-cyan-text hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <span>Shop All Hardware</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </LocalizedClientLink>
          </div>

          <div className="grid grid-cols-1 tablet:grid-cols-2 large:grid-cols-4 gap-4">
            {PRIMARY_DEAL_HANDLES.map((handle) => {
              const meta = getCollectionCampaignMeta(handle)
              const count = productCountByHandle.get(handle)
              return (
                <LocalizedClientLink
                  key={handle}
                  href={`/collections/${handle}`}
                  className="group flex flex-col justify-between rounded-card border border-white/15 bg-voltra-card p-5 text-white shadow-card-rest hover:shadow-cyan-glow hover:border-voltra-cyan transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={clx(
                          "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
                          meta.tone === "amber"
                            ? "bg-amber-500/15 border border-amber-400/35 text-amber-300"
                            : "bg-voltra-cyan/15 border border-voltra-cyan/35 text-voltra-cyan"
                        )}
                      >
                        {meta.badge}
                      </span>
                      {typeof count === "number" && (
                        <span className="font-mono text-xs text-slate-400 tabular-nums">
                          {count} {count === 1 ? "item" : "items"}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-white group-hover:text-voltra-cyan transition-colors">
                      {meta.title}
                    </h3>
                    <p className="text-xs text-voltra-muted leading-relaxed">
                      {meta.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-voltra-cyan">
                    <span>Shop Collection</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </LocalizedClientLink>
              )
            })}
          </div>
        </section>

        {/* Secondary 4 Specialty Tiles */}
        <section aria-labelledby="specialty-deals-heading" className="flex flex-col gap-4">
          <h2
            id="specialty-deals-heading"
            className="text-lg small:text-xl font-bold text-voltra-dark"
          >
            Specialty Hardware &amp; New Stock
          </h2>
          <div className="grid grid-cols-1 tablet:grid-cols-2 large:grid-cols-4 gap-4">
            {SECONDARY_DEAL_HANDLES.map((handle) => {
              const meta = getCollectionCampaignMeta(handle)
              const count = productCountByHandle.get(handle)
              return (
                <LocalizedClientLink
                  key={handle}
                  href={`/collections/${handle}`}
                  className="group flex flex-col justify-between rounded-card border border-white/15 bg-voltra-card p-5 text-white shadow-card-rest hover:shadow-cyan-glow hover:border-voltra-cyan transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                        {meta.badge}
                      </span>
                      {typeof count === "number" && (
                        <span className="font-mono text-xs text-slate-400 tabular-nums">
                          {count} {count === 1 ? "item" : "items"}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-white group-hover:text-voltra-cyan transition-colors">
                      {meta.title}
                    </h3>
                    <p className="text-xs text-voltra-muted leading-relaxed">
                      {meta.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-voltra-cyan">
                    <span>Browse Range</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </LocalizedClientLink>
              )
            })}
          </div>
        </section>

        {/* Live Promotional Product Grid */}
        {region && dealProducts.length > 0 && (
          <section aria-labelledby="featured-deal-products-heading" className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <h2
                id="featured-deal-products-heading"
                className="text-lg small:text-xl font-bold text-voltra-dark"
              >
                Featured Promotional Hardware
              </h2>
              <LocalizedClientLink
                href="/collections/flash-deals"
                className="text-xs font-semibold text-voltra-cyan-text hover:underline"
              >
                Shop All Flash Deals →
              </LocalizedClientLink>
            </div>
            <ul className="grid grid-cols-1 tablet:grid-cols-2 small:grid-cols-3 large:grid-cols-4 gap-4">
              {dealProducts.map((product) => (
                <li key={product.id}>
                  <ProductPreview product={product} region={region} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </PageTransition>
  )
}
