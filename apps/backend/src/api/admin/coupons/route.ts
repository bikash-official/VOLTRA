import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { MARKETING_MODULE } from "../../../modules/marketing";
import MarketingModuleService from "../../../modules/marketing/service";
import { computeCouponEffectiveStatus } from "../../../utils/marketing-logic";
import { upsertCouponRuleWorkflow } from "../../../workflows/marketing/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const marketing: MarketingModuleService =
    req.scope.resolve(MARKETING_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const [coupons, { data: collections }] = await Promise.all([
    marketing.listCouponRules({}),
    query
      .graph({
        entity: "product_collection",
        fields: ["id", "title", "handle"],
      })
      .catch(() => ({ data: [] })),
  ]);

  const now = new Date();
  const sorted = [...coupons]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((c) => ({
      ...c,
      effective_status: computeCouponEffectiveStatus(c as any, now),
    }));

  res.json({
    coupons: sorted,
    count: sorted.length,
    collections: collections ?? [],
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertCouponRuleWorkflow(req.scope).run({
    input: req.body,
  });
  res.status(201).json({ coupon: result });
};
