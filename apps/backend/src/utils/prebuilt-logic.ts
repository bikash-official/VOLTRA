export type PrebuiltCategoryValue = "gaming" | "workstation" | "office";
export type PrebuiltStatusValue = "draft" | "published";

export interface PrebuiltBomItemInput {
  product_variant_id: string;
  slot?: string | null;
  qty: number;
  required?: boolean;
}

export function slugifyPrebuiltHandle(name: string): string {
  const cleaned = String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "corewave-prebuilt";
}

export function computePrebuiltTotalPriceAud(
  basePriceAud: number,
  assemblyServiceFee: number
): number {
  const base = Number.isFinite(Number(basePriceAud))
    ? Math.max(0, Number(basePriceAud))
    : 0;
  const fee = Number.isFinite(Number(assemblyServiceFee))
    ? Math.max(0, Number(assemblyServiceFee))
    : 0;
  return Math.round((base + fee) * 100) / 100;
}

export function expandPrebuiltItemsToDemand(
  items: PrebuiltBomItemInput[],
  orderQty: number = 1
): Array<{ product_variant_id: string; qty: number; slot: string }> {
  const multiplier = Math.max(1, Math.floor(Number(orderQty || 1)));
  const merged = new Map<
    string,
    { product_variant_id: string; qty: number; slot: string }
  >();

  for (const item of items) {
    if (!item.product_variant_id) continue;
    const itemQty = Math.max(1, Math.floor(Number(item.qty || 1))) * multiplier;
    const prev = merged.get(item.product_variant_id);
    if (prev) {
      prev.qty += itemQty;
    } else {
      merged.set(item.product_variant_id, {
        product_variant_id: item.product_variant_id,
        qty: itemQty,
        slot: item.slot || "component",
      });
    }
  }

  return Array.from(merged.values());
}
