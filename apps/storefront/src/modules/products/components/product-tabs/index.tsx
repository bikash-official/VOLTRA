"use client"

import { CW_EASE_OUT } from "@/lib/motion"
import ProductQaTab from "@/modules/products/components/product-qa"
import ProductReviewsTab from "@/modules/products/components/product-reviews"
import { ChevronDown } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { clx, Text } from "@medusajs/ui"
import * as AccordionPrimitive from "@radix-ui/react-accordion"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { useMemo, useState } from "react"
import Markdown from "react-markdown"

type ProductTabsProps = {
  product: HttpTypes.StoreProduct
}

type TabKey = "specifications" | "description" | "reviews" | "qa"

const METADATA_SKIP_KEYS = new Set(["is_test_product"])

const METADATA_LABEL_MAP: Record<string, string> = {
  brand: "Brand",
  mpn: "Manufacturer Part Number (MPN)",
  warranty: "Warranty Coverage",
  condition: "Condition",
  tax_classification: "Tax Classification",
}

function formatMetadataLabel(key: string): string {
  if (METADATA_LABEL_MAP[key]) {
    return METADATA_LABEL_MAP[key]
  }
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

const SpecificationsContent = ({ product }: ProductTabsProps) => {
  const rows = useMemo(() => {
    const items: { label: string; value: string }[] = []

    const skus = (product.variants ?? [])
      .map((v) => v.sku)
      .filter((s): s is string => Boolean(s))
    if (skus.length > 0) {
      items.push({ label: "SKU(s)", value: skus.join(", ") })
    }

    if (product.categories?.length) {
      items.push({
        label: "Category",
        value: product.categories.map((c) => c.name).join(" / "),
      })
    }

    if (product.metadata) {
      for (const [key, rawVal] of Object.entries(product.metadata)) {
        if (METADATA_SKIP_KEYS.has(key) || rawVal == null || rawVal === "") {
          continue
        }
        items.push({
          label: formatMetadataLabel(key),
          value: String(rawVal),
        })
      }
    }

    for (const opt of product.options ?? []) {
      if (!opt.title || opt.title === "Default option") continue
      const vals = (opt.values ?? [])
        .map((v) => v.value)
        .filter((v): v is string => Boolean(v))
      if (vals.length > 0) {
        items.push({ label: opt.title, value: vals.join(" | ") })
      }
    }

    if (product.weight) {
      items.push({ label: "Weight", value: `${product.weight} g` })
    }

    if (product.height || product.width || product.length) {
      items.push({
        label: "Dimensions (H × W × L)",
        value: `${product.height ?? "-"}mm × ${product.width ?? "-"}mm × ${product.length ?? "-"}mm`,
      })
    }

    if (product.origin_country) {
      items.push({
        label: "Country of Origin",
        value: product.origin_country.toUpperCase(),
      })
    }

    return items
  }, [product])

  if (rows.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        No technical specifications have been attached to this item yet.
      </p>
    )
  }

  return (
    <div className="overflow-hidden rounded-control border border-border-subtle">
      <table className="w-full text-left text-sm">
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.label}
              className="odd:bg-surface-subtle even:bg-white border-b border-border-subtle last:border-b-0"
            >
              <th
                scope="row"
                className="w-1/3 small:w-1/4 px-4 py-3 font-medium text-neutral-600 align-top"
              >
                {row.label}
              </th>
              <td className="px-4 py-3 font-mono text-xs small:text-sm text-corewave-graphite break-words">
                {row.value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const DescriptionContent = ({ product }: ProductTabsProps) => {
  return (
    <div className="max-w-3xl text-sm small:text-base text-neutral-700 leading-relaxed space-y-3">
      {product.subtitle && (
        <p className="font-medium text-corewave-graphite">{product.subtitle}</p>
      )}
      <Markdown
        components={{
          p: ({ children }) => (
            <Text className="text-neutral-700 leading-relaxed mb-3">
              {children}
            </Text>
          ),
          h2: ({ children }) => (
            <h2 className="text-lg font-semibold text-corewave-graphite mt-5 mb-2">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-base font-semibold text-corewave-graphite mt-4 mb-1.5">
              {children}
            </h3>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-700">
              {children}
            </ul>
          ),
        }}
      >
        {product.description ? product.description : "No product description provided."}
      </Markdown>
    </div>
  )
}

const ProductTabs = ({ product }: ProductTabsProps) => {
  const [activeTab, setActiveTab] = useState<TabKey>("specifications")
  const shouldReduceMotion = useReducedMotion()

  const tabs: { key: TabKey; label: string; content: React.ReactNode }[] = [
    {
      key: "specifications",
      label: "Specifications",
      content: <SpecificationsContent product={product} />,
    },
    {
      key: "description",
      label: "Description",
      content: <DescriptionContent product={product} />,
    },
    {
      key: "reviews",
      label: "Customer Reviews",
      content: <ProductReviewsTab productId={product.id} />,
    },
    {
      key: "qa",
      label: "Product Q&A",
      content: <ProductQaTab productId={product.id} />,
    },
  ]

  const currentTab = tabs.find((t) => t.key === activeTab) ?? tabs[0]

  return (
    <div className="w-full rounded-card border border-border-subtle bg-surface-page shadow-card-rest overflow-hidden">
      {/* Desktop Tabs */}
      <div className="hidden small:block">
        <div
          role="tablist"
          aria-label="Product details"
          className="flex items-center gap-1 border-b border-border-subtle bg-surface-subtle px-6 pt-3"
        >
          {tabs.map((tab) => {
            const isSelected = tab.key === activeTab
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                id={`tab-${tab.key}`}
                aria-selected={isSelected}
                aria-controls={`panel-${tab.key}`}
                onClick={() => setActiveTab(tab.key)}
                className={clx(
                  "relative px-4 py-3 text-sm font-semibold transition-colors duration-micro rounded-t-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                  isSelected
                    ? "text-corewave-blue"
                    : "text-neutral-600 hover:text-corewave-graphite"
                )}
              >
                <span>{tab.label}</span>
                {isSelected && (
                  <m.span
                    layoutId={shouldReduceMotion ? undefined : "pdp-tab-indicator"}
                    transition={{ duration: 0.22, ease: CW_EASE_OUT }}
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-corewave-blue"
                  />
                )}
              </button>
            )
          })}
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={currentTab.key}
              role="tabpanel"
              id={`panel-${currentTab.key}`}
              aria-labelledby={`tab-${currentTab.key}`}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: CW_EASE_OUT }}
            >
              {currentTab.content}
            </m.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile Full-Width Accordions */}
      <div className="small:hidden">
        <AccordionPrimitive.Root
          type="multiple"
          defaultValue={["specifications"]}
          className="divide-y divide-border-subtle"
        >
          {tabs.map((tab) => (
            <AccordionPrimitive.Item key={tab.key} value={tab.key}>
              <AccordionPrimitive.Header asChild>
                <h2>
                  <AccordionPrimitive.Trigger className="group flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-corewave-graphite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
                    <span>{tab.label}</span>
                    <ChevronDown className="text-neutral-500 transition-transform duration-ui group-data-[state=open]:rotate-180" />
                  </AccordionPrimitive.Trigger>
                </h2>
              </AccordionPrimitive.Header>
              <AccordionPrimitive.Content className="overflow-hidden radix-state-closed:animate-accordion-close radix-state-open:animate-accordion-open">
                <div className="px-5 pb-5">{tab.content}</div>
              </AccordionPrimitive.Content>
            </AccordionPrimitive.Item>
          ))}
        </AccordionPrimitive.Root>
      </div>
    </div>
  )
}

export default ProductTabs
