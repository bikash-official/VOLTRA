"use client"

import {
  CW_EASE_OUT,
  megaMenuVariants,
  mobileDrawerVariants,
} from "@/lib/motion"
import { QUICK_STRIP_LINKS } from "@/modules/layout/components/quick-link-strip"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ArrowRight, BarsThree, ChevronDown, XMark } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

const NAV_QUICK_LINKS = [
  { label: "Deals & More", href: "/deals" },
  { label: "All Brands & Stores", href: "/brands" },
  { label: "Flash Deals", href: "/collections/flash-deals" },
  { label: "Combo Deals", href: "/collections/combo-deals" },
  { label: "Open Box Deals", href: "/collections/open-box" },
  { label: "Refurbished Products", href: "/collections/refurbished" },
  { label: "Bundle Deals", href: "/collections/bundles" },
  { label: "New Arrivals", href: "/collections/new-arrivals" },
  { label: "Products on Special", href: "/collections/specials" },
  { label: "Clearance", href: "/collections/clearance" },
  { label: "Custom PC Builder", href: "/pc-builder" },
  { label: "All Hardware", href: "/store" },
]

const MegaMenu = ({
  categories,
}: {
  categories: HttpTypes.StoreProductCategory[]
}) => {
  const [isDesktopOpen, setIsDesktopOpen] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const shouldReduceMotion = useReducedMotion()
  const pathname = usePathname()
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const mainCategories = categories.filter(
    (category) => !category.parent_category_id
  )

  const getSubCategories = (categoryId: string) =>
    categories.filter((category) => category.parent_category_id === categoryId)

  const activeCategory =
    mainCategories.find((c) => c.id === selectedCategory) ?? mainCategories[0]

  const clearCloseTimer = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
  }

  const handleMenuEnter = () => {
    clearCloseTimer()
    setIsDesktopOpen(true)
  }

  const handleMenuLeave = () => {
    clearCloseTimer()
    closeTimeoutRef.current = setTimeout(() => {
      setIsDesktopOpen(false)
    }, 180)
  }

  useEffect(() => {
    setIsDesktopOpen(false)
    setIsMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDesktopOpen(false)
        setIsMobileOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      clearCloseTimer()
    }
  }, [])

  return (
    <>
      {/* Mobile drawer button (375px - 1023px) */}
      <div className="flex small:hidden items-center">
        <m.button
          type="button"
          onClick={() => setIsMobileOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={isMobileOpen}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
          className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-border-subtle bg-surface-subtle text-corewave-graphite hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-blue transition-colors duration-micro"
        >
          <BarsThree />
        </m.button>
      </div>

      {/* Desktop navigation */}
      <nav aria-label="Primary navigation" className="hidden small:flex items-center gap-1">
        <div
          onMouseEnter={handleMenuEnter}
          onMouseLeave={handleMenuLeave}
          className="relative"
        >
          <button
            type="button"
            onClick={() => setIsDesktopOpen((prev) => !prev)}
            aria-expanded={isDesktopOpen}
            aria-haspopup="true"
            className={clx(
              "inline-flex h-9 items-center gap-1.5 rounded-control px-3 text-sm font-medium transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-blue",
              isDesktopOpen
                ? "bg-corewave-graphite text-white"
                : "text-corewave-graphite hover:bg-surface-muted"
            )}
          >
            <span>Categories</span>
            <ChevronDown
              className={clx(
                "transition-transform duration-ui",
                isDesktopOpen && "rotate-180"
              )}
            />
          </button>

          <AnimatePresence>
            {isDesktopOpen && (
              <>
                <m.div
                  initial={shouldReduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.16, ease: CW_EASE_OUT }}
                  onClick={() => setIsDesktopOpen(false)}
                  className="fixed inset-x-0 top-[72px] bottom-0 bg-corewave-graphite/30 backdrop-blur-[2px] z-40"
                />
                <m.div
                  variants={shouldReduceMotion ? undefined : megaMenuVariants}
                  initial={shouldReduceMotion ? false : "hidden"}
                  animate="visible"
                  exit={shouldReduceMotion ? undefined : "exit"}
                  className="fixed inset-x-0 top-[72px] z-50 bg-white border-b border-border-subtle shadow-header-sticky"
                >
                  <div className="content-container py-7 grid grid-cols-12 gap-8">
                    <div className="col-span-8">
                      <div className="flex items-center justify-between mb-4">
                        <p className="text-spec-label uppercase text-neutral-500">
                          Hardware Categories ({mainCategories.length})
                        </p>
                        <LocalizedClientLink
                          href="/store"
                          className="inline-flex items-center gap-1 text-xs font-medium text-corewave-blue hover:text-corewave-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-blue rounded"
                        >
                          <span>View full catalogue</span>
                          <ArrowRight />
                        </LocalizedClientLink>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        {mainCategories.map((category) => {
                          const isSelected = activeCategory?.id === category.id
                          return (
                            <LocalizedClientLink
                              key={category.id}
                              href={`/categories/${category.handle}`}
                              onMouseEnter={() =>
                                setSelectedCategory(category.id)
                              }
                              className={clx(
                                "group flex items-center justify-between rounded-control border px-3.5 py-2.5 text-sm font-medium transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-blue",
                                isSelected
                                  ? "border-corewave-blue/40 bg-corewave-blue-soft text-corewave-graphite"
                                  : "border-border-subtle bg-surface-subtle/60 text-corewave-graphite hover:border-border-strong hover:bg-surface-muted"
                              )}
                            >
                              <span className="truncate">{category.name}</span>
                              <ArrowRight className="text-neutral-400 group-hover:text-corewave-blue transition-colors shrink-0" />
                            </LocalizedClientLink>
                          )
                        })}
                      </div>
                    </div>

                    <div className="col-span-4 border-l border-border-subtle pl-7 flex flex-col justify-between">
                      <div>
                        <p className="text-spec-label uppercase text-neutral-500 mb-3">
                          {activeCategory?.name || "Explore CoreWave"}
                        </p>
                        {activeCategory?.description && (
                          <p className="text-xs text-neutral-600 leading-relaxed mb-4">
                            {activeCategory.description}
                          </p>
                        )}
                        {activeCategory &&
                        getSubCategories(activeCategory.id).length > 0 ? (
                          <div className="flex flex-col gap-1.5 mb-5">
                            {getSubCategories(activeCategory.id).map((sub) => (
                              <LocalizedClientLink
                                key={sub.id}
                                href={`/categories/${sub.handle}`}
                                className="text-sm text-corewave-graphite hover:text-corewave-blue py-1 transition-colors"
                              >
                                {sub.name}
                              </LocalizedClientLink>
                            ))}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-1.5 mb-5">
                            {NAV_QUICK_LINKS.map((item) => (
                              <LocalizedClientLink
                                key={item.href}
                                href={item.href}
                                className="flex items-center justify-between gap-1.5 rounded-control px-2.5 py-2 text-xs font-medium text-corewave-graphite hover:bg-surface-muted transition-colors"
                              >
                                <span className="truncate">{item.label}</span>
                                <ArrowRight className="text-neutral-400 shrink-0 w-3.5 h-3.5" />
                              </LocalizedClientLink>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-card bg-corewave-navy p-4 text-white">
                        <p className="text-xs font-semibold text-corewave-cyan mb-1">
                          Australian B2B & Retail
                        </p>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          Sydney warehouse stock with AUD tax-inclusive GST
                          pricing and corporate approval quotes.
                        </p>
                      </div>
                    </div>
                  </div>
                </m.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <LocalizedClientLink
          href="/deals"
          className="inline-flex h-9 items-center rounded-control px-2.5 text-sm font-medium text-corewave-graphite hover:bg-surface-muted transition-colors duration-micro whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-blue"
        >
          Deals
        </LocalizedClientLink>

        <LocalizedClientLink
          href="/brands"
          className="inline-flex h-9 items-center rounded-control px-2.5 text-sm font-medium text-corewave-graphite hover:bg-surface-muted transition-colors duration-micro whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-blue"
        >
          All Brands &amp; Stores
        </LocalizedClientLink>

        <LocalizedClientLink
          href="/store"
          className="inline-flex h-9 items-center rounded-control px-2.5 text-sm font-medium text-corewave-graphite hover:bg-surface-muted transition-colors duration-micro whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-blue"
        >
          All Products
        </LocalizedClientLink>
      </nav>

      {/* Mobile slide-out drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <div className="fixed inset-0 z-50 small:hidden">
            <m.div
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsMobileOpen(false)}
              className="fixed inset-0 bg-corewave-graphite/50 backdrop-blur-sm"
            />
            <m.aside
              aria-label="Mobile navigation"
              variants={shouldReduceMotion ? undefined : mobileDrawerVariants}
              initial={shouldReduceMotion ? false : "hidden"}
              animate="visible"
              exit={shouldReduceMotion ? undefined : "exit"}
              className="fixed inset-y-0 left-0 w-[85vw] max-w-sm bg-white shadow-drawer border-r border-border-subtle flex flex-col z-50"
            >
              <div className="flex items-center justify-between px-4 h-[72px] border-b border-border-subtle">
                <span className="font-semibold text-sm text-corewave-graphite">
                  Browse Hardware
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-control hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-blue"
                >
                  <XMark />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-6">
                <div>
                  <p className="text-spec-label uppercase text-neutral-500 mb-2.5">
                    Trending &amp; Promos
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {QUICK_STRIP_LINKS.map((item) => (
                      <LocalizedClientLink
                        key={item.label}
                        href={item.href}
                        onClick={() => setIsMobileOpen(false)}
                        className="rounded-full border border-border-subtle bg-surface-subtle px-3 py-1 text-xs font-medium text-corewave-graphite hover:border-corewave-cyan"
                      >
                        {item.label}
                      </LocalizedClientLink>
                    ))}
                  </div>

                  <p className="text-spec-label uppercase text-neutral-500 mb-2.5">
                    Quick Links
                  </p>
                  <div className="flex flex-col gap-1">
                    {NAV_QUICK_LINKS.map((item) => (
                      <LocalizedClientLink
                        key={item.href}
                        href={item.href}
                        onClick={() => setIsMobileOpen(false)}
                        className="flex items-center justify-between rounded-control px-3 py-2.5 text-sm font-medium text-corewave-graphite hover:bg-surface-muted"
                      >
                        <span>{item.label}</span>
                        <ArrowRight className="text-neutral-400" />
                      </LocalizedClientLink>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-spec-label uppercase text-neutral-500 mb-2.5">
                    Categories ({mainCategories.length})
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {mainCategories.map((category) => (
                      <LocalizedClientLink
                        key={category.id}
                        href={`/categories/${category.handle}`}
                        onClick={() => setIsMobileOpen(false)}
                        className="flex items-center justify-between rounded-control border border-border-subtle bg-surface-subtle px-3 py-2 text-sm text-corewave-graphite hover:border-corewave-blue/40 hover:bg-corewave-blue-soft"
                      >
                        <span>{category.name}</span>
                        <ArrowRight className="text-neutral-400" />
                      </LocalizedClientLink>
                    ))}
                  </div>
                </div>
              </div>
            </m.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}

export default MegaMenu
