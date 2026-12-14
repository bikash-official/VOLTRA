import crypto from "node:crypto";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { refundPaymentWorkflow } from "@medusajs/medusa/core-flows";
import { emitAuditableEvent, getAuditRequestContext } from "../../lib/audit-context";
import { AUDIT_MODULE } from "../../modules/audit";
import AuditModuleService from "../../modules/audit/service";
import { FINANCE_OPS_MODULE } from "../../modules/finance-ops";
import {
  InvoiceStatus,
  RefundRecordStatus,
} from "../../modules/finance-ops/models";
import FinanceOpsModuleService from "../../modules/finance-ops/service";
import {
  roundAud,
  validatePartialRefundAmount,
} from "../../utils/after-sales-logic";
import { extractOrderTaxBreakdownAud } from "../../utils/gst-tax-report";

export interface InitiateRefundInput {
  order_id: string;
  payment_id?: string | null;
  rma_id?: string | null;
  amount_aud: number;
  reason_code: string;
  notes?: string | null;
  initiated_by?: string | null;
  idempotency_key?: string | null;
}

export interface UpsertRefundReasonInput {
  id?: string;
  code: string;
  label: string;
  description?: string | null;
  requires_rma?: boolean;
  is_active?: boolean;
}

export interface GenerateInvoiceInput {
  order_id: string;
}

export interface UpdateInvoiceStatusInput {
  id: string;
  status: InvoiceStatus;
}

