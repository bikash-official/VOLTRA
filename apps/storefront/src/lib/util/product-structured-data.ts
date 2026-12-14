import { HttpTypes } from "@medusajs/types"
import { isVariantInStock } from "./inventory"
import {
  buildReturnPolicy,
  buildShippingDetails,
  getRegionPolicies,
} from "./store-policies"

const STORE_NAME = "CoreWave Commerce"

const SCHEMA_IN_STOCK = "https://schema.org/InStock"
const SCHEMA_OUT_OF_STOCK = "https://schema.org/OutOfStock"

export interface StructuredReviewSnippet {
  id: string
  author_name: string
  rating: number
  title: string
  body: string
  created_at?: string
}

export interface StructuredReviewAggregate {
  count: number
  average_rating: number | null
  reviews: StructuredReviewSnippet[]
}

export const getPricedVariants = (product: HttpTypes.StoreProduct) =>
  (product.variants ?? []).filter(
    (variant) => variant.calculated_price?.calculated_amount != null
  )

export const buildOrganizationStructuredData = ({
  origin,
  returnPolicies = [],
}: {
  origin: string
  returnPolicies?: Record<string, unknown>[]
}) => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${origin}/#organization`,
  name: STORE_NAME,
  url: origin,
  logo: {
    "@type": "ImageObject",
    url: `${origin}/icon-512.png`,
    width: 512,
    height: 512,
  },
  description:
    "Australian computer hardware retailer, Custom PC Builder, 6-point Sydney workshop QC assembly, and corporate B2B IT procurement.",
  areaServed: {
    "@type": "Country",
    name: "Australia",
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Lidcombe",
    addressRegion: "NSW",
    postalCode: "2141",
    addressCountry: "AU",
  },
  contactPoint: [
    {
      "@type": "ContactPoint",
      contactType: "customer service",
      areaServed: "AU",
      availableLanguage: ["en-AU"],
      url: `${origin}/au/contact`,
    },
    {
      "@type": "ContactPoint",
      contactType: "sales",
      areaServed: "AU",
      availableLanguage: ["en-AU"],
      url: `${origin}/au/business`,
    },
  ],
  ...(returnPolicies.length
    ? { hasMerchantReturnPolicy: returnPolicies }
    : {}),
})

export const buildBreadcrumbStructuredData = (
  items: Array<{ name: string; url: string }>
) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, idx) => ({
    "@type": "ListItem",
    position: idx + 1,
    name: item.name,
    item: item.url,
  })),
})

export const buildFaqStructuredData = (
  items: Array<{ question: string; answer: string }>
) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((entry) => ({
    "@type": "Question",
    name: entry.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: entry.answer,
    },
  })),
})

export const buildProductStructuredData = ({
  product,
  region,
  countryCode,
  productUrl,
  approvedReviews,
}: {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
  productUrl: string
  approvedReviews?: StructuredReviewAggregate | null
}) => {
  const currency = region.currency_code.toUpperCase()
  const images = (product.images ?? [])
    .map((image) => image.url)
    .filter(Boolean)
  if (!images.length && product.thumbnail) {
    images.push(product.thumbnail)
  }
  const description = product.description || product.title
  const brandLabel =
    typeof product.metadata?.brand === "string" && product.metadata.brand.trim()
      ? product.metadata.brand.trim()
      : STORE_NAME
  const brand = { "@type": "Brand", name: brandLabel }
  const mpn =
    typeof product.metadata?.mpn === "string" && product.metadata.mpn.trim()
      ? product.metadata.mpn.trim()
      : undefined
  const categoryName = product.categories?.[0]?.name || undefined
  const policies = getRegionPolicies(region)
  const optionTitles = new Map(
    (product.options ?? []).map((option) => [option.id, option.title])
  )

  // Only emit aggregateRating & Review snippets when real approved reviews exist
  const hasRealReviews =
    Boolean(approvedReviews) &&
    (approvedReviews?.count ?? 0) > 0 &&
    typeof approvedReviews?.average_rating === "number"

  const reviewFields = hasRealReviews
    ? {
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: Number(approvedReviews!.average_rating!.toFixed(2)),
          reviewCount: approvedReviews!.count,
          bestRating: 5,
          worstRating: 1,
        },
        review: approvedReviews!.reviews.slice(0, 5).map((r) => ({
          "@type": "Review",
          name: r.title,
          reviewBody: r.body,
          ...(r.created_at
            ? { datePublished: new Date(r.created_at).toISOString().slice(0, 10) }
            : {}),
          author: {
            "@type": "Person",
            name: r.author_name || "CoreWave Customer",
          },
          reviewRating: {
            "@type": "Rating",
            ratingValue: r.rating,
            bestRating: 5,
            worstRating: 1,
          },
        })),
      }
    : {}

  const buildOffer = (variant: HttpTypes.StoreProductVariant, url: string) => {
    const price = variant.calculated_price!.calculated_amount!.toFixed(2)
    return {
      "@type": "Offer",
      url,
      sku: variant.sku || undefined,
      price,
      priceCurrency: currency,
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price,
        priceCurrency: currency,
        valueAddedTaxIncluded:
          !!variant.calculated_price?.is_calculated_price_tax_inclusive,
      },
      availability: isVariantInStock(variant)
        ? SCHEMA_IN_STOCK
        : SCHEMA_OUT_OF_STOCK,
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: STORE_NAME,
      },
      ...(policies
        ? {
            shippingDetails: buildShippingDetails(
              policies,
              countryCode,
              currency
            ),
            hasMerchantReturnPolicy: buildReturnPolicy(policies, countryCode),
          }
        : {}),
    }
  }

  const variants = getPricedVariants(product)

  if (variants.length <= 1) {
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.title,
      description,
      image: images,
      brand,
      ...(mpn ? { mpn } : {}),
      ...(categoryName ? { category: categoryName } : {}),
      sku: variants[0]?.sku || undefined,
      url: productUrl,
      offers: variants[0] ? buildOffer(variants[0], productUrl) : undefined,
      ...reviewFields,
    }
  }

  return {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    name: product.title,
    description,
    image: images,
    brand,
    ...(categoryName ? { category: categoryName } : {}),
    url: productUrl,
    productGroupID: product.id,
    variesBy: (product.options ?? []).map((option) => option.title),
    ...reviewFields,
    hasVariant: variants.map((variant) => {
      const variantUrl = `${productUrl}?v_id=${variant.id}`
      return {
        "@type": "Product",
        name: `${product.title} - ${variant.title}`,
        sku: variant.sku || undefined,
        ...(mpn ? { mpn } : {}),
        image: variant.images?.[0]?.url || images[0],
        additionalProperty: (variant.options ?? []).map((value) => ({
          "@type": "PropertyValue",
          name: optionTitles.get(value.option_id ?? ""),
          value: value.value,
        })),
        offers: buildOffer(variant, variantUrl),
      }
    }),
  }
}

/** Serializes JSON-LD for a `<script>` tag without allowing `</script>` breakouts. */
export const toJsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c")
