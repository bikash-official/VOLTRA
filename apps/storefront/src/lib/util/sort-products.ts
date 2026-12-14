import { HttpTypes } from "@medusajs/types"

export type SortOptions =
  | "created_at"
  | "price_asc"
  | "price_desc"
  | "title_asc"

interface MinPricedProduct extends HttpTypes.StoreProduct {
  _minPrice?: number
}

/**
 * Sorts store products cleanly on the server from real calculated prices,
 * creation timestamp, or product title.
 */
export function sortProducts(
  products: HttpTypes.StoreProduct[],
  sortBy: SortOptions
): HttpTypes.StoreProduct[] {
  const sortedProducts = [...products] as MinPricedProduct[]

  if (sortBy === "price_asc" || sortBy === "price_desc") {
    sortedProducts.forEach((product) => {
      const amounts = (product.variants ?? [])
        .map((variant) => variant?.calculated_price?.calculated_amount)
        .filter((amt): amt is number => typeof amt === "number")

      product._minPrice = amounts.length > 0 ? Math.min(...amounts) : Infinity
    })

    sortedProducts.sort((a, b) => {
      const diff = (a._minPrice ?? Infinity) - (b._minPrice ?? Infinity)
      return sortBy === "price_asc" ? diff : -diff
    })
  } else if (sortBy === "title_asc") {
    sortedProducts.sort((a, b) => a.title.localeCompare(b.title))
  } else {
    sortedProducts.sort((a, b) => {
      return (
        new Date(b.created_at ?? 0).getTime() -
        new Date(a.created_at ?? 0).getTime()
      )
    })
  }

  return sortedProducts
}
