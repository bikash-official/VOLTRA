"use client"

import type { PlpFacetSummary, PlpFilterState } from "@/lib/util/plp-filters"
import { convertToLocale } from "@/lib/util/money"
import { mobileDrawerVariants } from "@/lib/motion"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ChevronDown, XMark } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"
import * as AccordionPrimitive from "@radix-ui/react-accordion"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

export interface PlpFilterPanelProps {
  facets: PlpFacetSummary
  filters: PlpFilterState
  currencyCode: string
  categories?: HttpTypes.StoreProductCategory[]
  currentCategory?: HttpTypes.StoreProductCategory
}

function AccordionGroup({
  value,
  title,
  children,
}: {
  value: string
  title: string
  children: React.ReactNode
}) {
  return (
    <AccordionPrimitive.Item value={value} className="px-4 py-3.5">
      <AccordionPrimitive.Header>
        <AccordionPrimitive.Trigger className="group flex w-full items-center justify-between text-left rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
          <span className="text-sm font-semibold text-corewave-graphite">
            {title}
          </span>
          <ChevronDown className="text-neutral-500 transition-transform duration-ui group-data-[state=open]:rotate-180" />
        </AccordionPrimitive.Trigger>
      </AccordionPrimitive.Header>
      <AccordionPrimitive.Content className="overflow-hidden radix-state-closed:animate-accordion-close">
        <div className="pt-3">{children}</div>
      </AccordionPrimitive.Content>
    </AccordionPrimitive.Item>
  )
}

export function usePlpUrlUpdater() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const pushParams = (mutator: (params: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams.toString())
    next.delete("page")
    mutator(next)
    const qs = next.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  const toggleMultiParam = (key: string, value: string) => {
    pushParams((params) => {
      const existing = params
        .getAll(key)
        .flatMap((v) => v.split(","))
        .map((s) => s.trim())
        .filter(Boolean)
      const set = new Set(existing)
      if (set.has(value)) {
        set.delete(value)
      } else {
        set.add(value)
      }
      params.delete(key)
      for (const item of set) {
        params.append(key, item)
      }
    })
  }

  return { pushParams, toggleMultiParam }
}

function PriceRangeFields({
  initialMin,
  initialMax,
  minPlaceholder,
  maxPlaceholder,
  onApply,
}: {
  initialMin: string
  initialMax: string
  minPlaceholder: string
  maxPlaceholder: string
  onApply: (minVal: string, maxVal: string) => void
}) {
  const [minInput, setMinInput] = useState(initialMin)
  const [maxInput, setMaxInput] = useState(initialMax)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onApply(minInput, maxInput)
      }}
      className="flex flex-col gap-2.5"
    >
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-neutral-500">Min</span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder={minPlaceholder}
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            className="h-9 w-full rounded-control border border-border-subtle bg-surface-subtle px-2.5 font-mono text-xs text-corewave-graphite tabular-nums focus:border-corewave-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-border-focus/30"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-neutral-500">Max</span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder={maxPlaceholder}
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            className="h-9 w-full rounded-control border border-border-subtle bg-surface-subtle px-2.5 font-mono text-xs text-corewave-graphite tabular-nums focus:border-corewave-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-border-focus/30"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[
          { label: "Under $500", min: "", max: "500" },
          { label: "$500–$1,500", min: "500", max: "1500" },
          { label: "$1,500+", min: "1500", max: "" },
        ].map((preset) => {
          const isSelected =
            initialMin === preset.min && initialMax === preset.max
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => onApply(preset.min, preset.max)}
              className={clx(
                "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                isSelected
                  ? "border-corewave-blue bg-corewave-blue-soft text-corewave-blue"
                  : "border-border-subtle bg-surface-subtle text-neutral-600 hover:border-border-strong"
              )}
            >
              {preset.label}
            </button>
          )
        })}
      </div>

      <button
        type="submit"
        className="h-8 w-full rounded-control bg-corewave-graphite text-xs font-semibold text-white hover:bg-corewave-blue transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        Apply Price Range
      </button>
    </form>
  )
}

