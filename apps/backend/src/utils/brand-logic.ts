export interface BrandSeoMeta {
  title?: string | null;
  description?: string | null;
  og_image?: string | null;
}

export interface BrandLike {
  id?: string;
  name: string;
  handle: string;
  logo_url?: string | null;
  description?: string | null;
  featured?: boolean;
  sort_order?: number | null;
  seo?: BrandSeoMeta | null;
  product_count?: number;
}

export function slugifyBrandHandle(name: string): string {
  const cleaned = String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "brand";
}

export function sortBrandsForStore<T extends Pick<BrandLike, "name" | "featured" | "sort_order">>(
  brands: T[],
  options: { featuredOnly?: boolean } = {}
): T[] {
  const filtered = options.featuredOnly
    ? brands.filter((b) => Boolean(b.featured))
    : [...brands];

  return filtered.sort((a, b) => {
    const orderA = Number(a.sort_order ?? 100);
    const orderB = Number(b.sort_order ?? 100);
    if (orderA !== orderB) return orderA - orderB;
    return a.name.localeCompare(b.name);
  });
}

export function buildBackfillBrandsFromProducts<
  P extends { id: string; metadata?: Record<string, unknown> | null },
>(
  products: P[],
  featuredHandles: ReadonlySet<string> = new Set([
    "corewave-graphics",
    "corewave-processors",
    "corewave-memory",
    "corewave-storage",
    "corewave-cooling",
    "corewave-cases",
    "corewave-power",
    "corewave-networking",
    "corewave-displays",
    "corewave-peripherals",
  ])
): Array<{
  name: string;
  handle: string;
  featured: boolean;
  sort_order: number;
  product_ids: string[];
}> {
  const byHandle = new Map<
    string,
    { name: string; handle: string; product_ids: string[] }
  >();

  for (const product of products) {
    const rawBrand = product.metadata?.brand;
    if (typeof rawBrand !== "string" || !rawBrand.trim()) continue;
    const name = rawBrand.trim();
    const handle = slugifyBrandHandle(name);
    const existing = byHandle.get(handle);
    if (existing) {
      if (!existing.product_ids.includes(product.id)) {
        existing.product_ids.push(product.id);
      }
    } else {
      byHandle.set(handle, {
        name,
        handle,
        product_ids: [product.id],
      });
    }
  }

  return Array.from(byHandle.values())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((entry, idx) => ({
      ...entry,
      featured: featuredHandles.has(entry.handle) || idx < 8,
      sort_order: (idx + 1) * 10,
    }));
}