const initiateRefundStep = createStep(
  "initiate-refund",
  async (input: InitiateRefundInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const financeOps: FinanceOpsModuleService =
      container.resolve(FINANCE_OPS_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);

    let pg: any = null;
    try {
      pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION);
    } catch {
      pg = null;
    }

    const executeRefund = async () => {
      const idemKey =
        typeof input.idempotency_key === "string" && input.idempotency_key.trim()
          ? input.idempotency_key.trim().slice(0, 128)
          : null;
      const idemAuditRequestId = idemKey
        ? `refund-idem:${input.order_id}:${idemKey}`
        : null;

      if (idemAuditRequestId) {
        const [existingAudit] = await auditService.listAuditEntries({
          request_id: idemAuditRequestId,
        });
        if (existingAudit?.resource_id) {
          const existingRefund = await financeOps
            .retrieveCorewaveRefundRecord(existingAudit.resource_id)
            .catch(() => null);
          if (existingRefund) {
            return existingRefund;
          }
        }
      }

      const {
        data: [order],
      } = await query.graph({
        entity: "order",
        fields: [
          "id",
          "display_id",
          "customer_id",
          "email",
          "currency_code",
          "payment_collections.id",
          "payment_collections.captured_amount",
          "payment_collections.payments.id",
          "payment_collections.payments.provider_id",
          "payment_collections.payments.amount",
          "payment_collections.payments.captured_at",
        ],
        filters: { id: input.order_id },
      });

      if (!order) {
        throw new MedusaError(
          MedusaError.Types.NOT_FOUND,
          `Order ${input.order_id} not found.`
        );
      }

      const paymentCollections = Array.isArray((order as any).payment_collections)
        ? (order as any).payment_collections
        : [];
      const allPayments = paymentCollections.flatMap((pc: any) =>
        (pc?.payments ?? []).map((p: any) => ({
          ...p,
          payment_collection_id: pc.id,
          pc_captured_amount: Number(pc.captured_amount ?? 0),
        }))
      );

      const targetPayment = input.payment_id
        ? allPayments.find((p: any) => p.id === input.payment_id)
        : allPayments.find(
            (p: any) => Boolean(p.captured_at) || Number(p.pc_captured_amount) > 0
          ) ?? allPayments[0];

      if (!targetPayment) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "Order has no captured payment available for refund."
        );
      }

      const capturedAmountAud =
        Number(targetPayment.pc_captured_amount ?? 0) > 0
          ? Number(targetPayment.pc_captured_amount)
          : targetPayment.captured_at
            ? Number(targetPayment.amount ?? 0)
            : 0;

      const existingRefunds = await financeOps.listCorewaveRefundRecords({
        order_id: input.order_id,
        status: RefundRecordStatus.CAPTURED,
      });

      const validation = validatePartialRefundAmount(
        {
          capturedPaymentAmountAud: capturedAmountAud,
          existingRefundsAud: existingRefunds.map((r) => Number(r.amount_aud ?? 0)),
        },
        input.amount_aud
      );

      if (!validation.ok) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          validation.error || "Invalid refund amount."
        );
      }

      const [reasonRow] = await financeOps.listCorewaveRefundReasons({
        code: input.reason_code,
      });
      const reasonLabel = reasonRow?.label || input.reason_code;

      const reqAmt = roundAud(input.amount_aud);
      let providerId = targetPayment.provider_id || "mock_corewave_refund";

      const isExternalGateway =
        typeof providerId === "string" &&
        !providerId.includes("system_default") &&
        !providerId.startsWith("mock_");

      try {
        await refundPaymentWorkflow(container).run({
          input: {
            payment_id: targetPayment.id,
            amount: reqAmt,
            note: `${reasonLabel}${input.notes ? `: ${input.notes}` : ""}`,
          },
        });
      } catch (err: any) {
        if (isExternalGateway) {
          logger.error(
            `[finance-ops] External payment gateway refund failed (${providerId}, payment ${targetPayment.id}): ${err?.message || "unknown error"}`
          );
          throw new MedusaError(
            MedusaError.Types.PAYMENT_AUTHORIZATION_ERROR,
            `Payment gateway refund failed (${providerId}): ${err?.message || "Unable to process refund"}`
          );
        }
        providerId = `mock_intent:${providerId}`;
        logger.info(
          `[finance-ops] Recorded local sandbox refund intent for payment ${targetPayment.id}: ${err?.message || "local-provider"}`
        );
      }

      const now = new Date();
      const refundNumber = `RFN-${now.getUTCFullYear()}-${crypto
        .randomBytes(3)
        .toString("hex")
        .toUpperCase()}`;

      const created = await financeOps.createCorewaveRefundRecords({
        refund_number: refundNumber,
        order_id: order.id,
        payment_id: targetPayment.id,
        payment_collection_id: targetPayment.payment_collection_id ?? null,
        rma_id: input.rma_id ?? null,
        customer_id: (order as any).customer_id ?? null,
        reason_code: input.reason_code,
        reason_label: reasonLabel,
        amount_aud: reqAmt,
        currency_code: String((order as any).currency_code || "aud").toLowerCase(),
        status: RefundRecordStatus.CAPTURED,
        provider_id: providerId,
        notes: input.notes ?? null,
        initiated_by: input.initiated_by ?? null,
        captured_at: now,
        customer_notified_at: now,
      });

      await link
        .create({
          [Modules.ORDER]: { order_id: order.id },
          [FINANCE_OPS_MODULE]: { corewave_refund_record_id: created.id },
        })
        .catch(() => undefined);

      const [invoice] = await financeOps.listInvoiceRecords({
        order_id: order.id,
      });
      if (invoice) {
        const nextRefundedTotal = roundAud(
          Number(invoice.refunded_total_aud ?? 0) + reqAmt
        );
        await financeOps.updateInvoiceRecords({
          id: invoice.id,
          refunded_total_aud: nextRefundedTotal,
        });
      }

      const reqCtx = getAuditRequestContext();
      await auditService.record({
        actor_id: reqCtx?.actorId || input.initiated_by || "system",
        actor_email: reqCtx?.actorEmail || input.initiated_by || null,
        actor_role: reqCtx?.actorRole || "finance_manager",
        action: "refund.captured",
        resource_type: "refund",
        resource_id: created.id,
        before: {
          already_refunded_aud: validation.already_refunded_aud,
        },
        after: {
          refund_id: created.id,
          refund_number: refundNumber,
          order_id: order.id,
          payment_id: targetPayment.id,
          amount_aud: reqAmt,
          reason_code: input.reason_code,
          rma_id: input.rma_id ?? null,
          remaining_refundable_aud: validation.remaining_refundable_aud,
          idempotency_key: idemKey,
        },
        ip: reqCtx?.ip || null,
        user_agent: reqCtx?.userAgent || "initiate-refund-workflow",
        request_id:
          idemAuditRequestId ??
          (reqCtx?.requestId
            ? `${reqCtx.requestId}:refund:${created.id}`
            : `refund:${created.id}`),
      });

      await emitAuditableEvent(container, "payment.refunded", {
        id: targetPayment.id,
        order_id: order.id,
        refund_id: created.id,
        amount_aud: reqAmt,
      });

      logger.info(
        `[finance-ops] Customer ${(order as any).email || order.id} notified (mock email) of ${refundNumber} ($${reqAmt.toFixed(2)} AUD).`
      );

      return created;
    };

    const created =
      pg && typeof pg.transaction === "function"
        ? await pg.transaction(async (trx: any) => {
            await trx.raw("SELECT pg_advisory_xact_lock(hashtext(?))", [
              `cw_refund:${input.order_id}`,
            ]);
            return executeRefund();
          })
        : await executeRefund();

    return new StepResponse(created);
  }
);

