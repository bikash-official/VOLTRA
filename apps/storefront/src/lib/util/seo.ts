export function truncateSeoDescription(
  rawText?: string | null,
  maxLength = 158
): string {
  const cleaned = (rawText || "").replace(/\s+/g, " ").trim()
  if (!cleaned) return ""
  if (cleaned.length <= maxLength) {
    return cleaned
  }
  const sliced = cleaned.slice(0, maxLength - 1)
  const lastSpace = sliced.lastIndexOf(" ")
  const base = lastSpace > Math.floor(maxLength * 0.6) ? sliced.slice(0, lastSpace) : sliced
  return `${base.trimEnd()}…`
}

export function buildProductSeoCopy({
  title,
  brand,
  description,
  storeName,
}: {
  title: string
  brand?: unknown
  description?: string | null
  storeName: string
}) {
  const brandLabel =
    typeof brand === "string" && brand.trim() ? brand.trim() : null
  const seoTitle = brandLabel
    ? `${title} — ${brandLabel} | ${storeName}`
    : `${title} | ${storeName}`

  const fallbackText = brandLabel
    ? `${brandLabel} ${title} available at ${storeName}. View hardware specs, live stock status, and Australian GST pricing.`
    : `${title} available at ${storeName}. View hardware specs and Australian GST pricing.`

  const rawDescription =
    description && description.trim()
      ? `${brandLabel ? `${brandLabel} — ` : ""}${description}`
      : fallbackText

  return {
    title: seoTitle,
    description: truncateSeoDescription(rawDescription, 158),
  }
}
