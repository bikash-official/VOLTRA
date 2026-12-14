import { sdk } from "@/lib/config"
import { getAuthHeaders } from "@/lib/data/cookies"
import { getProductByHandle } from "@/lib/data/products"
import { getRegion, listRegions } from "@/lib/data/regions"
import { isVariantInStock } from "@/lib/util/inventory"
import {
  buildProductStructuredData,
  getPricedVariants,
  type StructuredReviewAggregate,
  toJsonLd,
} from "@/lib/util/product-structured-data"
import { buildProductSeoCopy } from "@/lib/util/seo"
import { getSiteOrigin, listCountryCodes, STORE_NAME } from "@/lib/util/site"
import ProductTemplate from "@/modules/products/templates"
import { HttpTypes } from "@medusajs/types"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const dynamicParams = true
export const dynamic = "force-dynamic"

type Props = {
  params: Promise<{ countryCode: string; handle: string }>
}

export async function generateStaticParams() {
  try {
    const countryCodes = await listRegions().then((regions) =>
      regions?.map((r) => r.countries?.map((c) => c.iso_2)).flat()
    )

    if (!countryCodes) {
      return []
    }

    const { products } = await sdk.store.product.list(
      { fields: "handle" },
      { next: { tags: ["products"] }, ...(await getAuthHeaders()) }
    )

    return countryCodes
      .map((countryCode) =>
        products.map((product) => ({
          countryCode,
          handle: product.handle,
        }))
      )
      .flat()
      .filter((param) => param.handle)
  } catch (error) {
    console.error(
      `Failed to generate static paths for product pages: ${
        error instanceof Error ? error.message : "Unknown error"
      }.`
    )
    return []
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const { handle } = params
  const region = await getRegion(params.countryCode)

  if (!region) {
    notFound()
  }

  const product = await getProductByHandle(handle, region.id)

  if (!product) {
    notFound()
  }

  const [origin, regions] = await Promise.all([getSiteOrigin(), listRegions()])
  const path = `/products/${product.handle}`
  const productUrl = `${origin}/${params.countryCode}${path}`
  const seo = buildProductSeoCopy({
    title: product.title,
    brand: product.metadata?.brand,
    description: product.description,
    storeName: STORE_NAME,
  })
  const ogImages = product.thumbnail
    ? [
        {
          url: product.thumbnail,
          alt: product.title,
        },
      ]
    : []

  const variants = getPricedVariants(product)
  const cheapest = variants.reduce<HttpTypes.StoreProductVariant | undefined>(
    (min, v) =>
      !min ||
      v.calculated_price!.calculated_amount! <
        min.calculated_price!.calculated_amount!
        ? v
        : min,
    undefined
  )
  const currency = region.currency_code.toUpperCase()
  const amount = cheapest?.calculated_price?.calculated_amount?.toFixed(2)
  const availability = variants.some(isVariantInStock)
    ? "in stock"
    : "out of stock"

  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: {
      canonical: productUrl,
      languages: Object.fromEntries(
        listCountryCodes(regions).map((code) => [
          `en-${code.toUpperCase()}`,
          `${origin}/${code}${path}`,
        ])
      ),
      types: { "text/markdown": `${productUrl}.md` },
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: productUrl,
      siteName: STORE_NAME,
      type: "website",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: product.thumbnail ? [product.thumbnail] : [],
    },
    other: {
      ...(amount
        ? {
            "product:price:amount": amount,
            "product:price:currency": currency,
            "og:price:amount": amount,
            "og:price:currency": currency,
          }
        : {}),
      "product:availability": availability,
    },
  }
}

export default async function ProductPage(props: Props) {
  const params = await props.params
  const region = await getRegion(params.countryCode)

  if (!region) {
    notFound()
  }

  const pricedProduct = await getProductByHandle(params.handle, region.id)
  if (!pricedProduct) {
    notFound()
  }

  const origin = await getSiteOrigin()
  let approvedReviews: StructuredReviewAggregate | null = null
  try {
    const publishableKey =
      process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""
    const backendUrl = (
      process.env.MEDUSA_BACKEND_URL ||
      process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
      "http://localhost:9000"
    ).replace(/\/$/, "")
    const revRes = await fetch(
      `${backendUrl}/store/products/${encodeURIComponent(
        pricedProduct.id
      )}/reviews`,
      {
        headers: publishableKey
          ? { "x-publishable-api-key": publishableKey }
          : undefined,
        cache: "no-store",
      }
    )
    if (revRes.ok) {
      approvedReviews = (await revRes.json()) as StructuredReviewAggregate
    }
  } catch {
    approvedReviews = null
  }

  const structuredData = buildProductStructuredData({
    product: pricedProduct,
    region,
    countryCode: params.countryCode,
    productUrl: `${origin}/${params.countryCode}/products/${pricedProduct.handle}`,
    approvedReviews,
  })

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }}
      />
      <ProductTemplate
        product={pricedProduct}
        region={region}
        countryCode={params.countryCode}
        origin={origin}
      />
    </>
  )
}
