import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { toJsonLd } from "@/lib/util/product-structured-data"
import { ChevronRight } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"

interface ProductBreadcrumbProps {
  product: HttpTypes.StoreProduct
  origin: string
  countryCode: string
}

function collectCategoryTrail(
  category?: HttpTypes.StoreProductCategory | null
): HttpTypes.StoreProductCategory[] {
  const trail: HttpTypes.StoreProductCategory[] = []
  let current = category
  const seen = new Set<string>()

  while (current && !seen.has(current.id)) {
    seen.add(current.id)
    trail.unshift(current)
    current = current.parent_category
  }

  return trail
}

export function ProductBreadcrumb({
  product,
  origin,
  countryCode,
}: ProductBreadcrumbProps) {
  const categoryTrail = collectCategoryTrail(product.categories?.[0])

  const schemaItems = [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: `${origin}/${countryCode}`,
    },
    ...categoryTrail.map((cat, idx) => ({
      "@type": "ListItem",
      position: idx + 2,
      name: cat.name,
      item: `${origin}/${countryCode}/categories/${cat.handle}`,
    })),
    {
      "@type": "ListItem",
      position: categoryTrail.length + 2,
      name: product.title,
      item: `${origin}/${countryCode}/products/${product.handle}`,
    },
  ]

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: schemaItems,
  }

  return (
    <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs text-neutral-500">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(breadcrumbSchema) }}
      />

      <LocalizedClientLink
        href="/"
        className="hover:text-voltra-cyan-text transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        Home
      </LocalizedClientLink>

      {categoryTrail.length === 0 && (
        <>
          <ChevronRight className="text-neutral-400 shrink-0" aria-hidden="true" />
          <LocalizedClientLink
            href="/store"
            className="hover:text-voltra-cyan-text transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            Hardware
          </LocalizedClientLink>
        </>
      )}

      {categoryTrail.map((category) => (
        <span key={category.id} className="inline-flex items-center gap-1.5">
          <ChevronRight className="text-neutral-400 shrink-0" aria-hidden="true" />
          <LocalizedClientLink
            href={`/categories/${category.handle}`}
            className="hover:text-voltra-cyan-text transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {category.name}
          </LocalizedClientLink>
        </span>
      ))}

      <ChevronRight className="text-neutral-400 shrink-0" aria-hidden="true" />
      <span
        className="font-medium text-voltra-dark truncate max-w-[260px] tablet:max-w-md"
        aria-current="page"
      >
        {product.title}
      </span>
    </nav>
  )
}
