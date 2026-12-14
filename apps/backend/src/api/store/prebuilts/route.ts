import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { resolveVariantsAvailabilityFromContainer } from "../../../lib/inventory-availability";
import { PREBUILT_MODULE } from "../../../modules/prebuilt";
import { PrebuiltStatus } from "../../../modules/prebuilt/models";
import PrebuiltModuleService from "../../../modules/prebuilt/service";
import { computePrebuiltTotalPriceAud } from "../../../utils/prebuilt-logic";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const prebuilt: PrebuiltModuleService = req.scope.resolve(PREBUILT_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const category =
    typeof req.query.category === "string"
      ? req.query.category.trim().toLowerCase()
      : "";

  const recipes = await prebuilt.listPrebuiltRecipes(
    {
      status: PrebuiltStatus.PUBLISHED,
      ...(category ? { category: category as any } : {}),
    },
    { relations: ["items"] }
  );

  const allVariantIds = Array.from(
    new Set(
      recipes.flatMap((r: any) =>
        (r.items ?? []).map((it: any) => it.product_variant_id)
      )
    )
  ).filter(Boolean) as string[];

  const [{ data: variants }, availability] = await Promise.all([
    allVariantIds.length > 0
      ? query.graph({
          entity: "product_variant",
          fields: ["id", "title", "sku", "product.id", "product.title", "product.handle"],
          filters: { id: allVariantIds },
        })
      : Promise.resolve({ data: [] }),
    allVariantIds.length > 0
      ? resolveVariantsAvailabilityFromContainer(req.scope, allVariantIds)
      : Promise.resolve({} as Record<string, any>),
  ]);

  const variantById = new Map<string, any>(
    ((variants ?? []) as any[]).map((v) => [v.id, v])
  );

  const enriched = recipes.map((r: any) => {
    const items = (r.items ?? []).map((it: any) => {
      const v = variantById.get(it.product_variant_id);
      const av = availability[it.product_variant_id];
      return {
        ...it,
        sku: v?.sku ?? null,
        title: v?.product?.title || v?.title || "Component",
        variant_title: v?.title ?? null,
        availability_state: av?.state ?? "unknown",
        in_stock: Boolean(
          av?.can_purchase &&
            av.state !== "OUT_OF_STOCK" &&
            av.state !== "DISCONTINUED" &&
            (av.total_net_available >= Math.max(1, Number(it.qty ?? 1)) ||
              av.state === "AVAILABLE_AT_SUPPLIER" ||
              av.state === "PREORDER")
        ),
      };
    });

    const requiredInStock = items
      .filter((i: any) => i.required !== false)
      .every((i: any) => i.in_stock);

    return {
      ...r,
      total_price_aud: computePrebuiltTotalPriceAud(
        r.base_price_aud,
        r.assembly_service_fee
      ),
      all_components_in_stock: items.length > 0 && requiredInStock,
      items,
    };
  });

  res.json({ prebuilts: enriched, count: enriched.length });
};
