"use client"

import { VT_EASE_EXPO } from "@/lib/motion"
import { indexedCurrency, priceAttribute } from "@/lib/search-client"
import { convertToLocale } from "@/lib/util/money"
import { XMark } from "@medusajs/icons"
import type { CurrentRefinementsConnectorParamsItem } from "instantsearch.js/es/connectors/current-refinements/connectCurrentRefinements"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { useClearRefinements, useCurrentRefinements } from "react-instantsearch"

const OPTION_VALUES_ATTRIBUTE = "option_values"

const chipClassName =
  "inline-flex items-center gap-1.5 rounded-full border border-voltra-cyan-text/30 bg-voltra-cyan-soft px-3 py-1 text-xs font-medium text-voltra-dark hover:border-voltra-cyan-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"

const priceLabelFor = (
  item: CurrentRefinementsConnectorParamsItem | undefined,
  currencyCode: string
) => {
  if (!item) {
    return undefined
  }

  const indexed = indexedCurrency(currencyCode)
  const format = (amount: number) =>
    indexed ? convertToLocale({ amount, currency_code: indexed }) : `${amount}`

  const min = item.refinements.find((r) => r.operator === ">=")?.value
  const max = item.refinements.find((r) => r.operator === "<=")?.value

  if (typeof min === "number" && typeof max === "number") {
    return `Price ${format(min)} - ${format(max)}`
  }

  if (typeof max === "number") {
    return `Price up to ${format(max)}`
  }

  if (typeof min === "number") {
    return `Price from ${format(min)}`
  }

  return undefined
}

/**
 * The price chip clears both edges at once. Removing them one refinement at a
 * time would run a search per edge and leave a half-applied range on screen in
 * between.
 */
const PriceChip = ({
  label,
  attribute,
}: {
  label: string
  attribute: string
}) => {
  const { refine } = useClearRefinements({
    includedAttributes: [attribute],
  })

  return (
    <button
      type="button"
      onClick={refine}
      className={chipClassName}
      data-testid={`remove-refinement-${attribute}`}
    >
      {label}
      <XMark className="w-3 h-3" />
    </button>
  )
}

/**
 * Label for one value refinement. Option values arrive as `"Size:S"`, and the
 * on/off facet's own value reads as `"true"`.
 */
const toLabel = (attribute: string, label: string) => {
  if (attribute === OPTION_VALUES_ATTRIBUTE) {
    const separatorIndex = label.indexOf(":")
    return separatorIndex > 0 ? label.slice(separatorIndex + 1) : label
  }

  if (attribute.startsWith("on_sale_")) {
    return "On sale"
  }

  return label
}

/**
 * The applied filters, each removable on its own, plus a single control that
 * clears them all. Both read from the same refinement state the facets write
 * to, so removing one here re-runs the search rather than hiding hits.
 */
const AppliedRefinements = ({ currencyCode }: { currencyCode: string }) => {
  const { items } = useCurrentRefinements()
  const { canRefine, refine: clearAll } = useClearRefinements()
  const shouldReduceMotion = useReducedMotion()

  const priceAttributeName = priceAttribute("min_price", currencyCode)
  const priceItem = items.find((item) => item.attribute === priceAttributeName)
  const priceLabel = priceLabelFor(priceItem, currencyCode)

  if (!canRefine) {
    return null
  }

  return (
    <m.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: VT_EASE_EXPO }}
      className="flex flex-wrap items-center gap-2"
      data-testid="applied-refinements"
    >
      <span className="text-xs font-medium text-neutral-500">
        Active filters:
      </span>

      <AnimatePresence mode="popLayout">
        {priceLabel && (
          <m.div
            key="price-chip"
            layout={!shouldReduceMotion}
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.15, ease: VT_EASE_EXPO }}
          >
            <PriceChip label={priceLabel} attribute={priceAttributeName} />
          </m.div>
        )}

        {items
          .filter((item) => item.attribute !== priceAttributeName)
          .flatMap((item) =>
            item.refinements.map((refinement) => (
              <m.button
                key={`${item.attribute}-${refinement.label}`}
                layout={!shouldReduceMotion}
                initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={
                  shouldReduceMotion ? undefined : { opacity: 0, scale: 0.85 }
                }
                transition={{ duration: 0.15, ease: VT_EASE_EXPO }}
                type="button"
                onClick={() => item.refine(refinement)}
                className={chipClassName}
                data-testid={`remove-refinement-${item.attribute}`}
              >
                <span>{toLabel(item.attribute, refinement.label)}</span>
                <XMark className="h-3 w-3 text-voltra-cyan-text" />
              </m.button>
            ))
          )}
      </AnimatePresence>

      <button
        type="button"
        onClick={clearAll}
        className="text-xs font-medium text-neutral-600 underline hover:text-voltra-cyan-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
        data-testid="clear-refinements"
      >
        Clear all
      </button>
    </m.div>
  )
}

export default AppliedRefinements
