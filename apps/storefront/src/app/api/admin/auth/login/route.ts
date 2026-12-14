import {
  ADMIN_TOKEN_COOKIE,
  getMedusaBackendUrl,
  verifyWorkshopSession,
} from "@/lib/admin/auth"
import { NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const email = typeof body?.email === "string" ? body.email.trim() : ""
    const password = typeof body?.password === "string" ? body.password : ""

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required." },
        { status: 400 }
      )
    }

    const authRes = await fetch(
      `${getMedusaBackendUrl()}/auth/user/emailpass`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
      }
    )

    if (!authRes.ok) {
      return NextResponse.json(
        { message: "Invalid staff credentials." },
        { status: 401 }
      )
    }

    const authJson = await authRes.json()
    const token = authJson?.token as string | undefined

    if (!token) {
      return NextResponse.json(
        { message: "Authentication token was not returned by backend." },
        { status: 401 }
      )
    }

    const staffUser = await verifyWorkshopSession(token)
    if (!staffUser) {
      return NextResponse.json(
        {
          message:
            "Access denied: requires super_admin, fulfillment_technician, or qc_manager role.",
        },
        { status: 403 }
      )
    }

    const isHttps =
      process.env.NEXT_PUBLIC_BASE_URL?.startsWith("https://") ?? false
    const response = NextResponse.json({ user: staffUser })
    response.cookies.set(ADMIN_TOKEN_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 12,
    })

    return response
  } catch {
    return NextResponse.json(
      { message: "Unable to sign in to Workshop Dashboard." },
      { status: 500 }
    )
  }
}
