import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { FINANCE_OPS_MODULE } from "../../../../modules/finance-ops";
import FinanceOpsModuleService from "../../../../modules/finance-ops/service";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const financeOps: FinanceOpsModuleService =
    req.scope.resolve(FINANCE_OPS_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const refund = await financeOps
    .retrieveCorewaveRefundRecord(req.params.id)
    .catch(() => null);
  if (!refund) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Refund ${req.params.id} not found.`
    );
  }

  const {
    data: [order],
  } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "email", "total", "currency_code"],
    filters: { id: refund.order_id },
  });

  res.json({ refund, order: order ?? null });
};
