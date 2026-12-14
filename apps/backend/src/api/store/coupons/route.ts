import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { MARKETING_MODULE } from "../../../modules/marketing";
import MarketingModuleService from "../../../modules/marketing/service";
import { computeCouponEffectiveStatus } from "../../../utils/marketing-logic";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const marketing: MarketingModuleService =
    req.scope.resolve(MARKETING_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const collectionHandle =
    typeof req.query.collection === "string"
      ? req.query.collection.trim().toLowerCase()
      : "";

  let targetCollectionId: string | null = null;
  if (collectionHandle) {
    const { data: cols } = await query
      .graph({
        entity: "product_collection",
        fields: ["id", "handle"],
        filters: { handle: collectionHandle },
      })
      .catch(() => ({ data: [] }));
    targetCollectionId = cols?.[0]?.id ?? null;
  }

  const all = await marketing.listCouponRules({});
  const now = new Date();
  const activeCoupons = all
    .filter((c) => computeCouponEffectiveStatus(c as any, now) === "active")
    .filter((c) => {
      if (!collectionHandle) return true;
      if (c.scope === "all") return true;
      if (c.scope === "collection" && targetCollectionId) {
        const targets = Array.isArray(c.scope_target_ids)
          ? c.scope_target_ids.map(String)
          : [];
        return targets.includes(targetCollectionId);
      }
      return false;
    })
    .map((c) => ({
      id: c.id,
      code: c.code,
      description: c.description,
      type: c.type,
      value: c.value,
      scope: c.scope,
      min_order_aud: c.min_order_aud,
      starts_at: c.starts_at,
      ends_at: c.ends_at,
    }));

  res.json({ coupons: activeCoupons, count: activeCoupons.length });
};
