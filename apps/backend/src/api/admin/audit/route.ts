import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { AUDIT_MODULE } from "../../../modules/audit";
import AuditModuleService from "../../../modules/audit/service";
import {
  AuditEntryRecord,
  formatAuditEntriesCsv,
} from "../../../utils/audit-helpers";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const auditService: AuditModuleService = req.scope.resolve(AUDIT_MODULE);

  const actor =
    typeof req.query.actor === "string" ? req.query.actor.trim().toLowerCase() : "";
  const action =
    typeof req.query.action === "string" ? req.query.action.trim().toLowerCase() : "";
  const resourceType =
    typeof req.query.resource_type === "string"
      ? req.query.resource_type.trim().toLowerCase()
      : "";
  const resourceId =
    typeof req.query.resource_id === "string"
      ? req.query.resource_id.trim().toLowerCase()
      : "";
  const dateFromRaw =
    typeof req.query.date_from === "string" ? req.query.date_from.trim() : "";
  const dateToRaw =
    typeof req.query.date_to === "string" ? req.query.date_to.trim() : "";
  const q =
    typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
  const format =
    typeof req.query.format === "string"
      ? req.query.format.trim().toLowerCase()
      : "json";

  const limitRaw = Number(req.query.limit ?? (format === "csv" ? 1000 : 50));
  const limit = Number.isFinite(limitRaw)
    ? Math.max(1, Math.min(1000, Math.floor(limitRaw)))
    : 50;
  const offsetRaw = Number(req.query.offset ?? 0);
  const offset = Number.isFinite(offsetRaw)
    ? Math.max(0, Math.floor(offsetRaw))
    : 0;

  const dateFromMs = dateFromRaw ? Date.parse(dateFromRaw) : NaN;
  const dateToMs = dateToRaw ? Date.parse(dateToRaw) : NaN;

  // Fetch recent audit rows newest-first and filter accurately
  const allEntries = (await auditService.listAuditEntries(
    {},
    {
      order: { created_at: "DESC" },
      take: 2000,
    }
  )) as unknown as AuditEntryRecord[];

  const filtered = allEntries.filter((entry) => {
    if (actor) {
      const haystack = `${entry.actor_id} ${entry.actor_email ?? ""} ${entry.actor_role}`.toLowerCase();
      if (!haystack.includes(actor)) return false;
    }
    if (action && !entry.action.toLowerCase().includes(action)) {
      return false;
    }
    if (
      resourceType &&
      !entry.resource_type.toLowerCase().includes(resourceType)
    ) {
      return false;
    }
    if (
      resourceId &&
      !(entry.resource_id ?? "").toLowerCase().includes(resourceId)
    ) {
      return false;
    }

    const entryTime = entry.created_at
      ? new Date(entry.created_at).getTime()
      : NaN;
    if (!Number.isNaN(dateFromMs) && !Number.isNaN(entryTime)) {
      if (entryTime < dateFromMs) return false;
    }
    if (!Number.isNaN(dateToMs) && !Number.isNaN(entryTime)) {
      // Include entire end date when passed as YYYY-MM-DD
      const endOfDayMs =
        /^\d{4}-\d{2}-\d{2}$/.test(dateToRaw)
          ? dateToMs + 24 * 60 * 60 * 1000 - 1
          : dateToMs;
      if (entryTime > endOfDayMs) return false;
    }

    if (q) {
      const fullBlob = JSON.stringify({
        actor_id: entry.actor_id,
        actor_email: entry.actor_email,
        actor_role: entry.actor_role,
        action: entry.action,
        resource_type: entry.resource_type,
        resource_id: entry.resource_id,
        request_id: entry.request_id,
        before: entry.before,
        after: entry.after,
      }).toLowerCase();
      if (!fullBlob.includes(q)) return false;
    }

    return true;
  });

  if (format === "csv") {
    const csv = formatAuditEntriesCsv(filtered.slice(offset, offset + limit));
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="corewave-audit-log.csv"'
    );
    res.status(200).send(csv);
    return;
  }

  const sliced = filtered.slice(offset, offset + limit);
  res.json({
    entries: sliced,
    count: filtered.length,
    limit,
    offset,
  });
};

const rejectMutation = async () => {
  throw new MedusaError(
    MedusaError.Types.NOT_ALLOWED,
    "Audit log is read-only and append-only. Modifications and deletions are forbidden."
  );
};

export const POST = rejectMutation;
export const PATCH = rejectMutation;
export const PUT = rejectMutation;
export const DELETE = rejectMutation;
