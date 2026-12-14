import { Metadata } from "next"

import { listApprovals } from "@/lib/data/approvals"
import { retrieveCustomer } from "@/lib/data/customer"
import { listOrders } from "@/lib/data/orders"
import Overview from "@/modules/account/components/overview"
import { ApprovalStatusType, ApprovalType } from "@/types/approval"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
  title: "Account Overview | VOLTRA",
  description: "Overview of your VOLTRA account, company spending limits, approvals, and hardware orders.",
}

export default async function OverviewTemplate() {
  const [customer, orders, approvalsResult] = await Promise.all([
    retrieveCustomer().catch(() => null),
    listOrders().catch(() => null),
    listApprovals({
      type: ApprovalType.ADMIN,
      status: ApprovalStatusType.PENDING,
    }).catch(() => ({ carts_with_approvals: [] })),
  ])

  if (!customer) {
    notFound()
  }

  return (
    <Overview
      customer={customer}
      orders={orders}
      numPendingApprovals={approvalsResult?.carts_with_approvals?.length ?? 0}
    />
  )
}
