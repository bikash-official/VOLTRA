const PLACEHOLDER_PREFIXES = [
  "replace_",
  "your_",
  "placeholder",
  "changeme",
  "todo",
]

export function isStripePublishableKeyConfigured(
  value?: string | null
): boolean {
  if (typeof value !== "string") {
    return false
  }
  const trimmed = value.trim()
  if (!trimmed) {
    return false
  }
  const lower = trimmed.toLowerCase()
  if (PLACEHOLDER_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return false
  }
  return /^pk_(?:test|live)_[A-Za-z0-9]{8,}$/.test(trimmed)
}

/**
 * Resolves a real (non-placeholder) Stripe publishable key from runtime server
 * environment variables (`STRIPE_PUBLIC_KEY` injected via AWS Secrets Manager
 * or `NEXT_PUBLIC_STRIPE_KEY` for local/build-time config). Returns `undefined`
 * when keys are absent or still set to placeholders.
 */
export function getRuntimeStripePublishableKey(
  env: Record<string, string | undefined> = process.env
): string | undefined {
  const candidate = (
    env.STRIPE_PUBLIC_KEY ||
    env.NEXT_PUBLIC_STRIPE_KEY ||
    ""
  ).trim()

  return isStripePublishableKeyConfigured(candidate) ? candidate : undefined
}
