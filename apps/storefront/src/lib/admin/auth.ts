import { cookies } from "next/headers"

export const ADMIN_TOKEN_COOKIE = "corewave_admin_jwt"
const ALLOWED_ROLES = new Set([
  "super_admin",
  "fulfillment_technician",
  "qc_manager",
])

export interface WorkshopStaffUser {
  id: string
  email: string
  first_name?: string | null
  last_name?: string | null
  role: string
}

export function getMedusaBackendUrl(): string {
  return (
    process.env.MEDUSA_BACKEND_URL ||
    process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
    "http://localhost:9000"
  ).replace(/\/$/, "")
}

export function extractAllowedRole(user: any): string | null {
  if (!user?.id) return null
  const rawRole = user?.metadata?.role
  const normalized =
    typeof rawRole === "string" && rawRole.trim()
      ? rawRole.trim().toLowerCase()
      : "super_admin"

  const effectiveRole = normalized === "admin" ? "super_admin" : normalized

  if (!ALLOWED_ROLES.has(effectiveRole)) {
    return null
  }
  return effectiveRole
}

export async function getAdminTokenFromCookie(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(ADMIN_TOKEN_COOKIE)?.value ?? null
}

export async function verifyWorkshopSession(
  tokenOverride?: string | null
): Promise<WorkshopStaffUser | null> {
  const token = tokenOverride ?? (await getAdminTokenFromCookie())
  if (!token) {
    return null
  }

  try {
    const res = await fetch(`${getMedusaBackendUrl()}/admin/users/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    })

    if (!res.ok) {
      return null
    }

    const data = await res.json()
    const user = data?.user
    const role = extractAllowedRole(user)
    if (!role) {
      return null
    }

    return {
      id: user.id,
      email: user.email || user.id,
      first_name: user.first_name ?? null,
      last_name: user.last_name ?? null,
      role,
    }
  } catch {
    return null
  }
}
