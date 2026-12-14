"use client"

import { getCategoryPhoto } from "@/lib/util/home-media"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"
import { ArrowRight, ChevronLeft, ChevronRight } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { useEffect, useMemo, useRef, useState } from "react"

export default function PopularCategoriesRail({
  categories,
  title = "Popular Categories",
  subtitle = "Drag, scroll, or pause on hover to explore Australian hardware ranges",
}: {
  categories: HttpTypes.StoreProductCategory[]
  title?: string
  subtitle?: string | null
}) {
  const [shouldReduceMotion, setShouldReduceMotion] = useState(false)
  const [mounted, setMounted] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [isPaused, setIsPaused] = useState(false)
  const isDraggingRef = useRef(false)
  const dragStartXRef = useRef(0)
  const dragStartScrollRef = useRef(0)

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    setShouldReduceMotion(Boolean(mq?.matches))

    const target = sectionRef.current
    if (!target || typeof IntersectionObserver === "undefined") {
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMounted(true)
          observer.disconnect()
        }
      },
      { rootMargin: "120px" }
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  const items = useMemo(() => {
    const topLevel = (categories ?? []).filter((c) => !c.parent_category_id)
    return topLevel.length > 0 ? topLevel : categories ?? []
  }, [categories])

  const renderedItems = useMemo(() => {
    if (!mounted || shouldReduceMotion || items.length < 4) {
      return items.map((cat, idx) => ({ cat, key: `${cat.id}-a-${idx}` }))
    }
    return [
      ...items.map((cat, idx) => ({ cat, key: `${cat.id}-a-${idx}` })),
      ...items.map((cat, idx) => ({ cat, key: `${cat.id}-b-${idx}` })),
    ]
  }, [items, mounted, shouldReduceMotion])

  // Continuous slow right-to-left marquee (pauses on hover, focus, drag, or reduced motion)
  useEffect(() => {
    if (!mounted || shouldReduceMotion || isPaused || items.length < 4) {
      return
    }

    let rafId = 0
    let lastTs = performance.now()

    const step = (ts: number) => {
      const el = trackRef.current
      const dt = Math.min(ts - lastTs, 48)
      lastTs = ts

      if (el && !isDraggingRef.current) {
        const halfWidth = el.scrollWidth / 2
        if (halfWidth > 0) {
          el.scrollLeft += (dt * 0.038)
          if (el.scrollLeft >= halfWidth) {
            el.scrollLeft -= halfWidth
          }
        }
      }

      rafId = window.requestAnimationFrame(step)
    }

    rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [isPaused, items.length, shouldReduceMotion])

  if (items.length === 0) {
    return null
  }

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current
    if (!el) return
    el.scrollBy({ left: direction * 280, behavior: "smooth" })
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="popular-categories-heading"
      className="bg-surface-page border-y border-border-subtle py-8 small:py-10"
      data-testid="popular-categories-section"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => {
        isDraggingRef.current = false
        setIsPaused(false)
      }}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div className="content-container flex flex-col gap-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="popular-categories-heading"
              className="font-display text-xl small:text-2xl font-semibold tracking-[-0.015em] text-voltra-dark"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-text-muted mt-0.5">{subtitle}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollByStep(-1)}
              aria-label="Scroll categories left"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface-subtle text-voltra-dark hover:border-voltra-cyan hover:text-voltra-cyan-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByStep(1)}
              aria-label="Scroll categories right"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface-subtle text-voltra-dark hover:border-voltra-cyan hover:text-voltra-cyan-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <LocalizedClientLink
              href="/store"
              className="hidden mobile:inline-flex items-center gap-1 ml-1 text-xs font-semibold text-voltra-cyan-text hover:text-voltra-cyan-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </LocalizedClientLink>
          </div>
        </div>

        <div className="relative">
          {/* Left & Right edge fade masks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-surface-page to-transparent z-10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-surface-page to-transparent z-10"
          />

          <div
            ref={trackRef}
            data-testid="popular-categories-track"
            onPointerDown={(e) => {
              const el = trackRef.current
              if (!el) return
              isDraggingRef.current = true
              setIsPaused(true)
              dragStartXRef.current = e.clientX
              dragStartScrollRef.current = el.scrollLeft
            }}
            onPointerMove={(e) => {
              const el = trackRef.current
              if (!el || !isDraggingRef.current) return
              const delta = dragStartXRef.current - e.clientX
              el.scrollLeft = dragStartScrollRef.current + delta
            }}
            onPointerUp={() => {
              isDraggingRef.current = false
            }}
            onPointerCancel={() => {
              isDraggingRef.current = false
            }}
            className={`flex gap-3.5 overflow-x-auto no-scrollbar py-1 px-1 cursor-grab active:cursor-grabbing ${
              shouldReduceMotion || isPaused ? "snap-x snap-mandatory" : ""
            }`}
          >
            {renderedItems.map(({ cat, key }) => {
              const photo = getCategoryPhoto(cat.handle || "")
              return (
                <LocalizedClientLink
                  key={key}
                  href={`/categories/${cat.handle}`}
                  draggable={false}
                  className="group snap-start shrink-0 w-[164px] mobile:w-[180px] rounded-card border border-border-subtle bg-surface-subtle overflow-hidden shadow-card-rest hover:border-voltra-cyan hover:shadow-card-hover transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-voltra-black">
                    <SafeImage
                      src={photo.url}
                      alt={cat.name || photo.alt}
                      fill
                      draggable={false}
                      sizes="180px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-voltra-black/70 via-transparent to-transparent"
                    />
                  </div>
                  <div className="px-3 py-2.5 bg-surface-page">
                    <span className="inline-flex w-full items-center justify-center rounded-full bg-indigo-50 px-2.5 py-1 text-center text-xs font-bold text-indigo-700 group-hover:bg-voltra-black group-hover:text-voltra-cyan transition-colors truncate">
                      {cat.name}
                    </span>
                  </div>
                </LocalizedClientLink>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
