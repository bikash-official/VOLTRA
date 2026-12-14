import { ADMIN_TOKEN_COOKIE } from "@/lib/admin/auth"
import { NextResponse } from "next/server"

export async function POST() {
  const response = NextResponse.json({ ok: true })
  response.cookies.delete(ADMIN_TOKEN_COOKIE)
  return response
}