export function PlpFilterPanel({
  facets,
  filters,
  currencyCode,
  categories,
  currentCategory,
}: PlpFilterPanelProps) {
  const { pushParams, toggleMultiParam } = usePlpUrlUpdater()
  const initialMin = filters.minPrice !== null ? String(filters.minPrice) : ""
  const initialMax = filters.maxPrice !== null ? String(filters.maxPrice) : ""

  const applyPriceRange = (minVal: string, maxVal: string) => {
    pushParams((params) => {
      const cleanMin = minVal.trim()
      const cleanMax = maxVal.trim()
      if (cleanMin && Number(cleanMin) >= 0) {
        params.set("minPrice", cleanMin)
      } else {
        params.delete("minPrice")
      }
      if (cleanMax && Number(cleanMax) >= 0) {
        params.set("maxPrice", cleanMax)
      } else {
        params.delete("maxPrice")
      }
    })
  }

  const topCategories = (categories ?? []).filter((c) => !c.parent_category_id)
  const defaultOpen = [
    "price",
    "brand",
    "stock",
    ...(topCategories.length > 0 ? ["categories"] : []),
    ...facets.specGroups.slice(0, 2).map((s) => `spec-${s.title}`),
  ]

  return (
    <div className="rounded-card border border-border-subtle bg-surface-page shadow-card-rest overflow-hidden">
      <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3 bg-surface-subtle">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-neutral-600">
          Filter Hardware
        </span>
        {(filters.brands.length > 0 ||
          filters.minPrice !== null ||
          filters.maxPrice !== null ||
          filters.stock.length > 0 ||
          filters.specs.length > 0) && (
          <button
            type="button"
            onClick={() =>
              pushParams((params) => {
                params.delete("brand")
                params.delete("minPrice")
                params.delete("maxPrice")
                params.delete("stock")
                params.delete("spec")
              })
            }
            className="text-xs font-medium text-corewave-blue hover:text-corewave-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
          >
            Reset
          </button>
        )}
      </div>

      <AccordionPrimitive.Root
        type="multiple"
        defaultValue={defaultOpen}
        className="divide-y divide-border-subtle"
      >
        {/* Price Range (AUD) */}
        <AccordionGroup
          value="price"
          title={`Price (${currencyCode.toUpperCase()})`}
        >
          <PriceRangeFields
            key={`${initialMin}-${initialMax}`}
            initialMin={initialMin}
            initialMax={initialMax}
            minPlaceholder={
              facets.minAvailablePrice !== null
                ? String(facets.minAvailablePrice)
                : "0"
            }
            maxPlaceholder={
              facets.maxAvailablePrice !== null
                ? String(facets.maxAvailablePrice)
                : "Any"
            }
            onApply={applyPriceRange}
          />

          {facets.minAvailablePrice !== null &&
            facets.maxAvailablePrice !== null && (
              <p className="mt-2 text-[11px] text-neutral-500 tabular-nums">
                Range:{" "}
                {convertToLocale({
                  amount: facets.minAvailablePrice,
                  currency_code: currencyCode,
                })}{" "}
                –{" "}
                {convertToLocale({
                  amount: facets.maxAvailablePrice,
                  currency_code: currencyCode,
                })}
              </p>
            )}
        </AccordionGroup>

        {/* Brand */}
        {facets.brands.length > 0 && (
          <AccordionGroup value="brand" title="Brand">
            <div className="flex flex-col gap-2">
              {facets.brands.map((brandItem) => {
                const checked = filters.brands.includes(brandItem.value)
                return (
                  <label
                    key={brandItem.value}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded px-1 py-0.5 text-xs hover:bg-surface-subtle"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleMultiParam("brand", brandItem.value)
                        }
                        className="h-4 w-4 rounded border-border-strong text-corewave-blue focus:ring-2 focus:ring-border-focus"
                      />
                      <span className="truncate text-corewave-graphite">
                        {brandItem.label}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-neutral-400 tabular-nums shrink-0">
                      {brandItem.count}
                    </span>
                  </label>
                )
              })}
            </div>
          </AccordionGroup>
        )}

        {/* Availability */}
        <AccordionGroup value="stock" title="Availability">
          <div className="flex flex-col gap-2">
            {[
              {
                key: "in_stock" as const,
                label: "In Stock",
                count: facets.stockCounts.in_stock,
              },
              {
                key: "supplier" as const,
                label: "Low Stock / Supplier ETA",
                count: facets.stockCounts.supplier,
              },
            ].map((opt) => {
              const checked = filters.stock.includes(opt.key)
              return (
                <label
                  key={opt.key}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded px-1 py-0.5 text-xs hover:bg-surface-subtle"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMultiParam("stock", opt.key)}
                      className="h-4 w-4 rounded border-border-strong text-corewave-blue focus:ring-2 focus:ring-border-focus"
                    />
                    <span className="text-corewave-graphite">{opt.label}</span>
                  </span>
                  <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                    {opt.count}
                  </span>
                </label>
              )
            })}
          </div>
        </AccordionGroup>

        {/* Hardware Specs (derived from real Medusa options) */}
        {facets.specGroups.map((group) => (
          <AccordionGroup
            key={group.title}
            value={`spec-${group.title}`}
            title={group.title}
          >
            <div className="flex flex-col gap-2">
              {group.values.map((specItem) => {
                const checked = filters.specs.includes(specItem.value)
                return (
                  <label
                    key={specItem.value}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded px-1 py-0.5 text-xs hover:bg-surface-subtle"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleMultiParam("spec", specItem.value)
                        }
                        className="h-4 w-4 rounded border-border-strong text-corewave-blue focus:ring-2 focus:ring-border-focus"
                      />
                      <span className="truncate text-corewave-graphite">
                        {specItem.label}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-neutral-600 tabular-nums shrink-0">
                      {specItem.count}
                    </span>
                  </label>
                )
              })}
            </div>
          </AccordionGroup>
        ))}

        {/* Categories Navigation */}
        {topCategories.length > 0 && (
          <AccordionGroup value="categories" title="Categories">
            <ul className="flex flex-col gap-1">
              {topCategories.map((cat) => {
                const isActive = currentCategory?.id === cat.id
                return (
                  <li key={cat.id}>
                    <LocalizedClientLink
                      href={`/categories/${cat.handle}`}
                      className={clx(
                        "flex items-center justify-between rounded-control px-2.5 py-1.5 text-xs font-medium transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                        isActive
                          ? "bg-corewave-blue-soft text-corewave-blue"
                          : "text-neutral-700 hover:bg-surface-muted hover:text-corewave-graphite"
                      )}
                    >
                      <span className="truncate">{cat.name}</span>
                    </LocalizedClientLink>
                  </li>
                )
              })}
            </ul>
          </AccordionGroup>
        )}
      </AccordionPrimitive.Root>
    </div>
  )
}

