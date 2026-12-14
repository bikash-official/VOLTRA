import {
  getAdminTokenFromCookie,
  getMedusaBackendUrl,
  verifyWorkshopSession,
} from "@/lib/admin/auth"
import { NextRequest, NextResponse } from "next/server"

export async function GET(req: NextRequest) {
  const token = await getAdminTokenFromCookie()
  const staff = await verifyWorkshopSession(token)

  if (!token || !staff) {
    return NextResponse.json(
      { message: "Unauthorized: workshop staff sign-in required." },
      { status: 401 }
    )
  }

  const upstreamUrl = new URL(`${getMedusaBackendUrl()}/admin/assembly`)
  const statusParam = req.nextUrl.searchParams.get("status")
  const qParam = req.nextUrl.searchParams.get("q")
  if (statusParam) upstreamUrl.searchParams.set("status", statusParam)
  if (qParam) upstreamUrl.searchParams.set("q", qParam)

  const upstream = await fetch(upstreamUrl.toString(), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  })

  const payload = await upstream.json().catch(() => ({}))
  return NextResponse.json(payload, { status: upstream.status })
}
