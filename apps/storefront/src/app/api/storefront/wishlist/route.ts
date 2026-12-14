import { getAuthHeaders } from "@/lib/data/cookies"
import { NextRequest, NextResponse } from "next/server"

const BACKEND_URL =
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  "http://localhost:9000"

const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

export async function GET() {
  const authHeaders = (await getAuthHeaders()) as { authorization?: string }
  if (!authHeaders.authorization) {
    return NextResponse.json(
      { authenticated: false, product_ids: [] },
      { status: 401 }
    )
  }

  try {
    const res = await fetch(`${BACKEND_URL.replace(/\/$/, "")}/store/wishlist`, {
      method: "GET",
      headers: {
        "x-publishable-api-key": PUBLISHABLE_KEY,
        authorization: authHeaders.authorization,
      },
      cache: "no-store",
    })
    const data = await res.json().catch(() => ({ product_ids: [] }))
    return NextResponse.json(
      { authenticated: res.ok, ...data },
      { status: res.status }
    )
  } catch {
    return NextResponse.json(
      { authenticated: false, product_ids: [] },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  const authHeaders = (await getAuthHeaders()) as { authorization?: string }
  if (!authHeaders.authorization) {
    return NextResponse.json(
      { message: "Authentication required" },
      { status: 401 }
    )
  }

  try {
    const body = await request.json()
    const res = await fetch(`${BACKEND_URL.replace(/\/$/, "")}/store/wishlist`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-publishable-api-key": PUBLISHABLE_KEY,
        authorization: authHeaders.authorization,
      },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({ product_ids: [] }))
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json(
      { message: "Failed to sync wishlist" },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const authHeaders = (await getAuthHeaders()) as { authorization?: string }
  if (!authHeaders.authorization) {
    return NextResponse.json(
      { message: "Authentication required" },
      { status: 401 }
    )
  }

  const productId = request.nextUrl.searchParams.get("product_id") || ""
  if (!productId.trim()) {
    return NextResponse.json(
      { message: "product_id is required" },
      { status: 400 }
    )
  }

  try {
    const res = await fetch(
      `${BACKEND_URL.replace(/\/$/, "")}/store/wishlist?product_id=${encodeURIComponent(
        productId.trim()
      )}`,
      {
        method: "DELETE",
        headers: {
          "x-publishable-api-key": PUBLISHABLE_KEY,
          authorization: authHeaders.authorization,
        },
      }
    )
    const data = await res.json().catch(() => ({ product_ids: [] }))
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json(
      { message: "Failed to remove item from wishlist" },
      { status: 500 }
    )
  }
}
