import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { FINANCE_OPS_MODULE } from "../../../../../modules/finance-ops";
import FinanceOpsModuleService from "../../../../../modules/finance-ops/service";
import { generateInvoiceForOrderWorkflow } from "../../../../../workflows/finance-ops/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const customerId = req.auth_context?.actor_id;
  if (!customerId) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Customer authentication required."
    );
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const financeOps: FinanceOpsModuleService =
    req.scope.resolve(FINANCE_OPS_MODULE);

  const {
    data: [order],
  } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "customer_id"],
    filters: { id: req.params.id },
  });

  if (!order) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Order ${req.params.id} not found.`
    );
  }

  if ((order as any).customer_id !== customerId) {
    return res
      .status(403)
      .json({ message: "Forbidden: order does not belong to your account." });
  }

  let [invoice] = await financeOps.listInvoiceRecords({ order_id: order.id });
  if (!invoice) {
    const { result } = await generateInvoiceForOrderWorkflow(req.scope).run({
      input: { order_id: order.id },
    });
    invoice = result as any;
  }

  const refunds = await financeOps.listCorewaveRefundRecords(
    { order_id: order.id },
    { order: { created_at: "DESC" } }
  );

  res.status(200).json({ invoice, refunds });
};
