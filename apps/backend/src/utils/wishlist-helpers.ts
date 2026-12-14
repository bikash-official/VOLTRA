export const MAX_WISHLIST_ITEMS = 100;

export function sanitizeProductIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of raw) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= MAX_WISHLIST_ITEMS) break;
  }

  return result;
}

export function mergeWishlistIds(
  serverIds: unknown,
  localIds: unknown
): string[] {
  const server = sanitizeProductIds(serverIds);
  const local = sanitizeProductIds(localIds);
  return sanitizeProductIds([...server, ...local]);
}

export function addWishlistProductId(
  currentIds: unknown,
  productId: string
): string[] {
  const trimmed = productId.trim();
  if (!trimmed) return sanitizeProductIds(currentIds);
  return sanitizeProductIds([...sanitizeProductIds(currentIds), trimmed]);
}

export function removeWishlistProductId(
  currentIds: unknown,
  productId: string
): string[] {
  const trimmed = productId.trim();
  return sanitizeProductIds(currentIds).filter((id) => id !== trimmed);
}