export const initiateRefundWorkflow = createWorkflow(
  "initiate-refund",
  (input: InitiateRefundInput) =>
    new WorkflowResponse(initiateRefundStep(input))
);

const upsertRefundReasonStep = createStep(
  "upsert-refund-reason",
  async (input: UpsertRefundReasonInput, { container }) => {
    const financeOps: FinanceOpsModuleService =
      container.resolve(FINANCE_OPS_MODULE);
    const code = input.code.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_");
    if (!code || !input.label.trim()) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Reason code and label are required."
      );
    }

    const existing = input.id
      ? await financeOps.retrieveCorewaveRefundReason(input.id).catch(() => null)
      : (await financeOps.listCorewaveRefundReasons({ code }))[0] ?? null;

    if (existing) {
      const updated = await financeOps.updateCorewaveRefundReasons({
        id: existing.id,
        code,
        label: input.label.trim(),
        description: input.description ?? existing.description ?? null,
        requires_rma:
          input.requires_rma !== undefined
            ? Boolean(input.requires_rma)
            : existing.requires_rma,
        is_active:
          input.is_active !== undefined
            ? Boolean(input.is_active)
            : existing.is_active,
      });
      return new StepResponse(updated);
    }

    const created = await financeOps.createCorewaveRefundReasons({
      code,
      label: input.label.trim(),
      description: input.description ?? null,
      requires_rma: Boolean(input.requires_rma),
      is_active: input.is_active !== false,
    });
    return new StepResponse(created);
  }
);

export const upsertRefundReasonWorkflow = createWorkflow(
  "upsert-refund-reason",
  (input: UpsertRefundReasonInput) =>
    new WorkflowResponse(upsertRefundReasonStep(input))
);

