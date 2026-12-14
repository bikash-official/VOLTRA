import { AsyncLocalStorage } from "node:async_hooks";
import { MedusaContainer } from "@medusajs/framework";
import { Modules } from "@medusajs/framework/utils";

export interface AuditRequestContext {
  requestId: string;
  source?: "http" | "subscriber";
  actorId?: string;
  actorEmail?: string | null;
  actorRole?: string;
  ip?: string | null;
  userAgent?: string | null;
}

const auditAsyncStorage = new AsyncLocalStorage<AuditRequestContext>();

// Short-lived HTTP-to-EventBus correlation index so async core events
// (e.g. product.updated on Redis) deduplicate against the originating HTTP request_id.
const recentHttpMutations = new Map<
  string,
  { requestId: string; expiresAt: number }
>();

const CORRELATION_TTL_MS = 15_000;

function pruneCorrelations(now = Date.now()) {
  if (recentHttpMutations.size < 200) return;
  for (const [k, v] of recentHttpMutations.entries()) {
    if (v.expiresAt <= now) {
      recentHttpMutations.delete(k);
    }
  }
}

export function markHttpAuditCorrelation(
  resourceType: string,
  resourceId: string | null | undefined,
  requestId: string
): void {
  if (!resourceId || !requestId) return;
  const now = Date.now();
  pruneCorrelations(now);
  recentHttpMutations.set(`${resourceType}:${resourceId}`, {
    requestId,
    expiresAt: now + CORRELATION_TTL_MS,
  });
}

export function getHttpAuditCorrelation(
  resourceType: string,
  resourceId: string | null | undefined
): string | null {
  if (!resourceId) return null;
  const key = `${resourceType}:${resourceId}`;
  const found = recentHttpMutations.get(key);
  if (!found) return null;
  if (found.expiresAt <= Date.now()) {
    recentHttpMutations.delete(key);
    return null;
  }
  return found.requestId;
}

export function runWithAuditContext<T>(
  ctx: AuditRequestContext,
  fn: () => T
): T {
  return auditAsyncStorage.run(ctx, fn);
}

export function getAuditRequestContext(): AuditRequestContext | undefined {
  return auditAsyncStorage.getStore();
}

export function updateAuditRequestContext(
  partial: Partial<AuditRequestContext>
): void {
  const store = auditAsyncStorage.getStore();
  if (!store) return;
  Object.assign(store, partial);
}

export async function emitAuditableEvent(
  container: MedusaContainer,
  name: string,
  data: Record<string, unknown>
): Promise<void> {
  try {
    const eventBus = container.resolve(Modules.EVENT_BUS) as {
      emit?: (event: {
        name: string;
        data: Record<string, unknown>;
      }) => Promise<void>;
    } | null;

    if (!eventBus || typeof eventBus.emit !== "function") {
      return;
    }

    const ctx = getAuditRequestContext();
    const enriched: Record<string, unknown> = {
      ...data,
      request_id:
        (typeof data.request_id === "string" && data.request_id) ||
        ctx?.requestId ||
        undefined,
      actor_id:
        (typeof data.actor_id === "string" && data.actor_id) ||
        ctx?.actorId ||
        undefined,
      actor_email:
        (typeof data.actor_email === "string" && data.actor_email) ||
        ctx?.actorEmail ||
        undefined,
      actor_role:
        (typeof data.actor_role === "string" && data.actor_role) ||
        ctx?.actorRole ||
        undefined,
    };

    await eventBus.emit({
      name,
      data: enriched,
    });
  } catch {
    // Non-fatal in case EventBus is disabled in isolated test contexts.
  }
}
