"use client"

import { indexedCurrency, tryPriceAttribute } from "@/lib/search-client"
import { convertToLocale } from "@/lib/util/money"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import Thumbnail from "@/modules/products/components/thumbnail"
import { Text, clx } from "@medusajs/ui"
import type { Hit as HitType } from "instantsearch.js"

/**
 * The price fields are per currency, e.g. `min_price_aud`, so they're read
 * through `tryPriceAttribute` rather than declared one by one.
 */
export type ProductHit = HitType<
  {
    title: string | null
    handle: string | null
    thumbnail: string | null
    brand?: string | null
    category?: string[] | null
    skus?: string[] | null
    mpns?: string[] | null
  } & Record<string, unknown>
>

const amount = (value: unknown) => (typeof value === "number" ? value : null)

export const hitPricing = (hit: ProductHit, currencyCode: string) => {
  const indexed = indexedCurrency(currencyCode)
  if (!indexed) {
    return {
      currency_code: null as string | null,
      min_price: null,
      max_price: null,
      original_price: null,
      on_sale: false,
      discount_percentage: 0,
    }
  }

  const minAttr = tryPriceAttribute("min_price", indexed)!
  const maxAttr = tryPriceAttribute("max_price", indexed)!
  const origAttr = tryPriceAttribute("original_price", indexed)!
  const saleAttr = tryPriceAttribute("on_sale", indexed)!

  const min_price = amount(hit[minAttr])
  const original_price = amount(hit[origAttr])
  const on_sale =
    hit[saleAttr] === true &&
    original_price !== null &&
    min_price !== null &&
    original_price > min_price

  return {
    currency_code: indexed,
    min_price,
    max_price: amount(hit[maxAttr]),
    original_price,
    on_sale,
    discount_percentage: on_sale
      ? Math.round(((original_price! - min_price!) / original_price!) * 100)
      : 0,
  }
}

type SearchHitProps = {
  hit: ProductHit
  currencyCode: string
  onNavigate?: () => void
  isActive?: boolean
  id?: string
}

const SearchHit = ({
  hit,
  currencyCode,
  onNavigate,
  isActive = false,
  id,
}: SearchHitProps) => {
  if (!hit.handle) {
    return null
  }

  const pricing = hitPricing(hit, currencyCode)
  const onSale = pricing.on_sale
  const primaryCategory = Array.isArray(hit.category) ? hit.category[0] : null
  const primarySku = Array.isArray(hit.skus) ? hit.skus[0] : null

  const format = (value: number) =>
    pricing.currency_code
      ? convertToLocale({ amount: value, currency_code: pricing.currency_code })
      : ""

  return (
    <li id={id} role="option" aria-selected={isActive}>
      <LocalizedClientLink
        href={`/products/${hit.handle}`}
        onClick={onNavigate}
        className={clx(
          "flex items-center justify-between gap-3 p-3 rounded-control border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan",
          isActive
            ? "border-voltra-cyan bg-voltra-cyan-soft-dark ring-1 ring-voltra-cyan"
            : "border-white/10 bg-voltra-card hover:border-voltra-cyan/50 hover:bg-voltra-elevated"
        )}
        data-testid="search-hit-link"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-14 h-14 shrink-0 rounded-control bg-voltra-black border border-white/10 overflow-hidden">
            <Thumbnail
              thumbnail={hit.thumbnail as string | null}
              size="square"
              type="preview"
              alt={hit.title || "Hardware product"}
            />
          </div>

          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {hit.brand && (
                <span className="text-[11px] font-medium text-voltra-muted-dark">
                  {hit.brand}
                </span>
              )}
              {primarySku && (
                <span className="font-mono text-[10px] text-voltra-muted-dark">
                  {primarySku}
                </span>
              )}
            </div>
            <Text
              className="text-sm font-semibold text-white line-clamp-1"
              data-testid="search-hit-title"
            >
              {hit.title}
            </Text>
            <div className="flex items-center gap-2 pt-0.5">
              <span className="inline-flex items-center rounded-full bg-voltra-cyan-soft-dark px-2 py-0.5 text-[10px] font-semibold text-status-stock-bright">
                View Live Stock
              </span>
              {primaryCategory && (
                <span className="text-[11px] text-voltra-muted-dark truncate">
                  {primaryCategory}
                </span>
              )}
            </div>
          </div>
        </div>

        {pricing.min_price !== null && (
          <div className="flex flex-col items-end shrink-0">
            <Text
              className={clx(
                "font-mono font-bold text-sm tabular-nums",
                onSale ? "text-voltra-cyan" : "text-white"
              )}
            >
              {format(pricing.min_price)}
            </Text>
            {onSale && (
              <Text className="font-mono line-through text-voltra-muted-dark text-[11px] tabular-nums">
                {format(pricing.original_price!)}
              </Text>
            )}
          </div>
        )}
      </LocalizedClientLink>
    </li>
  )
}

export default SearchHit
