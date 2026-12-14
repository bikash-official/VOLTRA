import ProductTabs from "@/modules/products/components/product-tabs"
import { HttpTypes } from "@medusajs/types"

type ProductInfoProps = {
  product: HttpTypes.StoreProduct
}

const ProductInfo = ({ product }: ProductInfoProps) => {
  return (
    <section aria-label="Product specifications and overview" className="w-full">
      <ProductTabs product={product} />
    </section>
  )
}

export default ProductInfo
