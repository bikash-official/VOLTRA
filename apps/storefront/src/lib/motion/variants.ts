import type { Transition, Variants } from "motion/react"

export const VT_EASE_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1]
export const VT_EASE_SNAP: [number, number, number, number] = [0.2, 0.8, 0.2, 1]

export const VT_DURATION = {
  micro: 0.12,
  ui: 0.18,
  section: 0.32,
  hero: 0.45,
} as const

export const VT_SPRING_DRAWER: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 32,
}

export const VT_SPRING_MICRO: Transition = {
  type: "spring",
  stiffness: 500,
  damping: 30,
}

export const pageTransitionVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: VT_DURATION.section, ease: VT_EASE_EXPO },
  },
}

export const heroStaggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.02,
    },
  },
}

export const heroItemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: VT_DURATION.hero, ease: VT_EASE_EXPO },
  },
}

export const heroShowcaseVariants: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: VT_DURATION.hero, ease: VT_EASE_EXPO, delay: 0.1 },
  },
}

export const logoReveal: Variants = {
  hidden: {
    opacity: 0,
    clipPath: "inset(0 100% 0 0)",
  },
  visible: {
    opacity: 1,
    clipPath: "inset(0 0% 0 0)",
    transition: { duration: VT_DURATION.hero, ease: VT_EASE_EXPO },
  },
}

export const glowPulse: Variants = {
  rest: {
    boxShadow: "0 0 0 1px rgba(0, 229, 255, 0.55), 0 0 18px rgba(0, 229, 255, 0.25)",
  },
  pulse: {
    boxShadow: [
      "0 0 0 1px rgba(0, 229, 255, 0.55), 0 0 16px rgba(0, 229, 255, 0.22)",
      "0 0 0 1px rgba(0, 229, 255, 0.95), 0 0 28px rgba(0, 229, 255, 0.45)",
      "0 0 0 1px rgba(0, 229, 255, 0.55), 0 0 16px rgba(0, 229, 255, 0.22)",
    ],
    transition: {
      duration: 2.6,
      repeat: Infinity,
      ease: "easeInOut",
    },
  },
}

export const angledSlide: Variants = {
  hidden: { opacity: 0, x: -20, skewX: -6 },
  visible: {
    opacity: 1,
    x: 0,
    skewX: 0,
    transition: { duration: VT_DURATION.section, ease: VT_EASE_SNAP },
  },
}

export const clipReveal: Variants = {
  hidden: {
    opacity: 0.4,
    clipPath: "polygon(0 0, 0 0, 0 100%, 0 100%)",
  },
  visible: {
    opacity: 1,
    clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)",
    transition: { duration: VT_DURATION.hero, ease: VT_EASE_EXPO },
  },
}

export const megaMenuVariants: Variants = {
  hidden: { opacity: 0, y: -8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: VT_DURATION.ui, ease: VT_EASE_EXPO },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: VT_DURATION.micro, ease: "easeIn" },
  },
}

export const mobileDrawerVariants: Variants = {
  hidden: { x: "-100%", opacity: 0.9 },
  visible: {
    x: 0,
    opacity: 1,
    transition: VT_SPRING_DRAWER,
  },
  exit: {
    x: "-100%",
    opacity: 0.9,
    transition: { duration: VT_DURATION.ui, ease: "easeIn" },
  },
}

export const rightDrawerVariants: Variants = {
  hidden: { x: "100%" },
  visible: {
    x: 0,
    transition: VT_SPRING_DRAWER,
  },
  exit: {
    x: "100%",
    transition: { duration: VT_DURATION.ui, ease: "easeIn" },
  },
}
