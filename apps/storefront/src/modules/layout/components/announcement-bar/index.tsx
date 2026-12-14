"use client"

import type { StoreAnnouncementSlide } from "@/lib/data/merchandising"
import { CW_EASE_OUT } from "@/lib/motion"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { useEffect, useMemo, useState } from "react"

interface AnnouncementItem {
  id: string
  text: string
  href: string
  cta: string
}

function buildFallbackAnnouncements(currencyCode?: string): AnnouncementItem[] {
  const code = (currencyCode || "AUD").toUpperCase()
  return [
    {
      id: "fallback-shipping",
      text: "Free Standard Shipping* on eligible AU orders over $99",
      href: "/shipping",
      cta: "Shipping info",
    },
    {
      id: "fallback-gst",
      text:
        code === "AUD"
          ? "All retail prices displayed in AUD include 10% GST"
          : `Regional storefront pricing active (${code})`,
      href: "/deals",
      cta: "View deals",
    },
  ]
}

export default function AnnouncementBar({
  currencyCode = "AUD",
  initialAnnouncements = [],
}: {
  currencyCode?: string
  initialAnnouncements?: StoreAnnouncementSlide[]
}) {
  const items = useMemo<AnnouncementItem[]>(() => {
    if (initialAnnouncements.length > 0) {
      return initialAnnouncements.map((slide) => ({
        id: slide.id,
        text: slide.message,
        href: slide.link_href || "/deals",
        cta: slide.cta_label || "View details",
      }))
    }
    return buildFallbackAnnouncements(currencyCode)
  }, [currencyCode, initialAnnouncements])

  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const shouldReduceMotion = useReducedMotion()

  useEffect(() => {
    if (shouldReduceMotion || isPaused || items.length <= 1) {
      return
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [items.length, isPaused, shouldReduceMotion])

  const current = items[activeIndex % items.length]
  const disableMotion = Boolean(shouldReduceMotion)

  return (
    <div
      className="bg-corewave-navy border-b border-white/10 text-slate-200 text-xs"
      data-testid="announcement-bar"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div className="content-container flex items-center justify-between gap-3 py-2 min-h-[34px]">
        <div className="hidden small:flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-corewave-cyan shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-corewave-cyan" aria-hidden="true" />
          <span>CoreWave AU · {currencyCode.toUpperCase()}</span>
        </div>

        <div className="flex-1 flex items-center justify-center overflow-hidden min-w-0">
          <AnimatePresence mode="wait">
            <m.div
              key={current.id}
              initial={disableMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={disableMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: CW_EASE_OUT }}
              className="flex items-center justify-center gap-2 text-center truncate"
              data-testid="announcement-message"
            >
              <span className="truncate font-medium">{current.text}</span>
              <LocalizedClientLink
                href={current.href}
                className="shrink-0 font-semibold text-corewave-cyan hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-corewave-cyan rounded"
              >
                {current.cta} →
              </LocalizedClientLink>
            </m.div>
          </AnimatePresence>
        </div>

        <div
          className="flex items-center gap-0.5 shrink-0"
          role="tablist"
          aria-label="Announcement slides"
        >
          {items.map((item, idx) => {
            const active = idx === activeIndex % items.length
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Announcement ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-corewave-cyan"
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 rounded-full transition-all ${
                    active
                      ? "w-4 bg-corewave-cyan"
                      : "w-1.5 bg-white/40 hover:bg-white/70"
                  }`}
                />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
