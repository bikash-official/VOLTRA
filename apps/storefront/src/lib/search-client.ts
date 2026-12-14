import {
  createInstantSearchAdapter,
  type MedusaSdkLike,
} from "@medusajs/instantsearch-adapter"

import { sdk } from "@/lib/config"
import {
  SEARCH_PRICE_CURRENCIES,
  indexedCurrency,
  isIndexedCurrency,
  priceAttribute,
  tryPriceAttribute,
  type IndexedPriceCurrency,
  type PriceField,
} from "./search-currency"

export const PRODUCT_INDEX_NAME = "product"

export {
  SEARCH_PRICE_CURRENCIES,
  indexedCurrency,
  isIndexedCurrency,
  priceAttribute,
  tryPriceAttribute,
  type IndexedPriceCurrency,
  type PriceField,
}

export const { searchClient } = createInstantSearchAdapter({
  sdk: sdk as unknown as MedusaSdkLike,
  path: "/store/search",
  cacheSearchResultsForSeconds: 15,
  numericAttributes: SEARCH_PRICE_CURRENCIES.flatMap((currency) => [
    `min_price_${currency}`,
    `max_price_${currency}`,
  ]),
  additionalSearchParameters: {
    search_options: {
      count: "exact",
    },
  },
})
