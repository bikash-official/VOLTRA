import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { BRAND_MODULE } from "../../../modules/brand";
import BrandModuleService from "../../../modules/brand/service";
import { sortBrandsForStore } from "../../../utils/brand-logic";
import { upsertBrandWorkflow } from "../../../workflows/brand/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const brandService: BrandModuleService = req.scope.resolve(BRAND_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const [brands, { data: products }] = await Promise.all([
    brandService.listBrands({}),
    query
      .graph({
        entity: "product",
        fields: ["id", "title", "handle", "metadata"],
      })
      .catch(() => ({ data: [] })),
  ]);

  const linkedProductsByBrand = new Map<string, string[]>();
  if (brands.length > 0) {
    const { data: linked } = await query
      .graph({
        entity: "corewave_brand",
        fields: ["id", "products.id"],
      })
      .catch(() => ({ data: [] }));
    for (const row of (linked ?? []) as any[]) {
      linkedProductsByBrand.set(
        row.id,
        (row.products ?? []).map((p: any) => p?.id).filter(Boolean)
      );
    }
  }

  const enriched = sortBrandsForStore(
    brands.map((b) => {
      const pids = linkedProductsByBrand.get(b.id) ?? [];
      return {
        ...b,
        product_ids: pids,
        product_count: pids.length,
      };
    })
  );

  res.json({
    brands: enriched,
    count: enriched.length,
    products: (products ?? []).map((p: any) => ({
      id: p.id,
      title: p.title,
      handle: p.handle,
      brand: p?.metadata?.brand ?? null,
    })),
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertBrandWorkflow(req.scope).run({
    input: req.body,
  });
  res.status(201).json({ brand: result });
};
