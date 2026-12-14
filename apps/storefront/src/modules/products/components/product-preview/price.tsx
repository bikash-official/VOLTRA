import { VariantPrice } from "@/lib/util/get-product-price"
import { getTaxDisplayLabel } from "@/lib/util/money"
import { Text, clx } from "@medusajs/ui"

export default async function PreviewPrice({
  price,
}: {
  price: VariantPrice | null
}) {
  if (!price) {
    return null
  }

  const isDiscountedPrice =
    price.price_type === "sale" &&
    price.original_price_number > price.calculated_price_number
  const isOverridePriceList = price.price_type === "override"
  const taxLabel = getTaxDisplayLabel({
    isTaxInclusive: price.is_tax_inclusive,
    currencyCode: price.currency_code,
  })

  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      {isDiscountedPrice && (
        <Text
          className="line-through text-ui-fg-muted text-sm tabular-nums"
          data-testid="original-price"
        >
          {price.original_price}
        </Text>
      )}

      <Text
        className={clx("text-neutral-950 font-medium text-lg tabular-nums", {
          "text-ui-fg-interactive": isDiscountedPrice || isOverridePriceList,
        })}
        data-testid="price"
      >
        {price.calculated_price}
      </Text>

      {taxLabel && (
        <span className="font-mono text-[11px] text-neutral-500">
          {taxLabel}
        </span>
      )}
    </div>
  )
}
