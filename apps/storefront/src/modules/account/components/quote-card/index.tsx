import QuoteStatusBadge from "@/app/[countryCode]/(main)/account/@dashboard/quotes/components/quote-status-badge"
import { convertToLocale } from "@/lib/util/money"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { StoreQuoteResponse } from "@/types"
import { CalendarMini, DocumentText } from "@medusajs/icons"
import { Button, clx, Container } from "@medusajs/ui"
import Image from "next/image"
import { useMemo } from "react"

type QuoteCardProps = {
  quote: StoreQuoteResponse["quote"]
}

const QuoteCard = ({ quote }: QuoteCardProps) => {
  const { draft_order: order } = quote
  const createdAt = new Date(order.created_at)

  const numberOfLines = useMemo(
    () =>
      order.items?.reduce((acc, item) => {
        return acc + item.quantity
      }, 0) ?? 0,
    [order]
  )

  return (
    <Container className="bg-surface-page border border-border-subtle flex small:flex-row flex-col p-4 rounded-card shadow-card-rest small:justify-between small:items-center gap-y-3 items-start">
      <div className="flex flex-wrap gap-x-4 gap-y-2 items-center pl-1">
        <div className="flex">
          {order.items?.slice(0, 3).map((item, index) => {
            const numItems = order.items?.length ?? 0

            return (
              <div
                key={item.id}
                className={clx(
                  "block w-8 h-8 bg-surface-subtle border border-white rounded-control ml-[-5px] p-1 overflow-hidden",
                  {
                    "-rotate-3": index === 0 && numItems > 1,
                    "rotate-0": index === 0 && numItems === 1,
                    "rotate-3":
                      (index === 1 && numItems === 2) ||
                      (index === 2 && numItems > 2),
                  }
                )}
              >
                {item.thumbnail ? (
                  <Image
                    src={item.thumbnail}
                    alt={item.title || "Quoted hardware product"}
                    className="h-full w-full object-contain"
                    draggable={false}
                    quality={50}
                    width={24}
                    height={24}
                    sizes="28px"
                  />
                ) : null}
              </div>
            )
          })}
        </div>

        <div className="flex pr-2 text-xs font-mono text-text-secondary items-center">
          <CalendarMini className="inline-block mr-1 text-text-muted" />
          {createdAt.toLocaleDateString("en-AU", {
            year: "numeric",
            month: "short",
            day: "numeric",
            timeZone: "Australia/Sydney",
          })}
        </div>

        <div className="flex text-xs font-mono font-semibold text-corewave-graphite items-center tabular-nums">
          <DocumentText className="inline-block mr-1 text-corewave-blue" />#
          <span>{order.display_id}</span>
        </div>

        <div className="flex items-center">
          <QuoteStatusBadge status={quote.status} />
        </div>
      </div>

      <div className="flex items-center gap-x-4 small:divide-x divide-border-subtle small:justify-normal justify-between w-full small:w-auto">
        <div className="flex items-center text-sm text-corewave-graphite">
          <span className="px-2 font-mono font-bold tabular-nums">
            {convertToLocale({
              amount: order.total,
              currency_code: order.currency_code,
            })}
          </span>
          {"·"}
          <span className="pl-2 text-xs font-mono text-text-secondary tabular-nums">{`${numberOfLines} ${
            numberOfLines > 1 ? "items" : "item"
          }`}</span>
        </div>

        <div className="pl-4">
          <LocalizedClientLink
            href={`/account/quotes/details/${quote.id}`}
            className="rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus inline-block"
          >
            <Button
              variant="secondary"
              className="rounded-control text-xs font-semibold border border-border-subtle shadow-none hover:border-corewave-blue hover:text-corewave-blue"
            >
              See details
            </Button>
          </LocalizedClientLink>
        </div>
      </div>
    </Container>
  )
}

export default QuoteCard
