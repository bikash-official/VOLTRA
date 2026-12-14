import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { SubscriberArgs, SubscriberConfig } from "@medusajs/medusa";
import {
  getAuditRequestContext,
  getHttpAuditCorrelation,
} from "../lib/audit-context";
import { captureResourceSnapshot } from "../lib/audit-snapshots";
import { AUDIT_MODULE } from "../modules/audit";
import AuditModuleService from "../modules/audit/service";

interface AuditDomainPayload {
  id?: string;
  product_id?: string;
  quote_id?: string;
  order_id?: string;
  user_id?: string;
  inventory_item_id?: string;
  request_id?: string;
  actor_id?: string;
  actor_email?: string;
  actor_role?: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  [key: string]: unknown;
}

function mapEventToResource(
  eventName: string,
  data: AuditDomainPayload
): { resourceType: string; resourceId: string | null } {
  if (eventName.startsWith("product-variant")) {
    return {
      resourceType: "product_variant",
      resourceId: data.id || data.product_id || null,
    };
  }
  if (eventName.startsWith("product")) {
    return { resourceType: "product", resourceId: data.id || null };
  }
  if (eventName.startsWith("inventory")) {
    return {
      resourceType: "inventory_item",
      resourceId: data.inventory_item_id || data.id || null,
    };
  }
  if (eventName.startsWith("order")) {
    return {
      resourceType: "order",
      resourceId: data.id || data.order_id || null,
    };
  }
  if (eventName.startsWith("payment")) {
    return { resourceType: "payment", resourceId: data.id || null };
  }
  if (eventName.startsWith("quote")) {
    return {
      resourceType: "quote",
      resourceId: data.quote_id || data.id || null,
    };
  }
  if (eventName.startsWith("approval")) {
    return { resourceType: "approval", resourceId: data.id || null };
  }
  if (eventName.startsWith("assembly")) {
    return {
      resourceType: "assembly_work_order",
      resourceId: data.id || null,
    };
  }
  if (eventName.startsWith("review")) {
    return { resourceType: "product_review", resourceId: data.id || null };
  }
  if (eventName.startsWith("merchandising.campaign")) {
    return {
      resourceType: "merchandising_campaign",
      resourceId: data.id || null,
    };
  }
  if (eventName.startsWith("rma")) {
    return { resourceType: "rma", resourceId: data.id || null };
  }
  if (eventName.startsWith("support")) {
    return { resourceType: "support_ticket", resourceId: data.id || null };
  }
  if (eventName.startsWith("refund")) {
    return { resourceType: "refund", resourceId: data.id || null };
  }
  if (eventName.startsWith("invoice")) {
    return { resourceType: "invoice", resourceId: data.id || null };
  }
  if (eventName === "staff.role.changed") {
    return {
      resourceType: "user",
      resourceId: data.user_id || data.id || null,
    };
  }
  return { resourceType: "system", resourceId: data.id || null };
}

export default async function auditDomainEventsHandler({
  event,
  container,
}: SubscriberArgs<AuditDomainPayload>) {
  // When running synchronously inside an active /admin/* HTTP request, let Layer B
  // (adminAuditMiddleware) write the single rich entry (with before/after, IP, UA, actor_role).
  if (getAuditRequestContext()?.source === "http") {
    return;
  }

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const data = event.data || {};
  const { resourceType, resourceId } = mapEventToResource(event.name, data);

  try {
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);

    const correlatedHttpRequestId =
      (typeof data.request_id === "string" && data.request_id.trim()) ||
      getHttpAuditCorrelation(resourceType, resourceId) ||
      (data.product_id
        ? getHttpAuditCorrelation("product", data.product_id)
        : null) ||
      (resourceType === "product" && data.id
        ? getHttpAuditCorrelation("product", data.id)
        : null) ||
      (resourceType === "product_variant" && data.id
        ? getHttpAuditCorrelation("product_variant", data.id)
        : null);

    // Layer B (adminAuditMiddleware) owns HTTP-triggered /admin/* mutations; if this domain
    // event correlates to an active HTTP request_id, skip emitting a second duplicate row.
    if (correlatedHttpRequestId) {
      return;
    }

    // Deterministic event key when triggered outside an HTTP /admin/* call (e.g. storefront order.placed)
    const fallbackEventRequestId = `evt:${event.name}:${resourceId || "global"}:${Math.floor(Date.now() / 2000)}`;
    const requestId = fallbackEventRequestId;

    const afterSnapshot =
      data.after ??
      (resourceId
        ? await captureResourceSnapshot(container, resourceType, resourceId)
        : null);

    await auditService.record({
      actor_id:
        typeof data.actor_id === "string" && data.actor_id
          ? data.actor_id
          : "system",
      actor_email:
        typeof data.actor_email === "string" ? data.actor_email : null,
      actor_role:
        typeof data.actor_role === "string" && data.actor_role
          ? data.actor_role
          : "system",
      action: event.name,
      resource_type: resourceType,
      resource_id: resourceId,
      before:
        data.before && typeof data.before === "object" ? data.before : null,
      after:
        afterSnapshot && typeof afterSnapshot === "object"
          ? afterSnapshot
          : { event: event.name, id: resourceId },
      ip: null,
      user_agent: "domain-event-subscriber",
      request_id: requestId,
    });
  } catch (err: any) {
    logger.warn(
      `[audit-subscriber] Could not record domain event '${event.name}': ${
        err?.message || String(err)
      }`
    );
  }
}

export const config: SubscriberConfig = {
  event: [
    "product.updated",
    "product-variant.updated",
    "inventory.updated",
    "inventory-level.updated",
    "order.placed",
    "order.canceled",
    "payment.captured",
    "payment.refunded",
    "quote.approved",
    "quote.rejected",
    "approval.decided",
    "assembly.qc_approved",
    "assembly.ready_for_dispatch",
    "review.approved",
    "review.rejected",
    "merchandising.campaign.published",
    "staff.role.changed",
    "rma.created",
    "rma.approved",
    "rma.rejected",
    "rma.completed",
    "support.ticket.updated",
    "support.ticket.assigned",
    "refund.captured",
    "invoice.generated",
  ],
};
