import {
  getAdminTokenFromCookie,
  getMedusaBackendUrl,
  verifyWorkshopSession,
} from "@/lib/admin/auth"
import { NextRequest, NextResponse } from "next/server"

type Params = Promise<{ id: string }>

export async function GET(
  _req: NextRequest,
  context: { params: Params }
) {
  const token = await getAdminTokenFromCookie()
  const staff = await verifyWorkshopSession(token)

  if (!token || !staff) {
    return NextResponse.json(
      { message: "Unauthorized: workshop staff sign-in required." },
      { status: 401 }
    )
  }

  const { id } = await context.params
  const upstream = await fetch(
    `${getMedusaBackendUrl()}/admin/assembly/${encodeURIComponent(id)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }
  )

  const payload = await upstream.json().catch(() => ({}))
  return NextResponse.json(payload, { status: upstream.status })
}

export async function POST(
  req: NextRequest,
  context: { params: Params }
) {
  const token = await getAdminTokenFromCookie()
  const staff = await verifyWorkshopSession(token)

  if (!token || !staff) {
    return NextResponse.json(
      { message: "Unauthorized: workshop staff sign-in required." },
      { status: 401 }
    )
  }

  const { id } = await context.params
  const body = await req.json()

  const upstream = await fetch(
    `${getMedusaBackendUrl()}/admin/assembly/${encodeURIComponent(id)}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    }
  )

  const payload = await upstream.json().catch(() => ({}))
  return NextResponse.json(payload, { status: upstream.status })
}
