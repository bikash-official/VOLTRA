import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { PREBUILT_MODULE } from "../../../modules/prebuilt";
import PrebuiltModuleService from "../../../modules/prebuilt/service";
import { computePrebuiltTotalPriceAud } from "../../../utils/prebuilt-logic";
import { upsertPrebuiltRecipeWorkflow } from "../../../workflows/prebuilt/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const prebuilt: PrebuiltModuleService = req.scope.resolve(PREBUILT_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const [recipes, { data: variants }] = await Promise.all([
    prebuilt.listPrebuiltRecipes({}, { relations: ["items"] }),
    query
      .graph({
        entity: "product_variant",
        fields: [
          "id",
          "sku",
          "title",
          "metadata",
          "product.id",
          "product.title",
          "product.categories.handle",
        ],
      })
      .catch(() => ({ data: [] })),
  ]);

  const varById = new Map<string, any>(
    ((variants ?? []) as any[]).map((v) => [v.id, v])
  );

  const enriched = [...recipes]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((r: any) => ({
      ...r,
      total_price_aud: computePrebuiltTotalPriceAud(
        r.base_price_aud,
        r.assembly_service_fee
      ),
      items: (r.items ?? []).map((it: any) => {
        const v = varById.get(it.product_variant_id);
        return {
          ...it,
          sku: v?.sku ?? null,
          product_title: v?.product?.title || v?.title || "Component",
          variant_title: v?.title ?? null,
        };
      }),
    }));

  const variantOptions = ((variants ?? []) as any[])
    .filter((v) => !v?.metadata?.is_prebuilt)
    .map((v) => ({
      id: v.id,
      sku: v.sku || "",
      label: `${v.product?.title || "Product"} — ${v.title || v.sku || v.id}`,
      category_handle: v.product?.categories?.[0]?.handle ?? null,
    }));

  res.json({
    recipes: enriched,
    count: enriched.length,
    variants: variantOptions,
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertPrebuiltRecipeWorkflow(req.scope).run({
    input: req.body,
  });
  res.status(201).json({ recipe: result });
};
