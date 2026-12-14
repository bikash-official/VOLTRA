"use client"

import {
  VT_EASE_EXPO,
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
          className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-white/15 bg-voltra-elevated text-white hover:border-voltra-cyan hover:text-voltra-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan transition-colors duration-micro"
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
              "inline-flex h-9 items-center gap-1.5 rounded-control px-3 text-sm font-medium transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan",
              isDesktopOpen
                ? "bg-voltra-cyan text-voltra-black font-semibold shadow-cyan-glow"
                : "text-slate-100 hover:bg-white/10 hover:text-voltra-cyan"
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
                  transition={{ duration: 0.16, ease: VT_EASE_EXPO }}
                  onClick={() => setIsDesktopOpen(false)}
                  className="fixed inset-x-0 top-[72px] bottom-0 bg-voltra-black/75 backdrop-blur-sm z-40"
                />
                <m.div
                  variants={shouldReduceMotion ? undefined : megaMenuVariants}
                  initial={shouldReduceMotion ? false : "hidden"}
                  animate="visible"
                  exit={shouldReduceMotion ? undefined : "exit"}
                  className="fixed inset-x-0 top-[72px] z-50 bg-voltra-dark text-white border-b border-voltra-cyan/30 shadow-header-sticky"
                >
                  <div className="content-container py-7 grid grid-cols-12 gap-8">
                    <div className="col-span-8">
                      <div className="flex items-center justify-between mb-4">
                        <p className="text-spec-label uppercase text-voltra-muted-dark">
                          Hardware Categories ({mainCategories.length})
                        </p>
                        <LocalizedClientLink
                          href="/store"
                          className="inline-flex items-center gap-1 text-xs font-medium text-voltra-cyan hover:text-voltra-cyan-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan rounded"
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
                                "group flex items-center justify-between rounded-control border px-3.5 py-2.5 text-sm font-medium transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan",
                                isSelected
                                  ? "border-voltra-cyan bg-voltra-cyan-soft-dark text-voltra-cyan shadow-[0_0_0_1px_rgba(0,229,255,0.45)]"
                                  : "border-white/10 bg-voltra-elevated text-slate-100 hover:border-voltra-cyan/50 hover:text-voltra-cyan"
                              )}
                            >
                              <span className="truncate">{category.name}</span>
                              <ArrowRight className="text-slate-400 group-hover:text-voltra-cyan transition-colors shrink-0" />
                            </LocalizedClientLink>
                          )
                        })}
                      </div>
                    </div>

                    <div className="col-span-4 border-l border-white/10 pl-7 flex flex-col justify-between">
                      <div>
                        <p className="text-spec-label uppercase text-voltra-muted-dark mb-3">
                          {activeCategory?.name || "Explore VOLTRA"}
                        </p>
                        {activeCategory?.description && (
                          <p className="text-xs text-slate-300 leading-relaxed mb-4">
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
                                className="text-sm text-slate-200 hover:text-voltra-cyan py-1 transition-colors"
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
                                className="flex items-center justify-between gap-1.5 rounded-control px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-voltra-cyan transition-colors"
                              >
                                <span className="truncate">{item.label}</span>
                                <ArrowRight className="text-slate-400 shrink-0 w-3.5 h-3.5" />
                              </LocalizedClientLink>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-card border border-voltra-cyan/35 bg-voltra-black p-4 text-white">
                        <p className="text-xs font-semibold text-voltra-cyan mb-1">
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
          prefetch={true}
          className="group relative inline-flex h-9 items-center rounded-control px-2.5 text-sm font-medium text-slate-200 hover:text-voltra-cyan transition-colors duration-micro whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
        >
          <span>Deals</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-2.5 right-2.5 h-0.5 origin-left scale-x-0 bg-voltra-cyan transition-transform duration-ui group-hover:scale-x-100 motion-reduce:transition-none"
          />
        </LocalizedClientLink>

        <LocalizedClientLink
          href="/brands"
          prefetch={true}
          className="group relative inline-flex h-9 items-center rounded-control px-2.5 text-sm font-medium text-slate-200 hover:text-voltra-cyan transition-colors duration-micro whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
        >
          <span>All Brands &amp; Stores</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-2.5 right-2.5 h-0.5 origin-left scale-x-0 bg-voltra-cyan transition-transform duration-ui group-hover:scale-x-100 motion-reduce:transition-none"
          />
        </LocalizedClientLink>

        <LocalizedClientLink
          href="/store"
          prefetch={true}
          className="group relative inline-flex h-9 items-center rounded-control px-2.5 text-sm font-medium text-slate-200 hover:text-voltra-cyan transition-colors duration-micro whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
        >
          <span>All Products</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-2.5 right-2.5 h-0.5 origin-left scale-x-0 bg-voltra-cyan transition-transform duration-ui group-hover:scale-x-100 motion-reduce:transition-none"
          />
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
              className="fixed inset-0 bg-voltra-dark/50 backdrop-blur-sm"
            />
            <m.aside
              aria-label="Mobile navigation"
              variants={shouldReduceMotion ? undefined : mobileDrawerVariants}
              initial={shouldReduceMotion ? false : "hidden"}
              animate="visible"
              exit={shouldReduceMotion ? undefined : "exit"}
              className="fixed inset-y-0 left-0 w-[85vw] max-w-sm bg-voltra-dark text-white shadow-drawer border-r border-voltra-cyan/25 flex flex-col z-50"
            >
              <div className="flex items-center justify-between px-4 h-[72px] border-b border-white/10">
                <span className="font-semibold text-sm text-white">
                  Browse Hardware
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-control text-slate-200 hover:bg-white/10 hover:text-voltra-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                >
                  <XMark />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-6">
                <div>
                  <p className="text-spec-label uppercase text-voltra-muted-dark mb-2.5">
                    Trending &amp; Promos
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {QUICK_STRIP_LINKS.map((item) => (
                      <LocalizedClientLink
                        key={item.label}
                        href={item.href}
                        onClick={() => setIsMobileOpen(false)}
                        className="rounded-full border border-white/15 bg-voltra-elevated px-3 py-1 text-xs font-medium text-slate-200 hover:border-voltra-cyan hover:text-voltra-cyan"
                      >
                        {item.label}
                      </LocalizedClientLink>
                    ))}
                  </div>

                  <p className="text-spec-label uppercase text-voltra-muted-dark mb-2.5">
                    Quick Links
                  </p>
                  <div className="flex flex-col gap-1">
                    {NAV_QUICK_LINKS.map((item) => (
                      <LocalizedClientLink
                        key={item.href}
                        href={item.href}
                        onClick={() => setIsMobileOpen(false)}
                        className="flex items-center justify-between rounded-control px-3 py-2.5 text-sm font-medium text-slate-100 hover:bg-white/10 hover:text-voltra-cyan"
                      >
                        <span>{item.label}</span>
                        <ArrowRight className="text-slate-400" />
                      </LocalizedClientLink>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-spec-label uppercase text-voltra-muted-dark mb-2.5">
                    Categories ({mainCategories.length})
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {mainCategories.map((category) => (
                      <LocalizedClientLink
                        key={category.id}
                        href={`/categories/${category.handle}`}
                        onClick={() => setIsMobileOpen(false)}
                        className="flex items-center justify-between rounded-control border border-white/10 bg-voltra-elevated px-3 py-2 text-sm text-slate-100 hover:border-voltra-cyan hover:bg-voltra-cyan-soft-dark hover:text-voltra-cyan"
                      >
                        <span>{category.name}</span>
                        <ArrowRight className="text-slate-400" />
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
