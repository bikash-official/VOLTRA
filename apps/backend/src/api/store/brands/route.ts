import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { BRAND_MODULE } from "../../../modules/brand";
import BrandModuleService from "../../../modules/brand/service";
import { slugifyBrandHandle, sortBrandsForStore } from "../../../utils/brand-logic";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const brandService: BrandModuleService = req.scope.resolve(BRAND_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const featuredOnly = req.query.featured === "true";

  const [brands, { data: products }] = await Promise.all([
    brandService.listBrands({}),
    query.graph({
      entity: "product",
      fields: ["id", "metadata"],
    }),
  ]);

  const linkedCounts = new Map<string, number>();
  if (brands.length > 0) {
    const { data: linked } = await query
      .graph({
        entity: "corewave_brand",
        fields: ["id", "products.id"],
      })
      .catch(() => ({ data: [] }));
    for (const row of (linked ?? []) as any[]) {
      linkedCounts.set(row.id, Array.isArray(row.products) ? row.products.length : 0);
    }
  }

  const metaCounts = new Map<string, number>();
  for (const p of (products ?? []) as any[]) {
    const raw = p?.metadata?.brand;
    if (typeof raw === "string" && raw.trim()) {
      const h = slugifyBrandHandle(raw);
      metaCounts.set(h, (metaCounts.get(h) ?? 0) + 1);
    }
  }

  const enriched = brands.map((b) => ({
    ...b,
    productCount: Math.max(linkedCounts.get(b.id) ?? 0, metaCounts.get(b.handle) ?? 0),
  }));

  const sorted = sortBrandsForStore(enriched, { featuredOnly });
  res.json({ brands: sorted, count: sorted.length });
};
