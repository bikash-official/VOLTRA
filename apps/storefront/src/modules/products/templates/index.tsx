import { PageTransition } from "@/lib/motion"
import { getProductPrice } from "@/lib/util/get-product-price"
import ImageGallery from "@/modules/products/components/image-gallery"
import ProductActions from "@/modules/products/components/product-actions"
import { ProductBreadcrumb } from "@/modules/products/components/product-breadcrumb"
import RecentlyViewedProducts from "@/modules/products/components/recently-viewed-products"
import RelatedProducts from "@/modules/products/components/related-products"
import ProductInfo from "@/modules/products/templates/product-info"
import SkeletonRelatedProducts from "@/modules/skeletons/templates/skeleton-related-products"
import { HttpTypes } from "@medusajs/types"
import { notFound } from "next/navigation"
import React, { Suspense } from "react"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
  origin: string
}

const ProductTemplate: React.FC<ProductTemplateProps> = ({
  product,
  region,
  countryCode,
  origin,
}) => {
  if (!product || !product.id) {
    return notFound()
  }

  const { cheapestPrice } = getProductPrice({ product })
  const firstVariant = product.variants?.[0]
  const recentEntry = {
    id: product.id,
    handle: product.handle,
    title: product.title,
    brand:
      typeof product.metadata?.brand === "string" &&
      product.metadata.brand.trim()
        ? product.metadata.brand.trim()
        : product.categories?.[0]?.name || "CoreWave",
    thumbnail: product.thumbnail ?? product.images?.[0]?.url ?? null,
    sku: firstVariant?.sku ?? null,
    formattedPrice: cheapestPrice?.calculated_price ?? null,
  }

  return (
    <PageTransition className="bg-surface-subtle min-h-[80vh] py-6">
      <div className="content-container flex flex-col gap-8">
        <ProductBreadcrumb
          product={product}
          origin={origin}
          countryCode={countryCode}
        />

        {/* Two-column Gallery + Buy Box */}
        <div
          className="grid grid-cols-1 small:grid-cols-12 gap-8 items-start"
          data-testid="product-container"
        >
          <div className="small:col-span-7 w-full">
            <ImageGallery product={product} />
          </div>
          <div className="small:col-span-5 w-full small:sticky small:top-24">
            <ProductActions product={product} region={region} />
          </div>
        </div>

        {/* Technical Specifications, Description & Reviews Preview */}
        <ProductInfo product={product} />

        {/* Cross-Sell & Compatible Hardware Horizontal Rail */}
        <div data-testid="related-products-container">
          <Suspense fallback={<SkeletonRelatedProducts />}>
            <RelatedProducts product={product} countryCode={countryCode} />
          </Suspense>
        </div>

        {/* Recently Viewed Products (localStorage, client-side) */}
        <RecentlyViewedProducts currentProduct={recentEntry} />
      </div>
    </PageTransition>
  )
}

export default ProductTemplate