const generateInvoiceForOrderStep = createStep(
  "generate-invoice-for-order",
  async (input: GenerateInvoiceInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const financeOps: FinanceOpsModuleService =
      container.resolve(FINANCE_OPS_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);

    const [existing] = await financeOps.listInvoiceRecords({
      order_id: input.order_id,
    });
    if (existing) {
      return new StepResponse(existing);
    }

    const {
      data: [order],
    } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "customer_id",
        "currency_code",
        "created_at",
        "subtotal",
        "tax_total",
        "total",
        "items.id",
        "items.title",
        "items.variant_sku",
        "items.quantity",
        "items.unit_price",
        "items.subtotal",
        "items.tax_total",
        "items.total",
        "items.tax_lines.id",
        "items.tax_lines.code",
        "items.tax_lines.rate",
        "items.tax_lines.total",
        "shipping_methods.id",
        "shipping_methods.name",
        "shipping_methods.subtotal",
        "shipping_methods.tax_total",
        "shipping_methods.total",
        "shipping_methods.tax_lines.id",
        "shipping_methods.tax_lines.code",
        "shipping_methods.tax_lines.rate",
        "shipping_methods.tax_lines.total",
        "payment_collections.captured_amount",
        "payment_collections.payments.captured_at",
      ],
      filters: { id: input.order_id },
    });

    if (!order) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Order ${input.order_id} not found for invoice generation.`
      );
    }

    const issuedAt = new Date((order as any).created_at || Date.now());
    const dueAt = new Date(issuedAt.getTime() + 14 * 24 * 60 * 60 * 1000);
    const invoiceNumber = await financeOps.allocateNextInvoiceNumber(
      issuedAt.getUTCFullYear()
    );

    const breakdown = extractOrderTaxBreakdownAud(order as any);
    const paymentCols = Array.isArray((order as any).payment_collections)
      ? (order as any).payment_collections
      : [];
    const isPaid = paymentCols.some(
      (pc: any) =>
        Number(pc?.captured_amount ?? 0) > 0 ||
        (pc?.payments ?? []).some((p: any) => Boolean(p?.captured_at))
    );

    const lineItems = ((order as any).items ?? []).map((it: any) => ({
      id: it.id,
      title: it.title,
      sku: it.variant_sku ?? null,
      quantity: Number(it.quantity ?? 1),
      unit_price_aud: roundAud(Number(it.unit_price ?? 0)),
      subtotal_aud: roundAud(Number(it.subtotal ?? 0)),
      tax_total_aud: roundAud(Number(it.tax_total ?? 0)),
      total_aud: roundAud(Number(it.total ?? 0)),
    }));

    const existingRefunds = await financeOps.listCorewaveRefundRecords({
      order_id: order.id,
      status: RefundRecordStatus.CAPTURED,
    });
    const refundedTotal = roundAud(
      existingRefunds.reduce((s, r) => s + Number(r.amount_aud ?? 0), 0)
    );

    const created = await financeOps.createInvoiceRecords({
      invoice_number: invoiceNumber,
      order_id: order.id,
      customer_id: (order as any).customer_id ?? null,
      status: isPaid ? InvoiceStatus.PAID : InvoiceStatus.ISSUED,
      issued_at: issuedAt,
      due_at: dueAt,
      line_items: lineItems as unknown as Record<string, unknown>,
      tax_breakdown: breakdown as unknown as Record<string, unknown>,
      subtotal_aud: roundAud(
        Number((order as any).subtotal ?? breakdown.taxable_subtotal_aud + breakdown.gst_exempt_subtotal_aud)
      ),
      tax_total_aud: roundAud(
        Number((order as any).tax_total ?? breakdown.gst_collected_aud)
      ),
      refunded_total_aud: refundedTotal,
      total_aud: roundAud(
        Number((order as any).total ?? breakdown.gross_inc_gst_aud)
      ),
      currency_code: String((order as any).currency_code || "aud").toLowerCase(),
    });

    await link
      .create({
        [Modules.ORDER]: { order_id: order.id },
        [FINANCE_OPS_MODULE]: { invoice_record_id: created.id },
      })
      .catch(() => undefined);

    const reqCtx = getAuditRequestContext();
    await auditService.record({
      actor_id: reqCtx?.actorId || "system",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "system",
      action: "invoice.generated",
      resource_type: "invoice",
      resource_id: created.id,
      before: null,
      after: {
        invoice_number: created.invoice_number,
        order_id: created.order_id,
        status: created.status,
        total_aud: created.total_aud,
      },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "generate-invoice-workflow",
      request_id: `invoice:${created.order_id}`,
    });

    return new StepResponse(created);
  }
);

export const generateInvoiceForOrderWorkflow = createWorkflow(
  "generate-invoice-for-order",
  (input: GenerateInvoiceInput) =>
    new WorkflowResponse(generateInvoiceForOrderStep(input))
);

const updateInvoiceStatusStep = createStep(
  "update-invoice-status",
  async (input: UpdateInvoiceStatusInput, { container }) => {
    const financeOps: FinanceOpsModuleService =
      container.resolve(FINANCE_OPS_MODULE);
    const existing = await financeOps
      .retrieveInvoiceRecord(input.id)
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Invoice ${input.id} not found.`
      );
    }

    const updated = await financeOps.updateInvoiceRecords({
      id: existing.id,
      status: input.status,
    });
    return new StepResponse(updated);
  }
);

export const updateInvoiceStatusWorkflow = createWorkflow(
  "update-invoice-status",
  (input: UpdateInvoiceStatusInput) =>
    new WorkflowResponse(updateInvoiceStatusStep(input))
);

const deleteRefundReasonStep = createStep(
  "delete-refund-reason",
  async (input: { id: string }, { container }) => {
    const financeOps: FinanceOpsModuleService =
      container.resolve(FINANCE_OPS_MODULE);
    const existing = await financeOps
      .retrieveCorewaveRefundReason(input.id)
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Refund reason ${input.id} not found.`
      );
    }
    await financeOps.softDeleteCorewaveRefundReasons([input.id]);
    return new StepResponse({ id: input.id, deleted: true });
  }
);

export const deleteRefundReasonWorkflow = createWorkflow(
  "delete-refund-reason",
  (input: { id: string }) => new WorkflowResponse(deleteRefundReasonStep(input))
);
