import assert from "node:assert/strict"
import test from "node:test"
import {
  convertToLocale,
  getLocaleForCurrency,
  getTaxDisplayLabel,
} from "../util/money"
import {
  indexedCurrency,
  priceAttribute,
  SEARCH_PRICE_CURRENCIES,
  tryPriceAttribute,
} from "../search-currency"

test("AUD currency formatting uses en-AU locale", () => {
  assert.equal(getLocaleForCurrency("aud"), "en-AU")
  assert.equal(
    convertToLocale({ amount: 1299, currency_code: "aud" }),
    "$1,299.00"
  )
  assert.equal(
    convertToLocale({ amount: 12.5, currency_code: "AUD" }),
    "$12.50"
  )
})

test("Tax display label reflects tax-inclusive GST for AU/AUD and never hardcodes Excl. VAT", () => {
  assert.equal(
    getTaxDisplayLabel({ isTaxInclusive: true, currencyCode: "aud" }),
    "Incl. GST"
  )
  assert.equal(
    getTaxDisplayLabel({ isTaxInclusive: false, currencyCode: "aud" }),
    "Excl. GST"
  )
  assert.equal(
    getTaxDisplayLabel({ isTaxInclusive: true, currencyCode: "usd" }),
    "Incl. tax"
  )
  assert.equal(
    getTaxDisplayLabel({ isTaxInclusive: false, currencyCode: "usd" }),
    "Excl. tax"
  )
})

test("Search client supports AUD and never silently falls back to EUR", () => {
  assert.ok(SEARCH_PRICE_CURRENCIES.includes("aud"))
  assert.equal(indexedCurrency("AUD"), "aud")
  assert.equal(tryPriceAttribute("min_price", "aud"), "min_price_aud")
  assert.equal(priceAttribute("min_price", "aud"), "min_price_aud")

  assert.equal(indexedCurrency("jpy"), null)
  assert.equal(tryPriceAttribute("min_price", "jpy"), null)
  assert.throws(() => priceAttribute("min_price", "jpy"))
})
