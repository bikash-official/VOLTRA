import { listProducts } from "@/lib/data/products"
import { getRegion } from "@/lib/data/regions"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ArrowRight } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import ProductPreview from "../product-preview"

type RelatedProductsProps = {
  product: HttpTypes.StoreProduct
  countryCode: string
}

export default async function RelatedProducts({
  product,
  countryCode,
}: RelatedProductsProps) {
  const region = await getRegion(countryCode)

  if (!region) {
    return null
  }

  const queryParams: HttpTypes.FindParams &
    HttpTypes.StoreProductParams & {
      tag_id?: string[]
      collection_id?: string[]
      is_giftcard?: boolean
    } = {
    limit: 12,
    is_giftcard: false,
  }

  if (product.collection_id) {
    queryParams.collection_id = [product.collection_id]
  }
  if (product.tags?.length) {
    queryParams.tag_id = product.tags
      .map((t) => t.id)
      .filter(Boolean) as string[]
  }

  let related = await listProducts({
    queryParams,
    countryCode,
  }).then(({ response }) =>
    response.products.filter((p) => p.id !== product.id)
  )

  if (related.length < 4) {
    const fallbackParams: HttpTypes.FindParams &
      HttpTypes.StoreProductParams & {
        is_giftcard?: boolean
      } = { limit: 12, is_giftcard: false }

    const fallback = await listProducts({
      queryParams: fallbackParams,
      countryCode,
    }).then(({ response }) =>
      response.products.filter((p) => p.id !== product.id)
    )

    const seen = new Set(related.map((p) => p.id))
    for (const candidate of fallback) {
      if (!seen.has(candidate.id)) {
        seen.add(candidate.id)
        related.push(candidate)
      }
      if (related.length >= 8) break
    }
  } else {
    related = related.slice(0, 8)
  }

  if (!related.length) {
    return null
  }

  return (
    <section
      aria-label="Compatible accessories and hardware"
      className="flex flex-col gap-5 rounded-card border border-border-subtle bg-surface-page p-5 small:p-6 shadow-card-rest"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-corewave-blue">
            Build &amp; Expand
          </p>
          <h2 className="text-heading-md font-semibold text-corewave-graphite">
            Compatible Hardware &amp; Accessories
          </h2>
        </div>

        <LocalizedClientLink
          href="/store"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <span>Explore all</span>
          <ArrowRight />
        </LocalizedClientLink>
      </div>

      <ul className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1">
        {related.map((item) => (
          <li
            key={item.id}
            className="w-[250px] tablet:w-[272px] shrink-0 snap-start"
          >
            <ProductPreview region={region} product={item} />
          </li>
        ))}
      </ul>
    </section>
  )
}
