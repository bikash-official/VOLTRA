import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { COMPARISON_MODULE } from "../../../modules/comparison";
import ComparisonModuleService from "../../../modules/comparison/service";
import { upsertComparisonAttributeWorkflow } from "../../../workflows/comparison/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const comparison: ComparisonModuleService =
    req.scope.resolve(COMPARISON_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const [attributes, { data: categories }] = await Promise.all([
    comparison.listComparableAttributes({}),
    query
      .graph({
        entity: "product_category",
        fields: ["id", "name", "handle"],
      })
      .catch(() => ({ data: [] })),
  ]);

  const sorted = [...attributes].sort((a, b) => {
    const catA = a.category_handle || "";
    const catB = b.category_handle || "";
    if (catA !== catB) return catA.localeCompare(catB);
    return Number(a.sort_order ?? 10) - Number(b.sort_order ?? 10);
  });

  res.json({
    attributes: sorted,
    count: sorted.length,
    categories: categories ?? [],
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertComparisonAttributeWorkflow(req.scope).run({
    input: req.body,
  });
  res.status(201).json({ attribute: result });
};
