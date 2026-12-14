import { listBrands } from "@/lib/data/brands"
import { listCategories } from "@/lib/data/categories"
import { listCollections } from "@/lib/data/collections"
import { getStoreMerchandisingHome } from "@/lib/data/merchandising"
import { getProductsById, listProducts } from "@/lib/data/products"
import { getRegion, listRegions } from "@/lib/data/regions"
import { HOME_MEDIA, optimizeUnsplashUrl } from "@/lib/util/home-media"
import { getProductPrice } from "@/lib/util/get-product-price"
import { getTaxDisplayLabel } from "@/lib/util/money"
import { mapStoreProductToCardProps } from "@/lib/util/product-card-mapper"
import {
  buildOrganizationStructuredData,
  toJsonLd,
} from "@/lib/util/product-structured-data"
import { getSiteOrigin, listCountryCodes, STORE_NAME } from "@/lib/util/site"
import { getOrSetServerTtlCache } from "@/lib/util/server-ttl-cache"
import { buildRegionsReturnPolicies } from "@/lib/util/store-policies"
import AboutBlurbStrip from "@/modules/home/components/about-blurb-strip"
import Hero, { type HeroShowcaseProduct } from "@/modules/home/components/hero"
import MerchandisingCustomSection from "@/modules/home/components/merchandising-custom-section"
import TrendingNow from "@/modules/home/components/trending-now"
import type { ProductCardProps } from "@/modules/products/components/product-card"
import { Metadata } from "next"
import dynamicImport from "next/dynamic"

const PopularCategoriesRail = dynamicImport(
  () => import("@/modules/home/components/popular-categories-rail"),
  {
    loading: () => (
      <div className="content-container py-8 min-h-[260px]" aria-hidden="true" />
    ),
  }
)

const FeaturedBrandsStrip = dynamicImport(
  () => import("@/modules/home/components/featured-brands-strip"),
  {
    loading: () => (
      <div className="content-container py-8 min-h-[200px]" aria-hidden="true" />
    ),
  }
)

const DualPromoBanners = dynamicImport(
  () => import("@/modules/home/components/dual-promo-banners"),
  {
    loading: () => (
      <div className="content-container py-6 small:py-8 min-h-[260px]" aria-hidden="true" />
    ),
  }
)

const NewArrivalsCarousel = dynamicImport(
  () => import("@/modules/home/components/new-arrivals-carousel"),
  {
    loading: () => (
      <div className="content-container py-8 min-h-[460px]" aria-hidden="true" />
    ),
  }
)

const RecommendedForYou = dynamicImport(
  () => import("@/modules/home/components/recommended-for-you"),
  {
    loading: () => (
      <div className="content-container py-8 min-h-[460px]" aria-hidden="true" />
    ),
  }
)

export const dynamic = "force-dynamic"

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const [origin, regions] = await Promise.all([
    getSiteOrigin(),
    listRegions().catch(() => []),
  ])

  return {
    title: "VOLTRA | Computer Hardware & Custom PCs Australia",
    description:
      "Australian computer hardware, compatibility-checked Custom PC Builder, 6-point Sydney workshop QC, and corporate B2B procurement in AUD incl. 10% GST.",
    alternates: {
      canonical: `${origin}/${countryCode}`,
      languages: {
        ...Object.fromEntries(
          listCountryCodes(regions).map((code) => [
            `en-${code.toUpperCase()}`,
            `${origin}/${code}`,
          ])
        ),
        "x-default": origin,
      },
    },
  }
}

