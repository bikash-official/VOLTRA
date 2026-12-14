"use client"

import { LazyMotion, MotionConfig } from "motion/react"
import type { ReactNode } from "react"

const loadMotionFeatures = () =>
  import("./motion-features").then((mod) => mod.default)

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  )
}
