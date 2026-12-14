import crypto from "node:crypto";
import {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaResponse,
} from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { AUDIT_MODULE } from "../../modules/audit";
import AuditModuleService from "../../modules/audit/service";
import {
  markHttpAuditCorrelation,
  runWithAuditContext,
  updateAuditRequestContext,
} from "../../lib/audit-context";
import {
  captureResourceSnapshot,
  classifyAdminAuditTarget,
} from "../../lib/audit-snapshots";
import { normalizeStaffRole } from "../../lib/rbac";
import type { StaffActor } from "./authorize-roles";

const MUTATING_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);
const EXCLUDED_PREFIXES = ["/admin/audit", "/admin/auth", "/admin/me/"];

function sanitizeAuditObject(obj: unknown): Record<string, unknown> | null {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    return null;
  }
  const copy: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
    const lower = key.toLowerCase();
    if (
      lower.includes("password") ||
      lower.includes("secret") ||
      lower.includes("token") ||
      lower === "salt"
    ) {
      copy[key] = "[REDACTED]";
    } else if (val && typeof val === "object" && !Array.isArray(val)) {
      copy[key] = sanitizeAuditObject(val);
    } else {
      copy[key] = val;
    }
  }
  return copy;
}

function extractEntityIdFromPayload(payload: any): string | null {
  if (!payload || typeof payload !== "object") return null;
  const candidates = [
    payload.id,
    payload.product?.id,
    payload.variant?.id,
    payload.quote?.id,
    payload.approval?.id,
    payload.work_order?.id,
    payload.review?.id,
    payload.campaign?.id,
    payload.section?.id,
    payload.bundle?.id,
    payload.announcement?.id,
    payload.grading?.product_variant_id,
    payload.user?.id,
    payload.company?.id,
    payload.order?.id,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) {
      return c.trim();
    }
  }
  return null;
}

async function resolveActorForAudit(req: AuthenticatedMedusaRequest): Promise<{
  id: string;
  email: string | null;
  role: string;
}> {
  const existing = (req as any).staffActor as StaffActor | undefined;
  if (existing?.id) {
    return {
      id: existing.id,
      email: existing.email || null,
      role: existing.role,
    };
  }

  const actorId = req.auth_context?.actor_id;
  if (!actorId) {
    return { id: "anonymous", email: null, role: "unknown" };
  }

  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
    const {
      data: [user],
    } = await query.graph({
      entity: "user",
      fields: ["id", "email", "metadata"],
      filters: { id: actorId },
    });
    if (user) {
      const role =
        normalizeStaffRole(user.metadata?.role, {
          allowUnsetSuperAdmin: true,
        }) || "unknown";
      return {
        id: user.id,
        email: user.email || null,
        role,
      };
    }
  } catch {
    // Fallback below
  }

  return {
    id: actorId,
    email: null,
    role: String(req.auth_context?.actor_type || "user"),
  };
}

