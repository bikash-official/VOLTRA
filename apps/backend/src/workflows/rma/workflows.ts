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
import { getAuditRequestContext } from "../../lib/audit-context";
import { ASSEMBLY_MODULE } from "../../modules/assembly";
import AssemblyModuleService from "../../modules/assembly/service";
import { AUDIT_MODULE } from "../../modules/audit";
import AuditModuleService from "../../modules/audit/service";
import { RMA_MODULE } from "../../modules/rma";
import { RmaStatus, RmaType } from "../../modules/rma/models";
import RmaModuleService from "../../modules/rma/service";
import { initiateRefundWorkflow } from "../finance-ops/workflows";

export interface CreateRmaInput {
  order_id: string;
  enforced_customer_id?: string | null;
  customer_id?: string | null;
  type: RmaType;
  reason: string;
  description?: string | null;
  serial_number?: string | null;
  refund_amount?: number | null;
  replacement_product_variant_id?: string | null;
  actor?: string;
  items: Array<{
    product_variant_id: string;
    sku?: string | null;
    title?: string | null;
    quantity: number;
    condition_received?: string | null;
    notes?: string | null;
  }>;
}

export interface TransitionRmaInput {
  id: string;
  status: RmaStatus;
  note?: string | null;
  technician_notes?: string | null;
  refund_amount?: number | null;
  refund_reason_code?: string | null;
  replacement_product_variant_id?: string | null;
  issue_refund?: boolean;
  actor?: string;
}

export async function lookupSerialInWorkshopQc(
  container: any,
  serialNumber: string | null | undefined,
  orderId?: string | null
) {
  const clean = typeof serialNumber === "string" ? serialNumber.trim() : "";
  if (!clean) return null;

  const assembly: AssemblyModuleService = container.resolve(ASSEMBLY_MODULE);
  const workOrders = await assembly.listAssemblyWorkOrders(
    orderId ? { order_id: orderId } : {}
  );

  for (const wo of workOrders) {
    const serials = (wo.serial_numbers ?? {}) as Record<string, string>;
    for (const [componentSlot, val] of Object.entries(serials)) {
      if (String(val || "").trim().toLowerCase() === clean.toLowerCase()) {
        return {
          work_order_id: wo.id,
          work_order_number: wo.order_display_id
            ? `WO-#${wo.order_display_id}`
            : wo.id,
          order_id: wo.order_id,
          component_slot: componentSlot,
          serial_number: val,
          qc_approved_at: wo.qc_approved_at ?? null,
          technician_id: wo.qc_approved_by ?? null,
        };
      }
    }
  }
  return null;
}

