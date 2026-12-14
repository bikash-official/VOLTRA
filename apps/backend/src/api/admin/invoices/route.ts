import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { FINANCE_OPS_MODULE } from "../../../modules/finance-ops";
import FinanceOpsModuleService from "../../../modules/finance-ops/service";
import { generateInvoiceForOrderWorkflow } from "../../../workflows/finance-ops/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const financeOps: FinanceOpsModuleService =
    req.scope.resolve(FINANCE_OPS_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const [invoices, { data: orders }] = await Promise.all([
    financeOps.listInvoiceRecords({}, { order: { issued_at: "DESC" } }),
    query.graph({
      entity: "order",
      fields: ["id", "display_id", "email"],
    }),
  ]);

  const ordMap = new Map((orders as any[]).map((o) => [o.id, o]));
  res.json({
    invoices: invoices.map((inv) => ({
      ...inv,
      order_display_id: ordMap.get(inv.order_id)?.display_id ?? null,
      order_email: ordMap.get(inv.order_id)?.email ?? null,
    })),
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const body = (req.validatedBody ?? req.body ?? {}) as { order_id: string };
  const { result } = await generateInvoiceForOrderWorkflow(req.scope).run({
    input: { order_id: body.order_id },
  });
  res.status(201).json({ invoice: result });
};