export default async function Home(props: {
  params: Promise<{ countryCode: string }>
}) {
  const params = await props.params
  const { countryCode } = params

  const [
    origin,
    regions,
    region,
    categories,
    collectionsResult,
    brands,
    latestProductsResult,
    merchandisingHome,
  ] = await Promise.all([
    getSiteOrigin(),
    listRegions().catch(() => []),
    getRegion(countryCode).catch(() => null),
    listCategories({
      limit: 50,
      fields: "id,name,handle,parent_category_id",
    }).catch(() => []),
    getOrSetServerTtlCache(
      "home:collections",
      () =>
        listCollections({ limit: "6", fields: "id,handle,products.id" }).catch(
          () => ({ collections: [] })
        ),
      60_000
    ),
    listBrands(countryCode, { featured: true }).catch(() => []),
    getOrSetServerTtlCache(
      `home:latest-products:${countryCode}`,
      () =>
        listProducts({
          countryCode,
          queryParams: {
            limit: 12,
            order: "-created_at",
          },
        }).catch(() => ({ response: { products: [], count: 0 } })),
      60_000
    ),
    getStoreMerchandisingHome().catch(() => null),
  ])

  const collections = collectionsResult.collections ?? []
  const newArrivalsCollection = collections.find(
    (c) => c.handle === "new-arrivals"
  )

  const collectionProductIds = Array.from(
    new Set(
      collections
        .flatMap((c) => c.products ?? [])
        .map((p) => p.id)
        .filter((id): id is string => Boolean(id))
    )
  ).slice(0, 6)

  const newArrivalsIds = (newArrivalsCollection?.products ?? [])
    .map((p) => p.id)
    .filter((id): id is string => Boolean(id))
    .slice(0, 10)

  const mergedProductIds = Array.from(
    new Set([...collectionProductIds, ...newArrivalsIds])
  )

  const mergedProducts =
    region && mergedProductIds.length > 0
      ? await getOrSetServerTtlCache(
          `home:merged-products:${region.id}:${mergedProductIds.join(",")}`,
          () =>
            getProductsById({
              ids: mergedProductIds,
              regionId: region.id,
            }).catch(() => []),
          60_000
        )
      : []

  const mergedById = new Map(mergedProducts.map((p) => [p.id, p]))
  const featuredRawProducts = collectionProductIds
    .map((id) => mergedById.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
  const newArrivalsRaw = newArrivalsIds
    .map((id) => mergedById.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))

  const showcaseSource =
    featuredRawProducts.length > 0
      ? featuredRawProducts
      : latestProductsResult.response.products

  const showcaseProducts: HeroShowcaseProduct[] = showcaseSource
    .slice(0, 3)
    .map((product) => {
      const { cheapestPrice } = getProductPrice({ product })
      const firstVariant = product.variants?.[0] as any
      const hasStock = (product.variants ?? []).some(
        (v: any) =>
          v?.manage_inventory === false ||
          v?.allow_backorder === true ||
          (v?.inventory_quantity ?? 0) > 0
      )
      return {
        id: product.id,
        title: product.title,
        handle: product.handle,
        thumbnail: product.thumbnail ?? null,
        brand:
          typeof product.metadata?.brand === "string"
            ? product.metadata.brand
            : null,
        sku: firstVariant?.sku ?? null,
        formattedPrice: cheapestPrice?.calculated_price ?? null,
        taxLabel: getTaxDisplayLabel({
          isTaxInclusive: cheapestPrice?.is_tax_inclusive,
          currencyCode: cheapestPrice?.currency_code ?? region?.currency_code,
          countryCode,
        }),
        inStock: hasStock,
      }
    })

  const effectiveNewArrivalProducts =
    newArrivalsRaw.length > 0
      ? newArrivalsRaw
      : latestProductsResult.response.products

  const newArrivalCards: ProductCardProps[] = region
    ? effectiveNewArrivalProducts
        .slice(0, 10)
        .map((product) => mapStoreProductToCardProps(product, region))
    : []

  const recommendedFallbackCards: ProductCardProps[] = region
    ? latestProductsResult.response.products
        .slice(0, 5)
        .map((product) => mapStoreProductToCardProps(product, region))
    : []

  const topCategories = (categories ?? []).filter((c) => !c.parent_category_id)
  const topCategoryCount = topCategories.length

  // Partition dynamic merchandising sections
  const allSections = merchandisingHome?.sections ?? []
  const spotlightSection =
    allSections.find((s) => s.kind === "hero_spotlight") ?? null
  const heroBanners = allSections.filter((s) => s.kind === "hero_banner")
  const heroPromoTiles = allSections.filter(
    (s) => s.kind === "promo_tile" && !s.config?.block
  )

  const bodySections = allSections.filter(
    (s) =>
      s.kind !== "hero_spotlight" &&
      s.kind !== "hero_banner" &&
      s.kind !== "announcement" &&
      !(s.kind === "promo_tile" && !s.config?.block)
  )

  const renderOrderedBodySections = () => {
    // Offline/empty-DB fallback keeps homepage usable during cold boot/builds
    if (allSections.length === 0) {
      return (
        <>
          <TrendingNow />
          <RecommendedForYou
            countryCode={countryCode}
            fallbackCards={recommendedFallbackCards}
          />
          <PopularCategoriesRail categories={topCategories} />
          <NewArrivalsCarousel cards={newArrivalCards} />
          <DualPromoBanners />
          <FeaturedBrandsStrip brands={brands} />
          <AboutBlurbStrip />
        </>
      )
    }

    return bodySections.map((sec) => {
      const block =
        typeof sec.config?.block === "string" ? sec.config.block : null

      if (block === "trending_now" || sec.kind === "deals_tile") {
        return (
          <div key={sec.id} data-home-block="trending_now">
            <TrendingNow section={sec} />
          </div>
        )
      }
      if (block === "recommended_for_you") {
        return (
          <div key={sec.id} data-home-block="recommended_for_you">
            <RecommendedForYou
              countryCode={countryCode}
              fallbackCards={recommendedFallbackCards}
              title={sec.title}
              subtitle={sec.subtitle}
              ctaHref={sec.cta_href}
            />
          </div>
        )
      }
      if (block === "popular_categories") {
        return (
          <div key={sec.id} data-home-block="popular_categories">
            <PopularCategoriesRail
              categories={topCategories}
              title={sec.title}
              subtitle={sec.subtitle}
            />
          </div>
        )
      }
      if (block === "new_arrivals") {
        return (
          <div key={sec.id} data-home-block="new_arrivals">
            <NewArrivalsCarousel
              cards={newArrivalCards}
              title={sec.title}
              subtitle={sec.subtitle}
              ctaHref={sec.cta_href}
            />
          </div>
        )
      }
      if (block === "dual_promo_banners") {
        return (
          <div key={sec.id} data-home-block="dual_promo_banners">
            <DualPromoBanners />
          </div>
        )
      }
      if (block === "featured_brands" || sec.kind === "brand_strip") {
        return (
          <div key={sec.id} data-home-block="featured_brands">
            <FeaturedBrandsStrip
              brands={brands}
              title={sec.title}
              subtitle={sec.subtitle}
            />
          </div>
        )
      }
      if (block === "about_blurb" || sec.kind === "about_blurb") {
        return (
          <div key={sec.id} data-home-block="about_blurb">
            <AboutBlurbStrip section={sec} />
          </div>
        )
      }

      return <MerchandisingCustomSection key={sec.id} section={sec} />
    })
  }

  const homeUrl = `${origin}/${countryCode}`
  const returnPolicies = buildRegionsReturnPolicies(regions)
  const structuredData = [
    buildOrganizationStructuredData({ origin, returnPolicies }),
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: STORE_NAME,
      url: homeUrl,
      inLanguage: "en-AU",
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${homeUrl}/search?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ]

  // Emit viewport-scoped hero LCP preload links targeting local compressed WebP assets
  const hasCustomSpotlight = Boolean(
    spotlightSection?.image_url &&
      spotlightSection.image_url !== HOME_MEDIA.heroSpotlight.url
  )
  const hasCustomBanner = Boolean(
    heroBanners[0]?.image_url &&
      heroBanners[0].image_url !== HOME_MEDIA.bannerCoreFest.url
  )

  const mobileSpotlightPreload = hasCustomSpotlight
    ? optimizeUnsplashUrl(spotlightSection!.image_url!, 380, 56)
    : "/images/hero/spotlight-mobile.webp"
  const desktopBannerPreload = hasCustomBanner
    ? optimizeUnsplashUrl(heroBanners[0]!.image_url!, 820, 70)
    : "/images/hero/banner-desktop.webp"

  return (
    <div className="flex flex-col">
      <link
        rel="preload"
        as="image"
        media="(max-width: 639px)"
        href={mobileSpotlightPreload}
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        media="(min-width: 1024px)"
        href={desktopBannerPreload}
        fetchPriority="high"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }}
      />

      <Hero
        showcaseProducts={showcaseProducts}
        categoryCount={topCategoryCount || 14}
        currencyCode={region?.currency_code?.toUpperCase() || "AUD"}
        spotlightSection={spotlightSection}
        bannerSlides={heroBanners}
        promoTiles={heroPromoTiles}
      />

      <div data-testid="homepage-ordered-sections">
        {renderOrderedBodySections()}
      </div>
    </div>
  )
}
