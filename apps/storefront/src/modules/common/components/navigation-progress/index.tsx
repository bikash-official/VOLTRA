"use client"

import { usePathname, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"

export function NavigationProgress() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [visible, setVisible] = useState(false)
  const [progress, setProgress] = useState(0)
  const tricklesRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimers = () => {
    if (tricklesRef.current) {
      clearInterval(tricklesRef.current)
      tricklesRef.current = null
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }

  const complete = () => {
    clearTimers()
    setProgress(100)
    hideTimerRef.current = setTimeout(() => {
      setVisible(false)
      setProgress(0)
    }, 180)
  }

  const start = () => {
    clearTimers()
    setVisible(true)
    setProgress(24)
    tricklesRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 86) return prev
        return Math.min(86, prev + Math.max(2, (86 - prev) * 0.22))
      })
    }, 120)
  }

  // Complete progress bar once Next.js commits the destination route
  useEffect(() => {
    if (visible) {
      complete()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams])

  // Start immediately on internal navigation link click
  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const target = event.target as HTMLElement | null
      const anchor = target?.closest<HTMLAnchorElement>("a[href]")
      if (!anchor) return
      if (anchor.target && anchor.target !== "_self") return
      if (anchor.hasAttribute("download")) return

      const rawHref = anchor.getAttribute("href") || ""
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:") ||
        rawHref.startsWith("javascript:")
      ) {
        return
      }

      try {
        const dest = new URL(anchor.href, window.location.origin)
        if (dest.origin !== window.location.origin) return
        if (
          dest.pathname === window.location.pathname &&
          dest.search === window.location.search
        ) {
          return
        }
        start()
      } catch {
        // ignore invalid hrefs
      }
    }

    document.addEventListener("click", onDocumentClick, true)
    return () => {
      document.removeEventListener("click", onDocumentClick, true)
      clearTimers()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!visible) {
    return null
  }

  return (
    <div
      aria-hidden="true"
      data-testid="navigation-progress-bar"
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2.5px] bg-transparent"
    >
      <div
        className="h-full bg-voltra-cyan shadow-[0_0_8px_rgba(0,229,255,0.7)] transition-[width] duration-150 ease-out motion-reduce:transition-none"
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}
