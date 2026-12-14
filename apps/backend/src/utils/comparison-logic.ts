export interface ComparableAttributeLike {
  id: string;
  category_id?: string | null;
  category_handle?: string | null;
  label: string;
  source_field: string;
  unit?: string | null;
  sort_order: number;
  enabled: boolean;
}

export interface CompareProductLike {
  id: string;
  title?: string | null;
  categories?: Array<{ id?: string; handle?: string | null }> | null;
  metadata?: Record<string, unknown> | null;
  variants?: Array<{ sku?: string | null; metadata?: Record<string, unknown> | null }> | null;
  [key: string]: unknown;
}

export function selectComparableAttributesForProducts(
  attributes: ComparableAttributeLike[],
  products: CompareProductLike[]
): ComparableAttributeLike[] {
  const categoryIds = new Set<string>();
  const categoryHandles = new Set<string>();

  for (const product of products) {
    for (const cat of product.categories ?? []) {
      if (cat.id) categoryIds.add(cat.id);
      if (cat.handle) categoryHandles.add(cat.handle.toLowerCase());
    }
  }

  const enabled = attributes.filter((a) => a.enabled);
  const scoped = enabled.filter((attr) => {
    if (!attr.category_id && !attr.category_handle) {
      return true;
    }
    if (attr.category_id && categoryIds.has(attr.category_id)) {
      return true;
    }
    if (
      attr.category_handle &&
      categoryHandles.has(attr.category_handle.toLowerCase())
    ) {
      return true;
    }
    return false;
  });

  // Deduplicate by source_field (preferring category-specific rules over global)
  const sorted = [...scoped].sort((a, b) => {
    const aSpecific = a.category_id || a.category_handle ? 0 : 1;
    const bSpecific = b.category_id || b.category_handle ? 0 : 1;
    if (aSpecific !== bSpecific) return aSpecific - bSpecific;
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.label.localeCompare(b.label);
  });

  const seen = new Set<string>();
  const result: ComparableAttributeLike[] = [];
  for (const attr of sorted) {
    const key = `${attr.source_field}:${attr.label}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(attr);
  }

  return result.sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.label.localeCompare(b.label);
  });
}

function readNestedPath(obj: unknown, path: string): unknown {
  const segments = path.split(".").filter(Boolean);
  let cur: any = obj;
  for (const seg of segments) {
    if (cur === null || cur === undefined || typeof cur !== "object") {
      return undefined;
    }
    cur = cur[seg];
  }
  return cur;
}

export function extractComparisonAttributeValue(
  product: CompareProductLike,
  sourceField: string,
  unit?: string | null
): string {
  let raw = readNestedPath(product, sourceField);

  if (
    (raw === undefined || raw === null || raw === "") &&
    sourceField.startsWith("metadata.") &&
    product.variants?.[0]?.metadata
  ) {
    const key = sourceField.slice("metadata.".length);
    raw = product.variants[0].metadata[key];
  }

  if (raw === undefined || raw === null || raw === "") {
    return "—";
  }

  if (typeof raw === "boolean") {
    return raw ? "Yes" : "No";
  }

  const text = Array.isArray(raw) ? raw.join(", ") : String(raw).trim();
  if (!text) return "—";

  if (unit && unit.trim() && !text.toLowerCase().includes(unit.trim().toLowerCase())) {
    return `${text} ${unit.trim()}`;
  }
  return text;
}

export function buildComparisonMatrixRows(
  attributes: ComparableAttributeLike[],
  products: CompareProductLike[]
): Array<{
  attribute: ComparableAttributeLike;
  values: string[];
}> {
  const selected = selectComparableAttributesForProducts(attributes, products);
  return selected.map((attribute) => ({
    attribute,
    values: products.map((product) =>
      extractComparisonAttributeValue(
        product,
        attribute.source_field,
        attribute.unit
      )
    ),
  }));
}
