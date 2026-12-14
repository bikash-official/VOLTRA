import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { FINANCE_OPS_MODULE } from "../../../modules/finance-ops";
import { RefundRecordStatus } from "../../../modules/finance-ops/models";
import FinanceOpsModuleService from "../../../modules/finance-ops/service";
import { roundAud } from "../../../utils/after-sales-logic";
import { initiateRefundWorkflow } from "../../../workflows/finance-ops/workflows";
import type { StaffActor } from "../../middlewares/authorize-roles";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const financeOps: FinanceOpsModuleService =
    req.scope.resolve(FINANCE_OPS_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const [refunds, reasons, { data: orders }] = await Promise.all([
    financeOps.listCorewaveRefundRecords({}, { order: { created_at: "DESC" } }),
    financeOps.listCorewaveRefundReasons({}, { order: { code: "ASC" } }),
    query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "email",
        "currency_code",
        "total",
        "created_at",
        "payment_collections.id",
        "payment_collections.captured_amount",
        "payment_collections.payments.id",
        "payment_collections.payments.amount",
        "payment_collections.payments.captured_at",
      ],
    }),
  ]);

  const refundsByOrder = new Map<string, number>();
  for (const r of refunds) {
    if (r.status === RefundRecordStatus.CAPTURED) {
      refundsByOrder.set(
        r.order_id,
        roundAud((refundsByOrder.get(r.order_id) ?? 0) + Number(r.amount_aud ?? 0))
      );
    }
  }

  const orderMap = new Map((orders as any[]).map((o) => [o.id, o]));
  const eligibleOrders = (orders as any[])
    .map((o) => {
      const pcs = Array.isArray(o.payment_collections) ? o.payment_collections : [];
      const capturedPayments = pcs.flatMap((pc: any) =>
        (pc?.payments ?? [])
          .filter((p: any) => Boolean(p?.captured_at) || Number(pc?.captured_amount ?? 0) > 0)
          .map((p: any) => ({
            id: p.id,
            amount: Number(pc?.captured_amount || p?.amount || 0),
          }))
      );
      const capturedTotal = roundAud(
        pcs.reduce(
          (sum: number, pc: any) =>
            sum +
            Math.max(
              Number(pc?.captured_amount ?? 0),
              (pc?.payments ?? []).reduce(
                (ps: number, p: any) =>
                  ps + (p?.captured_at ? Number(p?.amount ?? 0) : 0),
                0
              )
            ),
          0
        )
      );
      const refundedTotal = refundsByOrder.get(o.id) ?? 0;
      const remaining = roundAud(Math.max(0, capturedTotal - refundedTotal));
      if (capturedTotal <= 0) return null;
      return {
        id: o.id,
        display_id: o.display_id,
        email: o.email ?? null,
        captured_total_aud: capturedTotal,
        refunded_total_aud: refundedTotal,
        remaining_refundable_aud: remaining,
        primary_payment_id: capturedPayments[0]?.id ?? null,
      };
    })
    .filter((o): o is NonNullable<typeof o> => Boolean(o));

  res.json({
    refunds: refunds.map((r) => ({
      ...r,
      order_display_id: orderMap.get(r.order_id)?.display_id ?? null,
      order_email: orderMap.get(r.order_id)?.email ?? null,
    })),
    reasons,
    eligible_orders: eligibleOrders,
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const actor = (req as any).staffActor as StaffActor | undefined;
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;
  const headerIdem = req.headers["idempotency-key"];
  const idempotencyKey =
    typeof headerIdem === "string" && headerIdem.trim()
      ? headerIdem.trim()
      : typeof body.idempotency_key === "string" && body.idempotency_key.trim()
        ? body.idempotency_key.trim()
        : null;

  const { result } = await initiateRefundWorkflow(req.scope).run({
    input: {
      order_id: body.order_id,
      payment_id: body.payment_id ?? null,
      rma_id: body.rma_id ?? null,
      amount_aud: Number(body.amount_aud),
      reason_code: body.reason_code,
      notes: body.notes ?? null,
      initiated_by: actor?.email || actor?.id || "finance-staff",
      idempotency_key: idempotencyKey,
    },
  });

  res.status(201).json({ refund: result });
};
