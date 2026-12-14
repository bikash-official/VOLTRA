"use client"

import LineItemPrice from "@/modules/common/components/line-item-price"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import Thumbnail from "@/modules/products/components/thumbnail"
import { HttpTypes } from "@medusajs/types"
import { clx, Container } from "@medusajs/ui"

type ItemProps = {
  item: HttpTypes.StoreCartLineItem
  showBorders?: boolean
  currencyCode: string
}

const ItemPreview = ({ item, showBorders = true, currencyCode }: ItemProps) => {
  const { handle } = item.product ?? {}

  return (
    <Container
      className={clx(
        "flex gap-3 w-full items-center justify-between p-0 bg-transparent",
        {
          "shadow-none border-0": !showBorders,
        }
      )}
    >
      <div className="flex gap-x-3 items-start min-w-0">
        <LocalizedClientLink
          href={`/products/${handle}`}
          className="shrink-0 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <Thumbnail
            thumbnail={item.thumbnail}
            size="square"
            className="bg-surface-subtle rounded-control w-12 h-12 border border-border-subtle"
          />
        </LocalizedClientLink>
        <div className="flex flex-col gap-y-0.5 min-w-0">
          <LocalizedClientLink
            href={`/products/${handle}`}
            className="text-sm font-semibold text-corewave-graphite hover:text-corewave-blue line-clamp-1 transition-colors"
          >
            {item.product?.title}
          </LocalizedClientLink>
          <div className="flex items-center gap-2 flex-wrap">
            {item.variant?.title && (
              <span className="font-mono text-xs text-text-muted">
                {item.variant.title}
              </span>
            )}
            <span className="font-mono text-xs font-medium text-text-secondary tabular-nums">
              Qty {item.quantity}
            </span>
          </div>
          {(item.metadata?.note as string) && (
            <div className="flex gap-x-1 pt-0.5">
              <span className="text-corewave-graphite text-xs font-medium">
                Note:
              </span>
              <span className="text-xs text-text-secondary truncate max-w-44">
                {item.metadata?.note as string}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-col items-end justify-center shrink-0 tabular-nums">
        <LineItemPrice
          className="flex"
          item={item}
          style="tight"
          currencyCode={currencyCode}
        />
      </div>
    </Container>
  )
}

export default ItemPreview
