import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { FINANCE_OPS_MODULE } from "../../../../modules/finance-ops";
import FinanceOpsModuleService from "../../../../modules/finance-ops/service";
import { upsertRefundReasonWorkflow } from "../../../../workflows/finance-ops/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const financeOps: FinanceOpsModuleService =
    req.scope.resolve(FINANCE_OPS_MODULE);
  const reasons = await financeOps.listCorewaveRefundReasons(
    {},
    { order: { code: "ASC" } }
  );
  res.json({ reasons });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;
  const { result } = await upsertRefundReasonWorkflow(req.scope).run({
    input: {
      id: body.id,
      code: body.code,
      label: body.label,
      description: body.description ?? null,
      requires_rma: body.requires_rma,
      is_active: body.is_active,
    },
  });
  res.status(200).json({ reason: result });
};
