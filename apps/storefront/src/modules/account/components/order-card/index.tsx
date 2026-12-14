import { convertToLocale } from "@/lib/util/money"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"
import CalendarIcon from "@/modules/common/icons/calendar"
import DocumentIcon from "@/modules/common/icons/document"
import PlaceholderImage from "@/modules/common/icons/placeholder-image"
import { HttpTypes } from "@medusajs/types"
import { Button, clx, Container } from "@medusajs/ui"
import { useMemo } from "react"

type OrderCardProps = {
  order: HttpTypes.StoreOrder
}

const OrderCard = ({ order }: OrderCardProps) => {
  const createdAt = new Date(order.created_at)
  const numberOfLines = useMemo(() => {
    return (
      order.items?.reduce((acc, item) => {
        return acc + item.quantity
      }, 0) ?? 0
    )
  }, [order])

  return (
    <>
      <Container className="bg-white flex small:flex-row flex-col p-4 rounded-md small:justify-between small:items-center gap-y-2 items-start">
        <div className="flex gap-x-4 items-center pl-3">
          <div className="flex min-w-10">
            {order.items?.slice(0, 3).map((i, index) => {
              const numItems = order.items?.length ?? 0

              return (
                <div
                  key={i.id}
                  className={clx(
                    "block w-7 h-7 border border-white bg-neutral-100 p-2 bg-cover bg-center rounded-md ml-[-5px]",
                    {
                      "-rotate-3": index === 0 && numItems > 1,
                      "rotate-0": index === 0 && numItems === 1,
                      "rotate-3":
                        (index === 1 && numItems === 2) ||
                        (index === 2 && numItems > 2),
                    }
                  )}
                >
                  {i.thumbnail ? (
                    <SafeImage
                      src={i.thumbnail}
                      alt={i.title || "Ordered hardware item"}
                      className="h-full w-full object-contain"
                      draggable={false}
                      quality={50}
                      width={20}
                      height={20}
                      sizes="28px"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center">
                          <PlaceholderImage size={14} />
                        </div>
                      }
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <PlaceholderImage size={14} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div
            className="flex pr-2 text-xs font-mono text-text-secondary items-center"
            data-testid="order-created-at"
          >
            <CalendarIcon className="inline-block mr-1" />
            {createdAt.toLocaleDateString("en-AU", {
              year: "numeric",
              month: "short",
              day: "numeric",
              timeZone: "Australia/Sydney",
            })}
          </div>

          <div className="flex items-center text-small-regular">
            <DocumentIcon className="inline-block mr-1" />
            <span data-testid="order-display-id">#{order.display_id}</span>
          </div>
        </div>

        <div className="flex gap-x-4 small:divide-x divide-gray-200 small:justify-normal justify-between w-full small:w-auto">
          <div className="flex items-center text-sm text-corewave-graphite">
            <span
              className="px-2 font-mono font-bold tabular-nums"
              data-testid="order-amount"
            >
              {convertToLocale({
                amount: order.total,
                currency_code: order.currency_code,
              })}
            </span>
            {"·"}
            <span className="px-2">{`${numberOfLines} ${
              numberOfLines > 1 ? "items" : "item"
            }`}</span>
          </div>

          <div className="flex items-center gap-x-2 pl-4">
            {/* <Button
              data-testid="card-details-link"
              variant="secondary"
              className="rounded-full text-xs"
            >
              Export to PDF
            </Button> */}
            <LocalizedClientLink href={`/account/orders/details/${order.id}`}>
              <Button
                data-testid="card-details-link"
                variant="secondary"
                className="rounded-full text-xs"
              >
                Details
              </Button>
            </LocalizedClientLink>
          </div>
        </div>
      </Container>
    </>
  )
}

export default OrderCard
