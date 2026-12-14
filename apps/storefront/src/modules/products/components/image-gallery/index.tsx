"use client"

import { VT_EASE_EXPO } from "@/lib/motion"
import {
  getProductPhotoAngles,
  isTestSvgAsset,
  optimizeUnsplashUrl,
} from "@/lib/util/home-media"
import PlaceholderImage from "@/modules/common/icons/placeholder-image"
import SafeImage from "@/modules/common/components/safe-image"
import { ArrowLeftMini, ArrowRightMini } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

type ImageGalleryProps = {
  product: HttpTypes.StoreProduct
}

type GalleryEntry = {
  id: string
  url: string
  alt: string
}

const ImageGallery = ({ product }: ImageGalleryProps) => {
  const shouldReduceMotion = useReducedMotion()
  const mobileRailRef = useRef<HTMLDivElement | null>(null)

  const galleryImages = useMemo<GalleryEntry[]>(() => {
    const photoEntries: GalleryEntry[] = []
    const svgEntries: GalleryEntry[] = []
    const seenUrls = new Set<string>()

    const registerAsset = (
      id: string,
      url: string | null | undefined,
      alt: string,
      prepend = false
    ) => {
      if (!url || seenUrls.has(url)) {
        return
      }
      seenUrls.add(url)
      const target = isTestSvgAsset(url) ? svgEntries : photoEntries
      const entry = { id, url, alt }
      if (prepend) {
        target.unshift(entry)
      } else {
        target.push(entry)
      }
    }

    for (const img of product?.images ?? []) {
      registerAsset(
        img.id || img.url || "img",
        img?.url,
        (img.metadata?.alt as string) || product.title
      )
    }

    registerAsset("thumbnail", product?.thumbnail, product?.title, true)

    if (photoEntries.length > 0) {
      return [...photoEntries, ...svgEntries]
    }

    const fallbackAngles = getProductPhotoAngles(product).map((angle, idx) => ({
      id: `angle-${idx + 1}`,
      url: optimizeUnsplashUrl(angle.url, 960, 76),
      alt: `${product.title} — ${angle.alt}`,
    }))

    return [...fallbackAngles, ...svgEntries]
  }, [product])

  const [selectedIndex, setSelectedIndex] = useState(0)
  const activeImage = galleryImages[selectedIndex] ?? galleryImages[0] ?? null

  const selectIndex = useCallback(
    (nextIndex: number) => {
      if (galleryImages.length === 0) return
      const bounded = Math.max(0, Math.min(nextIndex, galleryImages.length - 1))
      setSelectedIndex(bounded)
      if (mobileRailRef.current) {
        mobileRailRef.current.scrollTo({
          left: mobileRailRef.current.clientWidth * bounded,
          behavior: shouldReduceMotion ? "auto" : "smooth",
        })
      }
    },
    [galleryImages.length, shouldReduceMotion]
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return
      }
      if (event.key === "ArrowLeft") {
        selectIndex(selectedIndex - 1)
      } else if (event.key === "ArrowRight") {
        selectIndex(selectedIndex + 1)
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [selectIndex, selectedIndex])

  const handleMobileScroll = () => {
    const container = mobileRailRef.current
    if (!container || container.clientWidth === 0) return
    const nextIdx = Math.round(container.scrollLeft / container.clientWidth)
    if (nextIdx !== selectedIndex && nextIdx >= 0 && nextIdx < galleryImages.length) {
      setSelectedIndex(nextIdx)
    }
  }

  return (
    <div className="flex flex-col small:flex-row gap-4 w-full">
      {/* Desktop Left Vertical Thumbnails */}
      {galleryImages.length > 1 && (
        <ul
          aria-label="Product thumbnails"
          className="hidden small:flex flex-col gap-2.5 w-20 shrink-0 max-h-[480px] overflow-y-auto no-scrollbar p-0.5"
        >
          {galleryImages.map((image, index) => {
            const isSelected = index === selectedIndex
            return (
              <li key={image.id}>
                <button
                  type="button"
                  onClick={() => selectIndex(index)}
                  aria-label={`View image ${index + 1} of ${galleryImages.length}`}
                  aria-current={isSelected ? "true" : undefined}
                  className={clx(
                    "relative aspect-square w-20 overflow-hidden rounded-control border bg-surface-page p-1.5 transition-[border-color,box-shadow] duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                    isSelected
                      ? "border-voltra-cyan-text ring-2 ring-voltra-cyan-text/25"
                      : "border-border-subtle hover:border-border-strong"
                  )}
                >
                  <SafeImage
                    src={image.url}
                    alt={`${image.alt} thumbnail ${index + 1}`}
                    fill
                    sizes="80px"
                    className={
                      isTestSvgAsset(image.url)
                        ? "object-contain p-1.5"
                        : "object-cover"
                    }
                  />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {/* Main Gallery Stage (Reserved aspect-[4/3] prevents CLS) */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        {/* Desktop Cross-Fading Main Stage */}
        <div className="hidden small:block relative aspect-[4/3] w-full overflow-hidden rounded-card border border-border-subtle bg-surface-page p-6 shadow-card-rest">
          <div className="relative h-full w-full overflow-hidden rounded-control bg-surface-subtle">
            {activeImage ? (
              <AnimatePresence mode="wait" initial={false}>
                <m.div
                  key={activeImage.id}
                  initial={
                    shouldReduceMotion ? false : { opacity: 0, scale: 0.985 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  exit={
                    shouldReduceMotion ? undefined : { opacity: 0, scale: 0.985 }
                  }
                  transition={{ duration: 0.22, ease: VT_EASE_EXPO }}
                  className="relative h-full w-full"
                >
                  <SafeImage
                    src={activeImage.url}
                    alt={activeImage.alt}
                    fill
                    priority
                    fetchPriority="high"
                    sizes="(max-width: 1023px) 92vw, 52vw"
                    className={
                      isTestSvgAsset(activeImage.url)
                        ? "object-contain p-6"
                        : "object-cover"
                    }
                    draggable={false}
                  />
                </m.div>
              </AnimatePresence>
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <PlaceholderImage size={48} />
              </div>
            )}

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => selectIndex(selectedIndex - 1)}
                  disabled={selectedIndex === 0}
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-white/90 text-voltra-dark shadow-sm hover:border-voltra-cyan-text disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <ArrowLeftMini />
                </button>
                <button
                  type="button"
                  onClick={() => selectIndex(selectedIndex + 1)}
                  disabled={selectedIndex === galleryImages.length - 1}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-white/90 text-voltra-dark shadow-sm hover:border-voltra-cyan-text disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <ArrowRightMini />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Swipeable Carousel with Snap Points */}
        <div className="small:hidden flex flex-col gap-3">
          <div
            ref={mobileRailRef}
            onScroll={handleMobileScroll}
            aria-label="Swipeable product images"
            className="flex w-full overflow-x-auto snap-x snap-mandatory no-scrollbar rounded-card border border-border-subtle bg-surface-page shadow-card-rest"
          >
            {galleryImages.length > 0 ? (
              galleryImages.map((image, idx) => (
                <div
                  key={image.id}
                  className="relative aspect-[4/3] w-full shrink-0 snap-center bg-surface-subtle p-4"
                >
                  <SafeImage
                    src={image.url}
                    alt={`${image.alt} image ${idx + 1}`}
                    fill
                    priority={idx === 0}
                    fetchPriority={idx === 0 ? "high" : "auto"}
                    sizes="92vw"
                    className={
                      isTestSvgAsset(image.url)
                        ? "object-contain p-4"
                        : "object-cover"
                    }
                    draggable={false}
                  />
                </div>
              ))
            ) : (
              <div className="relative aspect-[4/3] w-full shrink-0 bg-surface-subtle flex items-center justify-center">
                <PlaceholderImage size={40} />
              </div>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="flex items-center justify-center gap-2">
              {galleryImages.map((image, idx) => {
                const isSelected = idx === selectedIndex
                return (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => selectIndex(idx)}
                    aria-label={`Go to image ${idx + 1}`}
                    aria-current={isSelected ? "true" : undefined}
                    className="relative inline-flex h-6 min-w-[24px] items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  >
                    <span
                      aria-hidden="true"
                      className={clx(
                        "h-2 rounded-full transition-all duration-micro",
                        isSelected
                          ? "w-6 bg-voltra-cyan-text"
                          : "w-2 bg-border-strong hover:bg-neutral-400"
                      )}
                    />
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ImageGallery
