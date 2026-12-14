"use client"

import { PRODUCT_INDEX_NAME, priceAttribute } from "@/lib/search-client"
import { ChevronUpDown } from "@medusajs/icons"
import { useSortBy } from "react-instantsearch"

export const getSortItems = (currencyCode: string) => {
  const minPrice = priceAttribute("min_price", currencyCode)

  return [
    { value: PRODUCT_INDEX_NAME, label: "Relevance" },
    {
      value: `${PRODUCT_INDEX_NAME}/sort/created_at:desc`,
      label: "Newest Arrivals",
    },
    {
      value: `${PRODUCT_INDEX_NAME}/sort/${minPrice}:asc`,
      label: "Price: Low to High",
    },
    {
      value: `${PRODUCT_INDEX_NAME}/sort/${minPrice}:desc`,
      label: "Price: High to Low",
    },
  ]
}

const SortSelect = ({ currencyCode }: { currencyCode: string }) => {
  const { currentRefinement, options, refine } = useSortBy({
    items: getSortItems(currencyCode),
  })

  return (
    <label className="flex items-center gap-2 text-xs text-neutral-600">
      <span className="hidden mobile:inline">Sort:</span>
      <div className="relative">
        <select
          aria-label="Sort store products"
          className="h-9 appearance-none rounded-control border border-border-subtle bg-surface-subtle pl-3 pr-8 text-xs font-medium text-corewave-graphite hover:border-border-strong focus:border-corewave-blue focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          value={currentRefinement}
          onChange={(event) => refine(event.target.value)}
          data-testid="sort-by-container"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronUpDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500" />
      </div>
    </label>
  )
}

export default SortSelect
