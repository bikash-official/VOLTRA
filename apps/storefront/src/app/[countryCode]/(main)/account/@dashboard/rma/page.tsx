import { listCustomerRmas } from "@/lib/data/after-sales"
import { listOrders } from "@/lib/data/orders"
import RmaPortalClient from "@/modules/account/components/rma-portal"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Returns & RMAs | CoreWave Commerce",
  description: "Submit returns, repairs, and warranty claims for your CoreWave Commerce orders.",
}

export default async function CustomerRmaPage() {
  const [rmas, orders] = await Promise.all([
    listCustomerRmas().catch(() => []),
    listOrders(20, 0).catch(() => []),
  ])

  return <RmaPortalClient initialRmas={rmas} orders={orders ?? []} />
}
