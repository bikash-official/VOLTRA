import Medusa from "@medusajs/js-sdk"

// Server components/actions inside Docker reach the Medusa container via MEDUSA_BACKEND_URL
// (e.g. http://backend:9000), while browser clients use NEXT_PUBLIC_MEDUSA_BACKEND_URL.
const MEDUSA_BACKEND_URL =
  typeof window === "undefined"
    ? process.env.MEDUSA_BACKEND_URL ||
      process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
      "http://localhost:9000"
    : process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"

export const sdk = new Medusa({
  baseUrl: MEDUSA_BACKEND_URL,
  debug: process.env.NODE_ENV === "development",
  publishableKey: process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY,
})
