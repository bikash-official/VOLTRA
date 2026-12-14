import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { MARKETING_MODULE } from "../../../../modules/marketing";
import MarketingModuleService from "../../../../modules/marketing/service";
import { computeCouponEffectiveStatus } from "../../../../utils/marketing-logic";
import {
  deleteCouponRuleWorkflow,
  upsertCouponRuleWorkflow,
} from "../../../../workflows/marketing/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const marketing: MarketingModuleService =
    req.scope.resolve(MARKETING_MODULE);
  const coupon = await marketing
    .retrieveCouponRule(req.params.id)
    .catch(() => null);
  if (!coupon) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Coupon ${req.params.id} not found.`
    );
  }
  const usages = await marketing.listCouponUsages({ coupon_id: coupon.id });
  res.json({
    coupon: {
      ...coupon,
      effective_status: computeCouponEffectiveStatus(coupon as any),
      usages,
    },
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertCouponRuleWorkflow(req.scope).run({
    input: { ...req.body, id: req.params.id },
  });
  res.json({ coupon: result });
};

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await deleteCouponRuleWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json(result);
};
