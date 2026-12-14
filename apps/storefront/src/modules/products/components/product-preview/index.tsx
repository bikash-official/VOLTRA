import { mapStoreProductToCardProps } from "@/lib/util/product-card-mapper"
import ProductCard from "@/modules/products/components/product-card"
import { HttpTypes } from "@medusajs/types"

export default async function ProductPreview({
  product,
  region,
  priority = false,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
  priority?: boolean
}) {
  if (!product) {
    return null
  }

  return (
    <ProductCard
      {...mapStoreProductToCardProps(product, region)}
      priority={priority}
    />
  )
}
