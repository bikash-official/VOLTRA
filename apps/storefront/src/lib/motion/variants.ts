import type { Transition, Variants } from "motion/react"

export const CW_EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1]

export const CW_SPRING_DRAWER: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 30,
}

export const CW_SPRING_MICRO: Transition = {
  type: "spring",
  stiffness: 450,
  damping: 28,
}

export const pageTransitionVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: CW_EASE_OUT },
  },
}

export const heroStaggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
}

export const heroItemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: CW_EASE_OUT },
  },
}

export const heroShowcaseVariants: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: CW_EASE_OUT, delay: 0.14 },
  },
}

export const megaMenuVariants: Variants = {
  hidden: { opacity: 0, y: -8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: CW_EASE_OUT },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.15, ease: "easeIn" },
  },
}

export const mobileDrawerVariants: Variants = {
  hidden: { x: "-100%", opacity: 0.9 },
  visible: {
    x: 0,
    opacity: 1,
    transition: CW_SPRING_DRAWER,
  },
  exit: {
    x: "-100%",
    opacity: 0.9,
    transition: { duration: 0.22, ease: "easeIn" },
  },
}

export const rightDrawerVariants: Variants = {
  hidden: { x: "100%" },
  visible: {
    x: 0,
    transition: CW_SPRING_DRAWER,
  },
  exit: {
    x: "100%",
    transition: { duration: 0.2, ease: "easeIn" },
  },
}
