import { getAuthHeaders } from "@/lib/data/cookies"
import { NextRequest, NextResponse } from "next/server"

const BACKEND_URL =
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  "http://localhost:9000"

const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  try {
    const res = await fetch(
      `${BACKEND_URL.replace(/\/$/, "")}/store/products/${encodeURIComponent(
        id
      )}/reviews`,
      {
        method: "GET",
        headers: {
          "x-publishable-api-key": PUBLISHABLE_KEY,
        },
        cache: "no-store",
      }
    )

    const data = await res.json().catch(() => ({
      reviews: [],
      count: 0,
      average_rating: null,
      rating_breakdown: [],
    }))
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json(
      {
        reviews: [],
        count: 0,
        average_rating: null,
        rating_breakdown: [],
      },
      { status: 200 }
    )
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const authHeaders = (await getAuthHeaders()) as { authorization?: string }

  if (!authHeaders.authorization) {
    return NextResponse.json(
      { message: "Please sign in as a customer to submit a review." },
      { status: 401 }
    )
  }

  try {
    const body = await request.json()
    const res = await fetch(
      `${BACKEND_URL.replace(/\/$/, "")}/store/products/${encodeURIComponent(
        id
      )}/reviews`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-publishable-api-key": PUBLISHABLE_KEY,
          authorization: authHeaders.authorization,
        },
        body: JSON.stringify(body),
      }
    )

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json(
      { message: "Unable to submit review right now. Please try again." },
      { status: 500 }
    )
  }
}
