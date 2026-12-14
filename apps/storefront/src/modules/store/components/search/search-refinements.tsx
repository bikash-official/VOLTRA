"use client"

import * as AccordionPrimitive from "@radix-ui/react-accordion"
import CheckboxFacet from "./checkbox-facet"
import OnSaleFacet, { ON_SALE_ATTRIBUTE } from "./on-sale-facet"
import OptionValuesFacet, {
  OPTION_VALUES_ATTRIBUTE,
} from "./option-values-facet"
import PriceRangeFacet, { PRICE_ATTRIBUTE } from "./price-range-facet"

const CATEGORY_ATTRIBUTE = "category"
const BRAND_ATTRIBUTE = "brand"
const LABELS_ATTRIBUTE = "labels"

export const SearchFacetAccordion = ({
  currencyCode,
}: {
  currencyCode: string
}) => (
  <div className="rounded-card border border-border-subtle bg-surface-page shadow-card-rest overflow-hidden">
    <div className="border-b border-border-subtle bg-surface-subtle px-4 py-3">
      <span className="font-mono text-xs font-semibold uppercase tracking-wider text-neutral-600">
        Filter Hardware
      </span>
    </div>

    <AccordionPrimitive.Root
      type="multiple"
      defaultValue={[
        PRICE_ATTRIBUTE,
        ON_SALE_ATTRIBUTE,
        CATEGORY_ATTRIBUTE,
        BRAND_ATTRIBUTE,
      ]}
      className="divide-y divide-border-subtle"
    >
      <PriceRangeFacet currencyCode={currencyCode} />
      <OnSaleFacet currencyCode={currencyCode} />
      <CheckboxFacet
        attribute={CATEGORY_ATTRIBUTE}
        title="Categories"
        skeletonCount={10}
        minHeightClass="min-h-[304px]"
      />
      <CheckboxFacet
        attribute={BRAND_ATTRIBUTE}
        title="Brand"
        skeletonCount={9}
        minHeightClass="min-h-[288px]"
      />
      <OptionValuesFacet />
      <CheckboxFacet
        attribute={LABELS_ATTRIBUTE}
        title="Labels"
        skeletonCount={5}
      />
    </AccordionPrimitive.Root>
  </div>
)

const SearchRefinements = ({ currencyCode }: { currencyCode: string }) => (
  <aside
    aria-label="Store product filters"
    className="hidden small:block w-[272px] large:w-[296px] shrink-0 [overflow-anchor:none] min-h-[2350px] large:min-h-[1750px]"
  >
    <SearchFacetAccordion currencyCode={currencyCode} />
  </aside>
)

export default SearchRefinements