const createRmaStep = createStep(
  "create-rma",
  async (input: CreateRmaInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const rmaService: RmaModuleService = container.resolve(RMA_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);

    const {
      data: [order],
    } = await query.graph({
      entity: "order",
      fields: ["id", "customer_id", "items.variant_id", "items.title", "items.variant_sku", "items.quantity"],
      filters: { id: input.order_id },
    });

    if (!order) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Order ${input.order_id} not found.`
      );
    }

    if (
      input.enforced_customer_id &&
      (order as any).customer_id !== input.enforced_customer_id
    ) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Forbidden: you can only create an RMA for your own orders."
      );
    }

    const customerId =
      input.customer_id || (order as any).customer_id || input.enforced_customer_id || "";
    const resolvedItems =
      input.items.length > 0
        ? input.items
        : ((order as any).items ?? []).slice(0, 1).map((it: any) => ({
            product_variant_id: it.variant_id || "unknown_variant",
            sku: it.variant_sku ?? null,
            title: it.title ?? null,
            quantity: Number(it.quantity ?? 1),
          }));

    const rmaNumber = `RMA-${new Date().getUTCFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const serialMatch = await lookupSerialInWorkshopQc(
      container,
      input.serial_number,
      order.id
    );

    const created = await rmaService.createRMA({
      rma_number: rmaNumber,
      order_id: order.id,
      customer_id: customerId,
      type: input.type,
      reason: input.reason,
      description: input.description ?? null,
      serial_number: input.serial_number ?? null,
      refund_amount: input.refund_amount ?? null,
      replacement_product_variant_id: input.replacement_product_variant_id ?? null,
      actor: input.actor || customerId,
      items: resolvedItems,
    });

    await link
      .create({
        [Modules.ORDER]: { order_id: order.id },
        [RMA_MODULE]: { rma_id: created.id },
      })
      .catch(() => undefined);

    const reqCtx = getAuditRequestContext();
    await auditService.record({
      actor_id: reqCtx?.actorId || customerId || "system",
      actor_email: reqCtx?.actorEmail || null,
      actor_role:
        reqCtx?.actorRole || (input.enforced_customer_id ? "customer" : "support_agent"),
      action: "rma.created",
      resource_type: "rma",
      resource_id: created.id,
      before: null,
      after: {
        rma_number: created.rma_number,
        order_id: created.order_id,
        type: created.type,
        status: created.status,
        serial_verified_in_qc: Boolean(serialMatch),
      },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "create-rma-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:rma:${created.id}`
        : `rma:create:${created.id}`,
    });

    return new StepResponse({
      ...created,
      serial_lookup: serialMatch,
    });
  }
);

export const createRmaWorkflow = createWorkflow(
  "create-rma",
  (input: CreateRmaInput) => new WorkflowResponse(createRmaStep(input))
);

const transitionRmaStep = createStep(
  "transition-rma",
  async (input: TransitionRmaInput, { container }) => {
    const rmaService: RmaModuleService = container.resolve(RMA_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);

    const current = await rmaService
      .retrieveRma(input.id, { relations: ["items"] })
      .catch(() => null);
    if (!current) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `RMA ${input.id} not found.`
      );
    }

    const reqCtx = getAuditRequestContext();
    const actorLabel =
      input.actor || reqCtx?.actorEmail || reqCtx?.actorId || "support-staff";

    let refundRecordId = current.refund_record_id ?? null;
    const effectiveRefundAmount =
      input.refund_amount !== undefined
        ? input.refund_amount
        : current.refund_amount;

    let updated: any;
    if (input.status === RmaStatus.APPROVED) {
      updated = await rmaService.approveRMA(current.id, actorLabel, {
        note: input.note,
        technician_notes: input.technician_notes,
      });
    } else if (input.status === RmaStatus.IN_PROGRESS) {
      updated = await rmaService.startRMAProgress(current.id, actorLabel, {
        note: input.note,
        technician_notes: input.technician_notes,
      });
    } else if (input.status === RmaStatus.REJECTED) {
      updated = await rmaService.rejectRMA(current.id, actorLabel, {
        note: input.note,
        technician_notes: input.technician_notes,
      });
    } else if (input.status === RmaStatus.COMPLETED) {
      if (
        input.issue_refund &&
        effectiveRefundAmount &&
        effectiveRefundAmount > 0 &&
        !refundRecordId
      ) {
        const { result: refundRec } = await initiateRefundWorkflow(container).run({
          input: {
            order_id: current.order_id,
            rma_id: current.id,
            amount_aud: Number(effectiveRefundAmount),
            reason_code: input.refund_reason_code || "defective",
            notes: input.note || `Refund completed via ${current.rma_number}`,
            initiated_by: actorLabel,
          },
        });
        refundRecordId = (refundRec as any)?.id ?? null;
      }

      updated = await rmaService.completeRMA(current.id, actorLabel, {
        note: input.note,
        refund_amount: effectiveRefundAmount,
        refund_record_id: refundRecordId,
        replacement_product_variant_id:
          input.replacement_product_variant_id ??
          current.replacement_product_variant_id,
        technician_notes: input.technician_notes,
      });
    } else {
      updated = await rmaService.updateRmas({
        id: current.id,
        ...(input.technician_notes !== undefined
          ? { technician_notes: input.technician_notes }
          : {}),
        ...(input.refund_amount !== undefined
          ? { refund_amount: input.refund_amount }
          : {}),
        ...(input.replacement_product_variant_id !== undefined
          ? { replacement_product_variant_id: input.replacement_product_variant_id }
          : {}),
      });
    }

    await auditService.record({
      actor_id: reqCtx?.actorId || actorLabel,
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "support_agent",
      action: `rma.${input.status}`,
      resource_type: "rma",
      resource_id: current.id,
      before: {
        status: current.status,
        refund_amount: current.refund_amount,
        refund_record_id: current.refund_record_id,
      },
      after: {
        status: updated.status,
        refund_amount: updated.refund_amount,
        refund_record_id: updated.refund_record_id,
        replacement_product_variant_id: updated.replacement_product_variant_id,
        note: input.note ?? null,
      },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "transition-rma-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:rma_tr:${current.id}:${updated.status}`
        : `rma_tr:${current.id}:${Date.now()}`,
    });

    return new StepResponse(updated);
  }
);

export const transitionRmaWorkflow = createWorkflow(
  "transition-rma",
  (input: TransitionRmaInput) => new WorkflowResponse(transitionRmaStep(input))
);

const deleteRmaStep = createStep(
  "delete-rma",
  async (input: { id: string }, { container }) => {
    const rmaService: RmaModuleService = container.resolve(RMA_MODULE);
    const existing = await rmaService.retrieveRma(input.id).catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `RMA ${input.id} not found.`
      );
    }
    await rmaService.softDeleteRmas([input.id]);
    return new StepResponse({ id: input.id, deleted: true });
  }
);

export const deleteRmaWorkflow = createWorkflow(
  "delete-rma",
  (input: { id: string }) => new WorkflowResponse(deleteRmaStep(input))
);
