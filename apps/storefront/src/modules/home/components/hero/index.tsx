"use client"

import {
  angledSlide,
  clipReveal,
  glowPulse,
  logoReveal,
  VT_EASE_EXPO,
} from "@/lib/motion"
import type { StoreHomepageSection } from "@/lib/data/merchandising"
import {
  HOME_MEDIA,
  buildUnsplashSrcSet,
  optimizeUnsplashUrl,
} from "@/lib/util/home-media"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"
import { ArrowRight, ChevronLeft, ChevronRight } from "@medusajs/icons"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { useCallback, useEffect, useRef, useState } from "react"

export interface HeroShowcaseProduct {
  id: string
  title: string
  handle: string
  thumbnail: string | null
  brand: string | null
  sku: string | null
  formattedPrice: string | null
  taxLabel: string
  inStock: boolean
}

interface HeroBannerSlide {
  id: string
  badge: string
  title: string
  subtitle: string
  ctaLabel: string
  href: string
  secondaryLabel?: string
  secondaryHref?: string
  image: string
  imageAlt: string
  accent: string
}

const HERO_SLIDES: HeroBannerSlide[] = [
  {
    id: "voltra-power-up",
    badge: "BUILD. PLAY. DOMINATE.",
    title: "POWER UP YOUR GAMING EXPERIENCE.",
    subtitle:
      "AM5 & LGA1700 CPUs, 16 GB–24 GB GPUs, QD-OLED displays, and 6-point workshop-tested custom rigs stocked in Sydney in AUD incl. 10% GST.",
    ctaLabel: "Build Your PC",
    href: "/pc-builder",
    secondaryLabel: "Shop Gaming Gear",
    secondaryHref: "/store",
    image: HOME_MEDIA.bannerCoreFest.url,
    imageAlt: HOME_MEDIA.bannerCoreFest.alt,
    accent: "from-voltra-cyan via-sky-400 to-voltra-cyan-hover",
  },
  {
    id: "flash-deals",
    badge: "LIMITED ALLOCATIONS · FLASH & COMBO DEALS",
    title: "Discrete Graphics & Tri-Band Wi-Fi 7 Markdowns",
    subtitle:
      "Verified AUD price drops across stocked graphics cards, DDR4/DDR5 kits, and networking gear — apply code COMBO on paired hardware.",
    ctaLabel: "View Flash Deals",
    href: "/collections/flash-deals",
    image: HOME_MEDIA.bannerFlashDeals.url,
    imageAlt: HOME_MEDIA.bannerFlashDeals.alt,
    accent: "from-amber-400 to-voltra-cyan",
  },
  {
    id: "custom-pc-builder",
    badge: "8-STEP COMPATIBILITY ENGINE",
    title: "Build a Rule-Checked Custom PC Before Checkout",
    subtitle:
      "Live checks for CPU socket, DDR4/DDR5 memory generation, GPU length in millimetres, cooler height, and 20% PSU wattage headroom.",
    ctaLabel: "Build Your PC",
    href: "/pc-builder",
    image: HOME_MEDIA.bannerCustomPc.url,
    imageAlt: HOME_MEDIA.bannerCustomPc.alt,
    accent: "from-voltra-cyan to-emerald-400",
  },
  {
    id: "b2b-procurement",
    badge: "AUSTRALIAN B2B & TRADE PORTAL",
    title: "Commercial Fleet Quotes & Spending Approvals",
    subtitle:
      "Configure company buyer caps, request itemised GST quotes straight from your cart, and route approvals through company administrators.",
    ctaLabel: "Explore VOLTRA Business",
    href: "/business",
    image: HOME_MEDIA.bannerB2B.url,
    imageAlt: HOME_MEDIA.bannerB2B.alt,
    accent: "from-voltra-cyan to-sky-400",
  },
]

const PROMO_TILES = [
  {
    id: "gaming-bonus",
    eyebrow: "WORKSHOP SYSTEMS",
    title: "Ready-to-Ship Gaming PCs",
    subcopy: "Assembled in Sydney with serial logging and 6-point QC sign-off",
    href: "/categories/gaming-pcs",
    image: HOME_MEDIA.promoGamingBonus.url,
    imageAlt: HOME_MEDIA.promoGamingBonus.alt,
  },
  {
    id: "ssd-capacities",
    eyebrow: "PCIE GEN4 NVME STORAGE",
    title: "High-Capacity NVMe SSDs & NAS",
    subcopy: "7,400 MB/s M.2 2280 drives & 8 TB–12 TB CMR arrays in AUD",
    href: "/categories/ssds",
    image: HOME_MEDIA.promoSsdDeals.url,
    imageAlt: HOME_MEDIA.promoSsdDeals.alt,
  },
  {
    id: "cooling-bundles",
    eyebrow: "THERMAL & POWER",
    title: "360mm AIO Coolers & ATX 3.0 PSUs",
    subcopy: "AM5/LGA1700 liquid cooling & modular 80+ Gold power supplies",
    href: "/categories/cooling",
    image: HOME_MEDIA.promoCooling.url,
    imageAlt: HOME_MEDIA.promoCooling.alt,
  },
]

