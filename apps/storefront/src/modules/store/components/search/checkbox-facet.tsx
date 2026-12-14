"use client"

import useSearchSettled from "@/lib/hooks/use-search-settled"
import CheckboxWithLabel from "@/modules/common/components/checkbox"
import { Text } from "@medusajs/ui"
import { useRefinementList } from "react-instantsearch"

import FacetSection from "./facet-section"

type CheckboxFacetProps = {
  attribute: string
  title: string
  limit?: number
  showMoreLimit?: number
  skeletonCount?: number
  minHeightClass?: string
}

const CheckboxFacet = ({
  attribute,
  title,
  limit = 8,
  showMoreLimit = 30,
  skeletonCount = 8,
  minHeightClass,
}: CheckboxFacetProps) => {
  const { isSettled } = useSearchSettled()
  const { items, refine, canToggleShowMore, isShowingMore, toggleShowMore } =
    useRefinementList({
      attribute,
      limit,
      showMore: true,
      showMoreLimit,
      sortBy: ["count:desc", "name:asc"],
    })

  return (
    <FacetSection value={attribute} title={title}>
      <div className={minHeightClass}>
        {!isSettled && items.length === 0 ? (
        <div className="flex flex-col gap-y-2 py-0.5" aria-hidden="true">
          {Array.from({ length: skeletonCount }).map((_, row) => (
            <div key={row} className="flex items-center justify-between gap-2">
              <div className="h-4 w-32 rounded bg-surface-muted animate-pulse" />
              <div className="h-3.5 w-5 rounded bg-surface-muted animate-pulse" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Text className="text-xs text-neutral-500">
          No values for the current results.
        </Text>
      ) : (
        <div className="flex flex-col gap-y-2">
          {items.map((item) => (
            <div
              key={item.value}
              className="flex items-center justify-between gap-x-2"
            >
              <CheckboxWithLabel
                label={item.label}
                checked={item.isRefined}
                onChange={() => refine(item.value)}
                data-testid={`facet-${attribute}-${item.value}`}
              />
              <Text className="text-xs text-neutral-500 tabular-nums">
                {item.count}
              </Text>
            </div>
          ))}

          {canToggleShowMore && (
            <button
              type="button"
              onClick={toggleShowMore}
              className="self-start text-xs text-neutral-600 underline hover:text-neutral-900"
            >
              {isShowingMore ? "Show less" : "Show more"}
            </button>
          )}
        </div>
      )}
      </div>
    </FacetSection>
  )
}

export default CheckboxFacet
