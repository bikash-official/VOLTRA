import { retrieveOrderInvoiceAndRefunds } from "@/lib/data/after-sales"
import { retrieveOrder } from "@/lib/data/orders"
import OrderDetailsTemplate from "@/modules/order/templates/order-details-template"
import { Metadata } from "next"
import { notFound } from "next/navigation"

type Props = {
  params: Promise<{ id: string }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const order = await retrieveOrder(params.id).catch(() => null)

  if (!order) {
    notFound()
  }

  return {
    title: `Order #${order.display_id} | CoreWave Commerce`,
    description: `View your order, tax invoice, and refund status`,
  }
}

export default async function OrderDetailPage(props: Props) {
  const params = await props.params
  const order = await retrieveOrder(params.id).catch(() => null)

  if (!order) {
    notFound()
  }

  const { invoice, refunds } = await retrieveOrderInvoiceAndRefunds(order.id)

  return (
    <OrderDetailsTemplate
      order={order}
      invoice={invoice}
      refunds={refunds}
    />
  )
}
