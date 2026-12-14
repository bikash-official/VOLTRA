import {
  getAdminTokenFromCookie,
  getMedusaBackendUrl,
  verifyWorkshopSession,
} from "@/lib/admin/auth"
import { WorkshopLogin } from "@/modules/assembly/components/workshop-login"
import { WorkshopDashboardTemplate } from "@/modules/assembly/templates/workshop-dashboard-template"
import type { AssemblyWorkOrderDto } from "@/modules/assembly/types"
import { Metadata } from "next"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Workshop Assembly & QC | CoreWave Operations",
  description:
    "Internal workshop dashboard for Custom PC assembly manifests, serial number tracking, and mandatory quality control sign-off.",
}

export default async function AdminAssemblyPage() {
  const token = await getAdminTokenFromCookie()
  const staffUser = await verifyWorkshopSession(token)

  if (!token || !staffUser) {
    return <WorkshopLogin />
  }

  let initialWorkOrders: AssemblyWorkOrderDto[] = []
  try {
    const res = await fetch(`${getMedusaBackendUrl()}/admin/assembly`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    })
    if (res.ok) {
      const json = await res.json()
      if (Array.isArray(json?.work_orders)) {
        initialWorkOrders = json.work_orders
      }
    }
  } catch {
    initialWorkOrders = []
  }

  return (
    <WorkshopDashboardTemplate
      staffUser={staffUser}
      initialWorkOrders={initialWorkOrders}
    />
  )
}