export function PlpFilterSidebar(props: PlpFilterPanelProps) {
  return (
    <aside
      aria-label="Product filters"
      className="hidden small:block w-[272px] large:w-[296px] shrink-0"
    >
      <PlpFilterPanel {...props} />
    </aside>
  )
}

export function PlpMobileFilterDrawer({
  isOpen,
  onClose,
  children,
}: {
  isOpen: boolean
  onClose: () => void
  children: React.ReactNode
}) {
  const shouldReduceMotion = useReducedMotion()

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 small:hidden">
          <m.div
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-corewave-graphite/50 backdrop-blur-sm"
          />
          <m.aside
            aria-label="Mobile product filters"
            variants={shouldReduceMotion ? undefined : mobileDrawerVariants}
            initial={shouldReduceMotion ? false : "hidden"}
            animate="visible"
            exit={shouldReduceMotion ? undefined : "exit"}
            className="fixed inset-y-0 left-0 z-50 flex w-[88vw] max-w-sm flex-col bg-surface-page shadow-drawer"
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3.5">
              <span className="text-sm font-semibold text-corewave-graphite">
                Filters &amp; Categories
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close filters"
                className="inline-flex h-8 w-8 items-center justify-center rounded-control hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <XMark />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">{children}</div>
            <div className="border-t border-border-subtle bg-white p-3">
              <button
                type="button"
                onClick={onClose}
                className="h-10 w-full rounded-control bg-corewave-blue text-sm font-semibold text-white hover:bg-corewave-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                View Results
              </button>
            </div>
          </m.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