interface HeroProps {
  showcaseProducts?: HeroShowcaseProduct[]
  categoryCount?: number
  currencyCode?: string
  spotlightSection?: StoreHomepageSection | null
  bannerSlides?: StoreHomepageSection[]
  promoTiles?: StoreHomepageSection[]
}

export default function Hero({
  categoryCount = 14,
  currencyCode = "AUD",
  spotlightSection,
  bannerSlides = [],
  promoTiles = [],
}: HeroProps) {
  const shouldReduceMotion = useReducedMotion()
  const [slideIndex, setSlideIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const touchStartX = useRef<number | null>(null)

  const slides: HeroBannerSlide[] =
    bannerSlides.length > 0
      ? bannerSlides.map((s, idx) => ({
          id: s.id,
          badge:
            typeof s.config?.badge === "string" && s.config.badge
              ? s.config.badge
              : "VOLTRA PROMO · AUD INCL. GST",
          title: s.title,
          subtitle:
            s.subtitle ||
            "Shop stocked computer hardware and workstations from our Sydney warehouse.",
          ctaLabel: s.cta_label || "Explore Offer",
          href:
            s.cta_href ||
            (s.linked_collection?.handle
              ? `/collections/${s.linked_collection.handle}`
              : "/deals"),
          image: s.image_url || HOME_MEDIA.bannerCoreFest.url,
          imageAlt: s.title,
          accent:
            idx % 2 === 0
              ? "from-voltra-cyan to-voltra-cyan-text"
              : "from-amber-400 to-voltra-cyan",
        }))
      : HERO_SLIDES

  const promoRowTiles =
    promoTiles.length > 0
      ? promoTiles.slice(0, 3).map((t) => ({
          id: t.id,
          eyebrow:
            typeof t.config?.eyebrow === "string" && t.config.eyebrow
              ? t.config.eyebrow
              : "FEATURED",
          title: t.title,
          subcopy: t.subtitle || "",
          href:
            t.cta_href ||
            (t.linked_collection?.handle
              ? `/collections/${t.linked_collection.handle}`
              : "/deals"),
          image: t.image_url || HOME_MEDIA.promoGamingBonus.url,
          imageAlt: t.title,
        }))
      : PROMO_TILES

  const goNext = useCallback(() => {
    setSlideIndex((prev) => (prev + 1) % slides.length)
  }, [slides.length])

  const goPrev = useCallback(() => {
    setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length)
  }, [slides.length])

  useEffect(() => {
    if (shouldReduceMotion || isPaused || slides.length <= 1) {
      return
    }
    const timer = window.setInterval(goNext, 5000)
    return () => window.clearInterval(timer)
  }, [goNext, isPaused, shouldReduceMotion, slides.length])

  const activeSlide = slides[slideIndex % slides.length]
  const disableMotion = Boolean(shouldReduceMotion)

  const spotlightImage = spotlightSection?.image_url || HOME_MEDIA.heroSpotlight.url
  const spotlightAlt = spotlightSection?.title || HOME_MEDIA.heroSpotlight.alt
  const spotlightTitle =
    spotlightSection?.title || "Custom Rig Configurator · Build & Verify Live"
  const spotlightSubtitle =
    spotlightSection?.subtitle ||
    "Pair AM5/LGA1700 CPUs, DDR5 kits, GPUs & 850W ATX 3.0 PSUs with real-time compatibility checks and workshop QC assembly."
  const spotlightCtaLabel = spotlightSection?.cta_label || "Start PC Builder"
  const spotlightCtaHref = spotlightSection?.cta_href || "/pc-builder"

  const spotlightImageMobile = optimizeUnsplashUrl(spotlightImage, 380, 50)
  const spotlightImageDesktop = optimizeUnsplashUrl(spotlightImage, 640, 72)
  const spotlightSrcSet = buildUnsplashSrcSet(spotlightImage, [
    { width: 380, quality: 50 },
    { width: 640, quality: 72 },
  ])

  const activeSlideMobile = optimizeUnsplashUrl(activeSlide.image, 380, 50)
  const activeSlideDesktop = optimizeUnsplashUrl(activeSlide.image, 860, 72)
  const activeSlideSrcSet = buildUnsplashSrcSet(activeSlide.image, [
    { width: 380, quality: 50 },
    { width: 640, quality: 68 },
    { width: 860, quality: 72 },
  ])

  return (
    <section
      aria-label="VOLTRA Australia Hero"
      className="bg-voltra-black border-b border-voltra-cyan/25 py-5 small:py-7"
    >
      <div className="content-container flex flex-col gap-4">
        {/* Top 2 zones: Left Spotlight Card + Right Promotional Carousel */}
        <div className="grid grid-cols-1 small:grid-cols-12 gap-4 items-stretch">
          {/* ZONE 1 — LEFT: Build of the Month Spotlight (Mobile LCP target) */}
          <div className="small:col-span-4 relative overflow-hidden rounded-card border border-voltra-cyan/55 bg-voltra-card text-white shadow-cyan-glow min-h-[340px] small:min-h-[410px] flex flex-col justify-between group">
            <m.picture
              variants={disableMotion ? undefined : clipReveal}
              initial={disableMotion ? false : "visible"}
              animate="visible"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              {spotlightSrcSet && (
                <source
                  media="(max-width: 639px)"
                  srcSet={spotlightImageMobile}
                />
              )}
              <img
                src={spotlightImageDesktop}
                srcSet={spotlightSrcSet}
                sizes="(max-width: 1023px) 100vw, 33vw"
                alt={spotlightAlt}
                width={640}
                height={480}
                loading="eager"
                decoding="async"
                fetchPriority="high"
                className="h-full w-full object-cover transition-transform duration-section group-hover:scale-[1.03]"
              />
            </m.picture>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-voltra-black via-voltra-black/75 to-voltra-black/35"
            />

            <div className="relative z-10 p-5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-voltra-cyan/50 bg-voltra-black/85 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-voltra-cyan">
                <span className="h-1.5 w-1.5 rounded-full bg-voltra-cyan" />
                Build of the Month
              </span>
              <span className="font-mono text-[10px] text-voltra-muted-dark">
                {categoryCount} Categories · {currencyCode}
              </span>
            </div>

            <div className="relative z-10 p-5 pt-0 flex flex-col gap-3">
              <h2 className="font-display italic text-xl small:text-2xl font-semibold uppercase tracking-[-0.015em] leading-[1.18] text-white">
                {spotlightTitle}
              </h2>
              <p className="text-xs text-slate-200 leading-relaxed">
                {spotlightSubtitle}
              </p>
              <LocalizedClientLink
                href={spotlightCtaHref}
                className="inline-flex h-10 w-fit items-center gap-2 rounded-control bg-voltra-cyan px-4 text-xs font-bold text-voltra-black hover:bg-voltra-cyan-hover active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>{spotlightCtaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </LocalizedClientLink>
            </div>
          </div>

          {/* ZONE 2 — RIGHT: Promotional Banner Carousel */}
          <div
            className="small:col-span-8 relative overflow-hidden rounded-card border border-voltra-cyan/40 bg-voltra-dark text-white shadow-[0_0_32px_rgba(0,229,255,0.12)] min-h-[340px] small:min-h-[410px]"
            data-testid="hero-carousel"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocusCapture={() => setIsPaused(true)}
            onBlurCapture={() => setIsPaused(false)}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current
              const delta = touchStartX.current - endX
              if (Math.abs(delta) > 40) {
                if (delta > 0) goNext()
                else goPrev()
              }
              touchStartX.current = null
            }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <m.div
                key={activeSlide.id}
                initial={disableMotion ? false : { opacity: 0.4, scale: 1.01 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={disableMotion ? undefined : { opacity: 0.35 }}
                transition={{ duration: 0.35, ease: VT_EASE_EXPO }}
                className="absolute inset-0"
              >
                <picture className="pointer-events-none absolute inset-0 h-full w-full">
                  {activeSlideSrcSet && (
                    <source
                      media="(max-width: 639px)"
                      srcSet={activeSlideMobile}
                    />
                  )}
                  <img
                    src={activeSlideDesktop}
                    srcSet={activeSlideSrcSet}
                    sizes="(max-width: 1023px) 100vw, 66vw"
                    alt={activeSlide.imageAlt}
                    width={860}
                    height={460}
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    className="h-full w-full object-cover"
                  />
                </picture>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-voltra-black/95 via-voltra-black/75 to-voltra-black/35"
                />
                <div
                  aria-hidden="true"
                  className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${activeSlide.accent}`}
                />
              </m.div>
            </AnimatePresence>

            <div className="relative z-10 flex h-full flex-col justify-between p-6 small:p-10">
              <div className="max-w-xl flex flex-col gap-3">
                <m.span
                  variants={disableMotion ? undefined : logoReveal}
                  initial={disableMotion ? false : "visible"}
                  animate="visible"
                  className="inline-flex w-fit items-center gap-2 rounded-control border border-voltra-cyan/50 bg-voltra-cyan-soft-dark/80 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-voltra-cyan"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-voltra-cyan" aria-hidden="true" />
                  <span>{activeSlide.badge}</span>
                </m.span>

                <m.h1
                  variants={disableMotion ? undefined : logoReveal}
                  initial={disableMotion ? false : "visible"}
                  animate="visible"
                  className="font-display italic text-[1.65rem] mobile:text-[1.95rem] tablet:text-[2.25rem] small:text-display-lg font-bold uppercase tracking-[-0.02em] leading-[1.1] text-white text-balance"
                >
                  {activeSlide.title}
                </m.h1>

                <m.p
                  variants={disableMotion ? undefined : angledSlide}
                  initial={disableMotion ? false : "visible"}
                  animate="visible"
                  className="text-sm small:text-base text-slate-200 leading-relaxed max-w-lg"
                >
                  {activeSlide.subtitle}
                </m.p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <m.div
                    variants={disableMotion ? undefined : glowPulse}
                    initial="rest"
                    animate={disableMotion ? "rest" : "pulse"}
                    className="rounded-control"
                  >
                    <LocalizedClientLink
                      href={activeSlide.href}
                      className="inline-flex h-11 items-center gap-2 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover px-5 text-sm font-bold text-voltra-black active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                    >
                      <span>{activeSlide.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </LocalizedClientLink>
                  </m.div>

                  <LocalizedClientLink
                    href={activeSlide.secondaryHref || "/store"}
                    className="inline-flex h-11 items-center rounded-control border border-white/25 bg-voltra-elevated/80 hover:border-voltra-cyan hover:text-voltra-cyan px-4 text-sm font-semibold text-white active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                  >
                    {activeSlide.secondaryLabel || "Shop Gaming Gear"}
                  </LocalizedClientLink>
                </div>
              </div>

              {/* Carousel Controls: Prev / Dots / Next */}
              <div className="flex items-center justify-between gap-4 pt-6">
                <div
                  className="flex items-center gap-0.5"
                  role="tablist"
                  aria-label="Hero banner slides"
                >
                  {slides.map((slide, idx) => {
                    const isActive = idx === slideIndex % slides.length
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Slide ${idx + 1}: ${slide.title}`}
                        onClick={() => setSlideIndex(idx)}
                        className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                      >
                        <span
                          aria-hidden="true"
                          className={`h-2 rounded-full transition-all ${
                            isActive
                              ? "w-6 bg-voltra-cyan"
                              : "w-2 bg-white/40 hover:bg-white/70"
                          }`}
                        />
                      </button>
                    )
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous hero slide"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-voltra-black/70 text-white hover:bg-voltra-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next hero slide"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-voltra-black/70 text-white hover:bg-voltra-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ZONE 3 — BELOW: 3-Tile Promo Row */}
        <div
          className="grid grid-cols-1 tablet:grid-cols-3 gap-4"
          data-testid="hero-promo-row"
        >
          {promoRowTiles.map((tile) => (
            <LocalizedClientLink
              key={tile.id}
              href={tile.href}
              className="group relative overflow-hidden rounded-card border border-white/15 bg-voltra-card text-white p-5 min-h-[138px] flex items-end justify-between gap-4 shadow-card-rest hover:border-voltra-cyan hover:shadow-cyan-glow active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
            >
              <SafeImage
                src={tile.image}
                alt={tile.imageAlt}
                fill
                loading="lazy"
                sizes="(max-width: 767px) 360px, 380px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-voltra-black/95 via-voltra-black/80 to-voltra-black/45"
              />
              <div className="relative z-10 flex flex-col gap-1">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-voltra-cyan">
                  {tile.eyebrow}
                </span>
                <p className="text-base font-bold text-white leading-snug">
                  {tile.title}
                </p>
                <p className="text-xs text-slate-300">{tile.subcopy}</p>
              </div>
              <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white group-hover:bg-voltra-cyan group-hover:text-voltra-black group-hover:border-voltra-cyan transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
            </LocalizedClientLink>
          ))}
        </div>
      </div>
    </section>
  )
}
