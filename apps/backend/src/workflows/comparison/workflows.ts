import { MedusaError } from "@medusajs/framework/utils";
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { getAuditRequestContext } from "../../lib/audit-context";
import { AUDIT_MODULE } from "../../modules/audit";
import AuditModuleService from "../../modules/audit/service";
import { COMPARISON_MODULE } from "../../modules/comparison";
import ComparisonModuleService from "../../modules/comparison/service";

export interface UpsertComparisonAttributeInput {
  id?: string;
  category_id?: string | null;
  category_handle?: string | null;
  label: string;
  source_field: string;
  unit?: string | null;
  sort_order?: number;
  enabled?: boolean;
}

const upsertComparisonAttributeStep = createStep(
  "upsert-comparison-attribute",
  async (input: UpsertComparisonAttributeInput, { container }) => {
    const comparison: ComparisonModuleService =
      container.resolve(COMPARISON_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const label = String(input.label || "").trim();
    const sourceField = String(input.source_field || "").trim();
    if (!label || !sourceField) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Attribute label and source_field are required."
      );
    }

    const existing = input.id
      ? await comparison.retrieveComparableAttribute(input.id).catch(() => null)
      : null;

    if (input.id && !existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Comparison attribute ${input.id} not found.`
      );
    }

    const payload = {
      category_id: input.category_id?.trim() || null,
      category_handle: input.category_handle?.trim().toLowerCase() || null,
      label,
      source_field: sourceField,
      unit: input.unit?.trim() || null,
      sort_order:
        input.sort_order !== undefined ? Number(input.sort_order) : 10,
      enabled: input.enabled !== undefined ? Boolean(input.enabled) : true,
    };

    const saved = existing
      ? await comparison.updateComparableAttributes({ id: existing.id, ...payload })
      : await comparison.createComparableAttributes(payload);

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: existing ? "comparison.attribute.update" : "comparison.attribute.create",
      resource_type: "comparable_attribute",
      resource_id: saved.id,
      before: existing
        ? {
            label: existing.label,
            source_field: existing.source_field,
            enabled: existing.enabled,
            sort_order: existing.sort_order,
          }
        : null,
      after: {
        category_id: saved.category_id,
        category_handle: saved.category_handle,
        label: saved.label,
        source_field: saved.source_field,
        enabled: saved.enabled,
        sort_order: saved.sort_order,
      },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "comparison-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:cmpa:${saved.id}`
        : `cmpa:${saved.id}:${Date.now()}`,
    });

    return new StepResponse(saved);
  }
);

export const upsertComparisonAttributeWorkflow = createWorkflow(
  "upsert-comparison-attribute",
  (input: UpsertComparisonAttributeInput) =>
    new WorkflowResponse(upsertComparisonAttributeStep(input))
);

const deleteComparisonAttributeStep = createStep(
  "delete-comparison-attribute",
  async (input: { id: string }, { container }) => {
    const comparison: ComparisonModuleService =
      container.resolve(COMPARISON_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const existing = await comparison
      .retrieveComparableAttribute(input.id)
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Comparison attribute ${input.id} not found.`
      );
    }

    await comparison.deleteComparableAttributes([existing.id]);

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: "comparison.attribute.delete",
      resource_type: "comparable_attribute",
      resource_id: existing.id,
      before: { label: existing.label, source_field: existing.source_field },
      after: null,
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "comparison-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:cmpa_del:${existing.id}`
        : `cmpa_del:${existing.id}:${Date.now()}`,
    });

    return new StepResponse({ id: existing.id, deleted: true });
  }
);

export const deleteComparisonAttributeWorkflow = createWorkflow(
  "delete-comparison-attribute",
  (input: { id: string }) =>
    new WorkflowResponse(deleteComparisonAttributeStep(input))
);
