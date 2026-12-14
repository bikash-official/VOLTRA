import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { FINANCE_OPS_MODULE } from "../../../../modules/finance-ops";
import { InvoiceStatus } from "../../../../modules/finance-ops/models";
import FinanceOpsModuleService from "../../../../modules/finance-ops/service";
import { updateInvoiceStatusWorkflow } from "../../../../workflows/finance-ops/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const financeOps: FinanceOpsModuleService =
    req.scope.resolve(FINANCE_OPS_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const invoice = await financeOps
    .retrieveInvoiceRecord(req.params.id)
    .catch(() => null);
  if (!invoice) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Invoice ${req.params.id} not found.`
    );
  }

  const [{ data: orders }, refunds] = await Promise.all([
    query.graph({
      entity: "order",
      fields: ["id", "display_id", "email", "shipping_address.*"],
      filters: { id: invoice.order_id },
    }),
    financeOps.listCorewaveRefundRecords({ order_id: invoice.order_id }),
  ]);

  res.json({
    invoice,
    order: (orders as any[])[0] ?? null,
    refunds,
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const body = (req.validatedBody ?? req.body ?? {}) as { status: InvoiceStatus };
  const { result } = await updateInvoiceStatusWorkflow(req.scope).run({
    input: { id: req.params.id, status: body.status },
  });
  res.json({ invoice: result });
};
