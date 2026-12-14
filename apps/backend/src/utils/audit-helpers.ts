export interface RecordAuditEntryInput {
  actor_id: string;
  actor_email?: string | null;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  ip?: string | null;
  user_agent?: string | null;
  request_id?: string | null;
}

export interface NormalizedAuditEntryInput {
  actor_id: string;
  actor_email: string | null;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  ip: string | null;
  user_agent: string | null;
  request_id: string | null;
}

export interface AuditEntryRecord extends NormalizedAuditEntryInput {
  id: string;
  created_at?: Date | string;
}

export function normalizeAuditPayload(
  input: RecordAuditEntryInput
): NormalizedAuditEntryInput {
  const actorId = String(input.actor_id || "system").trim() || "system";
  const actorRole = String(input.actor_role || "system").trim() || "system";
  const action = String(input.action || "unknown").trim() || "unknown";
  const resourceType =
    String(input.resource_type || "unknown").trim() || "unknown";

  const trimNullable = (val: unknown, maxLen = 500): string | null => {
    if (typeof val !== "string") return null;
    const t = val.trim();
    if (!t) return null;
    return t.length > maxLen ? t.slice(0, maxLen) : t;
  };

  return {
    actor_id: actorId,
    actor_email: trimNullable(input.actor_email, 255),
    actor_role: actorRole,
    action,
    resource_type: resourceType,
    resource_id: trimNullable(input.resource_id, 255),
    before:
      input.before && typeof input.before === "object"
        ? (input.before as Record<string, unknown>)
        : null,
    after:
      input.after && typeof input.after === "object"
        ? (input.after as Record<string, unknown>)
        : null,
    ip: trimNullable(input.ip, 128),
    user_agent: trimNullable(input.user_agent, 500),
    request_id: trimNullable(input.request_id, 255),
  };
}

/**
 * Shared idempotency executor used both by AuditModuleService.record() and unit tests.
 * Ensures two writes sharing the same non-empty request_id produce exactly one entry.
 */
export async function recordIdempotentAuditEntry<T extends { id: string }>(
  input: RecordAuditEntryInput,
  repo: {
    findByRequestId: (requestId: string) => Promise<T | null>;
    insert: (normalized: NormalizedAuditEntryInput) => Promise<T>;
  }
): Promise<T> {
  const normalized = normalizeAuditPayload(input);

  if (normalized.request_id) {
    const existing = await repo.findByRequestId(normalized.request_id);
    if (existing) {
      return existing;
    }
  }

  try {
    return await repo.insert(normalized);
  } catch (err: any) {
    if (normalized.request_id) {
      const existingAfterRace = await repo.findByRequestId(
        normalized.request_id
      );
      if (existingAfterRace) {
        return existingAfterRace;
      }
    }
    throw err;
  }
}

export interface AuditDiffRow {
  path: string;
  before: unknown;
  after: unknown;
  changed: boolean;
}

function flattenObjectForDiff(
  obj: unknown,
  prefix = "",
  out: Record<string, unknown> = {}
): Record<string, unknown> {
  if (obj === null || obj === undefined) {
    if (prefix) out[prefix] = obj ?? null;
    return out;
  }
  if (Array.isArray(obj)) {
    if (obj.length === 0) {
      if (prefix) out[prefix] = [];
      return out;
    }
    obj.forEach((item, idx) => {
      const nextKey = prefix ? `${prefix}[${idx}]` : `[${idx}]`;
      if (item !== null && typeof item === "object") {
        flattenObjectForDiff(item, nextKey, out);
      } else {
        out[nextKey] = item;
      }
    });
    return out;
  }
  if (typeof obj === "object") {
    const entries = Object.entries(obj as Record<string, unknown>);
    if (entries.length === 0 && prefix) {
      out[prefix] = {};
      return out;
    }
    for (const [key, val] of entries) {
      const nextKey = prefix ? `${prefix}.${key}` : key;
      if (val !== null && typeof val === "object") {
        flattenObjectForDiff(val, nextKey, out);
      } else {
        out[nextKey] = val;
      }
    }
    return out;
  }
  if (prefix) out[prefix] = obj;
  return out;
}

export function computeBeforeAfterDiff(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined
): AuditDiffRow[] {
  const flatBefore = before ? flattenObjectForDiff(before) : {};
  const flatAfter = after ? flattenObjectForDiff(after) : {};
  const keys = Array.from(
    new Set([...Object.keys(flatBefore), ...Object.keys(flatAfter)])
  );

  return keys.map((path) => {
    const bVal = path in flatBefore ? flatBefore[path] : undefined;
    const aVal = path in flatAfter ? flatAfter[path] : undefined;
    const changed = JSON.stringify(bVal) !== JSON.stringify(aVal);
    return {
      path,
      before: bVal,
      after: aVal,
      changed,
    };
  });
}

function escapeCsvCell(value: unknown): string {
  const raw =
    value === null || value === undefined
      ? ""
      : typeof value === "string"
        ? value
        : JSON.stringify(value);
  // Protect spreadsheets against formula injection
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function formatAuditEntriesCsv(entries: AuditEntryRecord[]): string {
  const headers = [
    "id",
    "created_at",
    "actor_id",
    "actor_email",
    "actor_role",
    "action",
    "resource_type",
    "resource_id",
    "request_id",
    "ip",
    "before",
    "after",
  ];
  const lines = [headers.join(",")];
  for (const e of entries) {
    lines.push(
      [
        e.id,
        e.created_at instanceof Date
          ? e.created_at.toISOString()
          : (e.created_at ?? ""),
        e.actor_id,
        e.actor_email,
        e.actor_role,
        e.action,
        e.resource_type,
        e.resource_id,
        e.request_id,
        e.ip,
        e.before,
        e.after,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }
  return lines.join("\n");
}
