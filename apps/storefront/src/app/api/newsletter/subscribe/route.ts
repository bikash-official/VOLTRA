import { NextRequest, NextResponse } from "next/server"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const BACKEND_URL = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  "http://localhost:9000"
).replace(/\/$/, "")

const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      email?: unknown
      source?: unknown
      double_opt_in?: unknown
    } | null
    const rawEmail = typeof body?.email === "string" ? body.email.trim() : ""

    if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      return NextResponse.json(
        {
          ok: false,
          error: "Please enter a valid email address.",
        },
        { status: 400 }
      )
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    }
    if (PUBLISHABLE_KEY) {
      headers["x-publishable-api-key"] = PUBLISHABLE_KEY
    }

    const res = await fetch(`${BACKEND_URL}/store/newsletter/subscribe`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        email: rawEmail,
        source:
          typeof body?.source === "string" && body.source.trim()
            ? body.source.trim()
            : "footer",
        double_opt_in: Boolean(body?.double_opt_in),
      }),
      cache: "no-store",
    })

    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean
      status?: string
      message?: string
      error?: string
    }

    if (!res.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: json.error || json.message || "Subscription failed.",
        },
        { status: res.status }
      )
    }

    return NextResponse.json(
      {
        ok: true,
        status: json.status || "subscribed",
        message: json.message || "You're subscribed!",
      },
      { status: 200 }
    )
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Unable to process subscription right now. Please try again.",
      },
      { status: 500 }
    )
  }
}
