import { Envelope } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { Heading, Text } from "@medusajs/ui"

type OrderDetailsProps = {
  order: HttpTypes.StoreOrder
}

const OrderDetails = ({ order }: OrderDetailsProps) => {
  const createdAt = new Date(order.created_at)
  const formattedDate = Number.isNaN(createdAt.getTime())
    ? ""
    : createdAt.toLocaleDateString("en-AU", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Australia/Sydney",
      })

  return (
    <div className="flex flex-col gap-y-3 rounded-control border border-border-subtle bg-surface-subtle p-4">
      <Heading level="h3" className="text-sm font-bold text-corewave-graphite">
        Order Details
      </Heading>

      <div className="grid grid-cols-1 mobile:grid-cols-2 gap-3 text-sm">
        <div className="flex flex-col">
          <Text className="text-xs text-text-muted uppercase tracking-wide font-mono">
            Order Number
          </Text>
          <Text
            className="font-mono font-bold text-corewave-graphite tabular-nums"
            data-testid="order-id"
          >
            #{order.display_id}
          </Text>
        </div>

        <div className="flex flex-col">
          <Text className="text-xs text-text-muted uppercase tracking-wide font-mono">
            Order Date
          </Text>
          <Text
            className="font-medium text-corewave-graphite"
            data-testid="order-date"
          >
            {formattedDate}
          </Text>
        </div>
      </div>

      {order.email && (
        <div className="flex items-center gap-2 pt-2 border-t border-border-subtle text-xs text-text-secondary">
          <Envelope className="w-4 h-4 text-corewave-blue shrink-0" aria-hidden="true" />
          <Text>
            We&apos;ve sent a confirmation email to{" "}
            <span className="font-semibold text-corewave-graphite">
              {order.email}
            </span>
            .
          </Text>
        </div>
      )}
    </div>
  )
}

export default OrderDetails
