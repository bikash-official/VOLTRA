import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { BRAND_MODULE } from "../../../../modules/brand";
import BrandModuleService from "../../../../modules/brand/service";
import { slugifyBrandHandle } from "../../../../utils/brand-logic";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const brandService: BrandModuleService = req.scope.resolve(BRAND_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const handle = slugifyBrandHandle(req.params.handle || "");

  const [brand] = await brandService.listBrands({ handle });
  if (!brand) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Brand "${handle}" not found.`
    );
  }

  const [{ data: linked }, { data: allProducts }] = await Promise.all([
    query
      .graph({
        entity: "corewave_brand",
        fields: ["id", "products.id"],
        filters: { id: brand.id },
      })
      .catch(() => ({ data: [] })),
    query.graph({
      entity: "product",
      fields: ["id", "metadata"],
    }),
  ]);

  const idSet = new Set<string>();
  for (const p of linked?.[0]?.products ?? []) {
    if (p?.id) idSet.add(p.id);
  }
  for (const p of (allProducts ?? []) as any[]) {
    const raw = p?.metadata?.brand;
    if (typeof raw === "string" && slugifyBrandHandle(raw) === brand.handle) {
      idSet.add(p.id);
    }
  }

  res.json({
    brand: {
      ...brand,
      product_ids: Array.from(idSet),
      productCount: idSet.size,
    },
  });
};