export const adminAuditMiddleware = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) => {
  const method = (req.method || "GET").toUpperCase();
  if (!MUTATING_METHODS.has(method)) {
    return next();
  }

  const cleanPath = (req.originalUrl || req.path || "").split("?")[0];
  if (EXCLUDED_PREFIXES.some((prefix) => cleanPath.startsWith(prefix))) {
    return next();
  }

  const headerReqId =
    typeof req.headers["x-request-id"] === "string" &&
    req.headers["x-request-id"].trim()
      ? req.headers["x-request-id"].trim()
      : null;
  const requestId = headerReqId || `req_${crypto.randomUUID()}`;

  const forwarded = req.headers["x-forwarded-for"];
  const ip =
    (typeof forwarded === "string"
      ? forwarded.split(",")[0]?.trim()
      : Array.isArray(forwarded)
        ? forwarded[0]
        : null) ||
    req.ip ||
    null;
  const userAgent =
    typeof req.headers["user-agent"] === "string"
      ? req.headers["user-agent"]
      : null;

  (req as any).auditRequestId = requestId;

  const target = classifyAdminAuditTarget(
    method,
    cleanPath,
    (req.body as Record<string, unknown> | undefined) ?? null
  );

  // Capture `before` state prior to running downstream handler
  const beforeSnapshot = target.resourceId
    ? await captureResourceSnapshot(
        req.scope,
        target.resourceType,
        target.resourceId
      )
    : null;

    // Propagate request_id across correlated entities so async queued EventBus
    // events (e.g. product.updated, product-variant.updated, inventory-level.updated)
    // deduplicate back to this exact Layer B audit row.
    const markAllHttpCorrelations = (rid: string | null) => {
      if (rid) {
        markHttpAuditCorrelation(target.resourceType, rid, requestId);
      }
      const p = req.params || {};
      if (typeof p.variant_id === "string" && p.variant_id) {
        markHttpAuditCorrelation("product_variant", p.variant_id, requestId);
      }
      if (typeof p.id === "string" && p.id) {
        markHttpAuditCorrelation(target.resourceType, p.id, requestId);
      }
      // Global middleware executes before route param parsing, so extract URL segment IDs directly
      const prodMatch = cleanPath.match(/\/admin\/products\/([^/]+)/);
      if (prodMatch?.[1]) {
        markHttpAuditCorrelation("product", prodMatch[1], requestId);
      }
      const varMatch = cleanPath.match(/\/variants\/([^/]+)/);
      if (varMatch?.[1]) {
        markHttpAuditCorrelation("product_variant", varMatch[1], requestId);
      }
      const invMatch = cleanPath.match(/\/admin\/inventory-items\/([^/]+)/);
      if (invMatch?.[1]) {
        markHttpAuditCorrelation("inventory_item", invMatch[1], requestId);
      }
    };
    markAllHttpCorrelations(target.resourceId);

  let auditStarted = false;
  let capturedBody: any = null;

  const originalJson = res.json.bind(res);
  const originalEnd = res.end.bind(res);

  const persistAuditOnce = async () => {
    if (auditStarted) return;
    auditStarted = true;

    // Never audit rejected / unauthorized / error requests
    if (res.statusCode < 200 || res.statusCode >= 400) {
      return;
    }

    // Also skip unauthenticated calls just in case
    if (!req.auth_context?.actor_id && !(req as any).staffActor) {
      return;
    }

    try {
      const resolvedTarget = classifyAdminAuditTarget(
        method,
        cleanPath,
        ((req as any).validatedBody ?? req.body ?? null) as
          | Record<string, unknown>
          | null
      );

      const finalResourceId =
        resolvedTarget.resourceId ||
        target.resourceId ||
        extractEntityIdFromPayload(capturedBody);

      if (finalResourceId) {
        markAllHttpCorrelations(finalResourceId);
      }
      if (capturedBody?.product?.id) {
        markHttpAuditCorrelation("product", capturedBody.product.id, requestId);
      }
      if (Array.isArray(capturedBody?.product?.variants)) {
        for (const v of capturedBody.product.variants) {
          if (v?.id) {
            markHttpAuditCorrelation("product_variant", v.id, requestId);
          }
        }
      }
      if (capturedBody?.variant?.id) {
        markHttpAuditCorrelation(
          "product_variant",
          capturedBody.variant.id,
          requestId
        );
        if (capturedBody.variant.product_id) {
          markHttpAuditCorrelation(
            "product",
            capturedBody.variant.product_id,
            requestId
          );
        }
      }

      const actor = await resolveActorForAudit(req);
      updateAuditRequestContext({
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
      });

      let afterSnapshot: Record<string, unknown> | null = null;
      if (method !== "DELETE" && finalResourceId) {
        afterSnapshot = await captureResourceSnapshot(
          req.scope,
          resolvedTarget.resourceType,
          finalResourceId
        );
      }

      if (!afterSnapshot) {
        if (method === "DELETE") {
          afterSnapshot = { deleted: true, id: finalResourceId };
        } else {
          const safeResponse = sanitizeAuditObject(capturedBody);
          const safeInput = sanitizeAuditObject(
            (req as any).validatedBody ?? req.body
          );
          afterSnapshot = safeResponse ?? safeInput;
        }
      }

      const fallbackBefore =
        beforeSnapshot ??
        (method === "DELETE" ? { deleted: false, id: finalResourceId } : null);

      const auditService: AuditModuleService =
        req.scope.resolve(AUDIT_MODULE);

      await auditService.record({
        actor_id: actor.id,
        actor_email: actor.email,
        actor_role: actor.role,
        action: resolvedTarget.action,
        resource_type: resolvedTarget.resourceType,
        resource_id: finalResourceId,
        before: fallbackBefore,
        after: afterSnapshot,
        ip,
        user_agent: userAgent,
        request_id: requestId,
      });
    } catch (err) {
      try {
        const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER);
        logger.warn(
          `[audit-middleware] Failed recording HTTP audit entry (${requestId}): ${
            (err as Error)?.message || String(err)
          }`
        );
      } catch {
        // Ignore logger error
      }
    }
  };

  (res as any).json = function auditedJson(body: any) {
    capturedBody = body;
    void persistAuditOnce().finally(() => {
      originalJson(body);
    });
    return res;
  };

  (res as any).end = function auditedEnd(chunk?: any, ...args: any[]) {
    if (!auditStarted) {
      void persistAuditOnce().finally(() => {
        originalEnd(chunk, ...args);
      });
      return res;
    }
    return originalEnd(chunk, ...args);
  };

  return runWithAuditContext(
    {
      requestId,
      source: "http",
      ip,
      userAgent,
    },
    () => next()
  );
};
