"use client"

import { m, useReducedMotion, type HTMLMotionProps } from "motion/react"
import type { ReactNode } from "react"
import { useEffect } from "react"
import { VT_EASE_EXPO, pageTransitionVariants } from "./variants"

// Defer fade/slide entry until after initial client hydration so SSR first paint
// and mobile LCP elements render immediately at opacity: 1.
let hasCompletedInitialHydration = false

interface ContainerProps {
  children: ReactNode
  className?: string
}

export function PageTransition({ children, className }: ContainerProps) {
  const shouldReduceMotion = useReducedMotion()
  const animateEntry = !shouldReduceMotion && hasCompletedInitialHydration

  useEffect(() => {
    hasCompletedInitialHydration = true
  }, [])

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <m.div
      variants={pageTransitionVariants}
      initial={animateEntry ? "hidden" : false}
      animate="visible"
      className={className}
    >
      {children}
    </m.div>
  )
}

interface MotionSectionProps extends HTMLMotionProps<"section"> {
  children: ReactNode
  delay?: number
}

export function MotionSection({
  children,
  className,
  delay = 0,
  ...rest
}: MotionSectionProps) {
  const shouldReduceMotion = useReducedMotion()

  if (shouldReduceMotion) {
    return <section className={className}>{children}</section>
  }

  return (
    <m.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, ease: VT_EASE_EXPO, delay }}
      className={className}
      {...rest}
    >
      {children}
    </m.section>
  )
}

interface MotionScaleButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
}

export function MotionScaleButton({
  children,
  className,
  disabled,
  ...rest
}: MotionScaleButtonProps) {
  return (
    <button
      disabled={disabled}
      className={`${className ?? ""} ${disabled ? "" : "active:scale-[0.98]"} transition-transform duration-150`.trim()}
      {...rest}
    >
      {children}
    </button>
  )
}

interface MotionFloatingGraphicProps {
  children: ReactNode
  className?: string
}

export function MotionFloatingGraphic({
  children,
  className,
}: MotionFloatingGraphicProps) {
  const shouldReduceMotion = useReducedMotion()

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <m.div
      animate={{ y: [0, -7, 0] }}
      transition={{
        duration: 5.5,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={className}
      style={{ willChange: "transform" }}
    >
      {children}
    </m.div>
  )
}

interface MotionHeartButtonProps {
  active: boolean
  onToggle: () => void
  label?: string
  className?: string
  children: ReactNode
}

export function MotionHeartButton({
  active,
  onToggle,
  label = "Toggle wishlist",
  className,
  children,
}: MotionHeartButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={active}
      className={`${className ?? ""} active:scale-90 transition-transform duration-150`.trim()}
    >
      {children}
    </button>
  )
}
