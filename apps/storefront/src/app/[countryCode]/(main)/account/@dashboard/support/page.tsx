import { listCustomerTickets } from "@/lib/data/after-sales"
import { listOrders } from "@/lib/data/orders"
import SupportPortalClient from "@/modules/account/components/support-portal"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Support Tickets | CoreWave Commerce",
  description: "Contact CoreWave Commerce support and view your ticket conversation history.",
}

export default async function CustomerSupportPage() {
  const [tickets, orders] = await Promise.all([
    listCustomerTickets().catch(() => []),
    listOrders(20, 0).catch(() => []),
  ])

  return <SupportPortalClient initialTickets={tickets} orders={orders ?? []} />
}
