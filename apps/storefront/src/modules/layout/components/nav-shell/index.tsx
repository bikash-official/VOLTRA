"use client"

import { clx } from "@medusajs/ui"
import { useMotionValueEvent, useScroll } from "motion/react"
import type { ReactNode } from "react"
import { useState } from "react"

export function NavShell({ children }: { children: ReactNode }) {
  const { scrollY } = useScroll()
  const [isScrolled, setIsScrolled] = useState(false)

  useMotionValueEvent(scrollY, "change", (latest) => {
    const nextScrolled = latest > 12
    if (nextScrolled !== isScrolled) {
      setIsScrolled(nextScrolled)
    }
  })

  return (
    <div
      className={clx(
        "sticky top-0 inset-x-0 z-50 h-[72px] w-full backdrop-blur-header transition-[background-color,border-color,box-shadow] duration-ui ease-standard border-b text-white",
        isScrolled
          ? "bg-voltra-black/95 border-voltra-cyan/40 shadow-header-sticky"
          : "bg-voltra-black/90 border-white/10"
      )}
    >
      {children}
    </div>
  )
}
