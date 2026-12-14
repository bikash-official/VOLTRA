import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { COMPARISON_MODULE } from "../../../../modules/comparison";
import ComparisonModuleService from "../../../../modules/comparison/service";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const comparison: ComparisonModuleService =
    req.scope.resolve(COMPARISON_MODULE);
  const categoryId =
    typeof req.query.category_id === "string" ? req.query.category_id.trim() : "";
  const categoryHandle =
    typeof req.query.category_handle === "string"
      ? req.query.category_handle.trim().toLowerCase()
      : "";

  const all = await comparison.listComparableAttributes({ enabled: true });
  const filtered = all
    .filter((attr) => {
      if (!categoryId && !categoryHandle) return true;
      if (!attr.category_id && !attr.category_handle) return true;
      if (categoryId && attr.category_id === categoryId) return true;
      if (
        categoryHandle &&
        attr.category_handle?.toLowerCase() === categoryHandle
      ) {
        return true;
      }
      return false;
    })
    .sort((a, b) => Number(a.sort_order ?? 10) - Number(b.sort_order ?? 10));

  res.json({ attributes: filtered, count: filtered.length });
};
