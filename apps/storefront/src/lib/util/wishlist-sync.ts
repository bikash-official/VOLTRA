export function sanitizeWishlistIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of raw) {
    if (typeof item !== "string") continue
    const trimmed = item.trim()
    if (!trimmed || seen.has(trimmed)) continue
    seen.add(trimmed)
    out.push(trimmed)
    if (out.length >= 100) break
  }
  return out
}

export function mergeWishlistIds(serverIds: string[], localIds: string[]): string[] {
  return sanitizeWishlistIds([...sanitizeWishlistIds(serverIds), ...sanitizeWishlistIds(localIds)])
}

export function toggleWishlistId(currentIds: string[], productId: string): {
  nextIds: string[]
  action: "add" | "remove"
} {
  const clean = sanitizeWishlistIds(currentIds)
  if (clean.includes(productId)) {
    return {
      nextIds: clean.filter((id) => id !== productId),
      action: "remove",
    }
  }
  return {
    nextIds: sanitizeWishlistIds([...clean, productId]),
    action: "add",
  }
}
