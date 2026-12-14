"use client"

import { type StoreComparableAttribute } from "@/lib/data/phase-10-4e"
import { getProductPrice } from "@/lib/util/get-product-price"
import { getTaxDisplayLabel } from "@/lib/util/money"
import { HOME_MEDIA } from "@/lib/util/home-media"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"
import PlaceholderImage from "@/modules/common/icons/placeholder-image"
import { ArrowRight, Plus, XMark } from "@medusajs/icons"
import type { HttpTypes } from "@medusajs/types"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useMemo } from "react"

export default function CompareClient({
  countryCode,
  selectedProducts,
  suggestedProducts,
  region,
  comparisonAttributes = [],
}: {
  countryCode: string
  selectedProducts: HttpTypes.StoreProduct[]
  suggestedProducts: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion | null
  comparisonAttributes?: StoreComparableAttribute[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const handles = useMemo(
    () => selectedProducts.map((p) => p.handle).filter(Boolean),
    [selectedProducts]
  )

  const updateCompareQuery = (nextHandles: string[]) => {
    const params = new URLSearchParams(searchParams?.toString() ?? "")
    if (nextHandles.length === 0) {
      params.delete("compare")
    } else {
      params.set("compare", nextHandles.slice(0, 4).join(","))
    }
    const qs = params.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname)
  }

  const removeHandle = (handle: string) => {
    updateCompareQuery(handles.filter((h) => h !== handle))
  }

  const addHandle = (handle: string) => {
    if (handles.includes(handle) || handles.length >= 4) return
    updateCompareQuery([...handles, handle])
  }

  const adminAttributeRows = useMemo(() => {
    if (!comparisonAttributes || comparisonAttributes.length === 0) return []
    const catIds = new Set<string>()
    const catHandles = new Set<string>()
    for (const p of selectedProducts) {
      for (const c of (p as any).categories ?? []) {
        if (c?.id) catIds.add(c.id)
        if (c?.handle) catHandles.add(String(c.handle).toLowerCase())
      }
    }

    const enabled = comparisonAttributes.filter((a) => a.enabled)
    const scoped = enabled.filter((a) => {
      if (!a.category_id && !a.category_handle) return true
      if (a.category_id && catIds.has(a.category_id)) return true
      if (a.category_handle && catHandles.has(a.category_handle.toLowerCase())) {
        return true
      }
      return false
    })

    const deduped: StoreComparableAttribute[] = []
    const seen = new Set<string>()
    const prioritized = [...scoped].sort((a, b) => {
      const aSpec = a.category_id || a.category_handle ? 0 : 1
      const bSpec = b.category_id || b.category_handle ? 0 : 1
      if (aSpec !== bSpec) return aSpec - bSpec
      return a.sort_order - b.sort_order
    })
    for (const attr of prioritized) {
      const k = `${attr.source_field}:${attr.label}`.toLowerCase()
      if (!seen.has(k)) {
        seen.add(k)
        deduped.push(attr)
      }
    }
    deduped.sort((a, b) => a.sort_order - b.sort_order || a.label.localeCompare(b.label))

    return deduped.map((attr) => ({
      attr,
      values: selectedProducts.map((p) => {
        let raw: unknown = p as unknown
        for (const seg of attr.source_field.split(".").filter(Boolean)) {
          if (raw && typeof raw === "object") {
            raw = (raw as Record<string, unknown>)[seg]
          } else {
            raw = undefined
          }
        }
        if (
          (raw === undefined || raw === null || raw === "") &&
          attr.source_field.startsWith("metadata.")
        ) {
          const mk = attr.source_field.slice("metadata.".length)
          raw = (p.variants?.[0]?.metadata as Record<string, unknown> | undefined)?.[mk]
        }
        if (raw === undefined || raw === null || raw === "") return "—"
        const s = typeof raw === "boolean" ? (raw ? "Yes" : "No") : String(raw).trim()
        if (!s) return "—"
        if (attr.unit && !s.toLowerCase().includes(attr.unit.toLowerCase())) {
          return `${s} ${attr.unit}`
        }
        return s
      }),
    }))
  }, [comparisonAttributes, selectedProducts])

  const metadataKeys = useMemo(() => {
    const keys = new Set<string>()
    for (const product of selectedProducts) {
      const md = product.metadata ?? {}
      for (const [key, val] of Object.entries(md)) {
        if (
          val !== null &&
          val !== undefined &&
          typeof val !== "object" &&
          String(val).trim() !== ""
        ) {
          keys.add(key)
        }
      }
    }
    return Array.from(keys).sort()
  }, [selectedProducts])

  if (selectedProducts.length === 0) {
    return (
      <div className="flex flex-col gap-8" data-testid="compare-empty">
        <div className="rounded-card border border-border-subtle bg-surface-page p-10 text-center flex flex-col items-center gap-4">
          <h2 className="text-lg font-bold text-corewave-graphite">
            No products selected for comparison
          </h2>
          <p className="text-sm text-text-secondary max-w-md">
            Compare up to 4 CoreWave hardware products side by side — socket,
            capacity, pricing, stock availability, and specifications.
          </p>
          <LocalizedClientLink
            href="/store"
            className="inline-flex items-center gap-2 rounded-control bg-corewave-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-corewave-blue-hover transition-colors"
          >
            <span>Browse Hardware Catalogue</span>
            <ArrowRight className="w-4 h-4" />
          </LocalizedClientLink>
        </div>

        {suggestedProducts.length > 0 && (
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-bold text-corewave-graphite">
              Quick-start comparison with stocked hardware
            </h3>
            <div className="grid grid-cols-1 tablet:grid-cols-2 small:grid-cols-4 gap-3">
              {suggestedProducts.slice(0, 4).map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addHandle(product.handle)}
                  className="flex items-center justify-between gap-2 rounded-card border border-border-subtle bg-surface-page p-3 text-left hover:border-corewave-cyan transition-colors"
                >
                  <span className="text-xs font-semibold text-corewave-graphite line-clamp-2">
                    {product.title}
                  </span>
                  <Plus className="w-4 h-4 text-corewave-blue shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6" data-testid="compare-table-wrapper">
      <div className="overflow-x-auto rounded-card border border-border-subtle bg-surface-page shadow-card">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border-subtle bg-surface-subtle">
              <th className="w-48 p-4 font-semibold uppercase tracking-wider text-text-muted align-top">
                Specification
              </th>
              {selectedProducts.map((product) => {
                const { cheapestPrice } = getProductPrice({ product })
                const taxLabel = getTaxDisplayLabel({
                  isTaxInclusive: cheapestPrice?.is_tax_inclusive,
                  currencyCode:
                    cheapestPrice?.currency_code ?? region?.currency_code,
                  countryCode,
                })
                return (
                  <th
                    key={product.id}
                    className="p-4 align-top border-l border-border-subtle min-w-[180px]"
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <LocalizedClientLink
                          href={`/products/${product.handle}`}
                          className="text-sm font-bold text-corewave-graphite hover:text-corewave-blue transition-colors line-clamp-2"
                        >
                          {product.title}
                        </LocalizedClientLink>
                        <button
                          type="button"
                          onClick={() => removeHandle(product.handle)}
                          aria-label={`Remove ${product.title} from comparison`}
                          className="rounded p-1 text-text-muted hover:bg-surface-page hover:text-rose-600 transition-colors"
                        >
                          <XMark className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="relative h-28 w-full overflow-hidden rounded-control bg-surface-page border border-border-subtle">
                        <SafeImage
                          src={product.thumbnail || HOME_MEDIA.bannerCoreFest.url}
                          alt={product.title}
                          fill
                          sizes="220px"
                          className="object-contain p-2"
                          fallback={
                            <div className="flex h-full w-full items-center justify-center">
                              <PlaceholderImage size={24} />
                            </div>
                          }
                        />
                      </div>

                      <div className="flex items-baseline gap-1.5">
                        <span className="font-mono text-base font-bold tabular-nums text-corewave-graphite">
                          {cheapestPrice?.calculated_price ?? "POA"}
                        </span>
                        {taxLabel && (
                          <span className="text-[10px] text-text-muted">
                            {taxLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>

          <tbody>
            <tr className="border-b border-border-subtle bg-surface-page">
              <td className="p-3.5 font-semibold text-corewave-graphite">
                Brand
              </td>
              {selectedProducts.map((product) => (
                <td
                  key={product.id}
                  className="p-3.5 font-mono text-text-secondary border-l border-border-subtle"
                >
                  {typeof product.metadata?.brand === "string"
                    ? product.metadata.brand
                    : "CoreWave"}
                </td>
              ))}
            </tr>

            <tr className="border-b border-border-subtle bg-surface-subtle">
              <td className="p-3.5 font-semibold text-corewave-graphite">
                SKU / Variants
              </td>
              {selectedProducts.map((product) => (
                <td
                  key={product.id}
                  className="p-3.5 font-mono text-text-secondary border-l border-border-subtle"
                >
                  {product.variants?.[0]?.sku ||
                    `${product.variants?.length ?? 1} variant(s)`}
                </td>
              ))}
            </tr>

            <tr className="border-b border-border-subtle bg-surface-page">
              <td className="p-3.5 font-semibold text-corewave-graphite">
                Stock Availability
              </td>
              {selectedProducts.map((product) => {
                const inStock = (product.variants ?? []).some(
                  (v: any) =>
                    v?.manage_inventory === false ||
                    v?.allow_backorder === true ||
                    (v?.inventory_quantity ?? 0) > 0
                )
                return (
                  <td
                    key={product.id}
                    className="p-3.5 border-l border-border-subtle"
                  >
                    <span
                      className={`inline-flex rounded-pill px-2 py-0.5 text-[11px] font-semibold ${
                        inStock
                          ? "bg-status-stock-bg text-status-stock"
                          : "bg-status-oos-bg text-status-oos"
                      }`}
                    >
                      {inStock ? "In Stock · Sydney" : "Check Availability"}
                    </span>
                  </td>
                )
              })}
            </tr>

            {adminAttributeRows.length > 0
              ? adminAttributeRows.map((row, idx) => (
                  <tr
                    key={row.attr.id}
                    data-testid={`compare-attr-row-${row.attr.source_field}`}
                    className={`border-b border-border-subtle ${
                      idx % 2 === 0 ? "bg-surface-subtle" : "bg-surface-page"
                    }`}
                  >
                    <td className="p-3.5 font-semibold text-corewave-graphite">
                      {row.attr.label}
                    </td>
                    {row.values.map((val, vIdx) => (
                      <td
                        key={`${row.attr.id}-${selectedProducts[vIdx]?.id ?? vIdx}`}
                        className="p-3.5 font-mono text-text-secondary border-l border-border-subtle"
                      >
                        {val}
                      </td>
                    ))}
                  </tr>
                ))
              : metadataKeys.map((key, idx) => (
                  <tr
                    key={key}
                    className={`border-b border-border-subtle ${
                      idx % 2 === 0 ? "bg-surface-subtle" : "bg-surface-page"
                    }`}
                  >
                    <td className="p-3.5 font-semibold capitalize text-corewave-graphite">
                      {key.replace(/_/g, " ")}
                    </td>
                    {selectedProducts.map((product) => (
                      <td
                        key={product.id}
                        className="p-3.5 font-mono text-text-secondary border-l border-border-subtle"
                      >
                        {product.metadata?.[key] !== undefined
                          ? String(product.metadata[key])
                          : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {handles.length < 4 && suggestedProducts.length > 0 && (
        <div className="rounded-card border border-border-subtle bg-surface-page p-4 flex flex-col gap-3">
          <span className="text-xs font-bold text-corewave-graphite">
            Add another component to compare ({handles.length}/4 selected)
          </span>
          <div className="flex flex-wrap gap-2">
            {suggestedProducts
              .filter((p) => !handles.includes(p.handle))
              .slice(0, 6)
              .map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addHandle(product.handle)}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-border-subtle bg-surface-subtle px-3 py-1.5 text-xs font-medium text-corewave-graphite hover:border-corewave-cyan transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-corewave-blue" />
                  <span className="truncate max-w-[200px]">{product.title}</span>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
