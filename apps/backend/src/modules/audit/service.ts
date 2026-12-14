import { Context } from "@medusajs/framework/types";
import {
  InjectManager,
  MedusaContext,
  MedusaError,
  MedusaService,
} from "@medusajs/framework/utils";
import { AuditEntry } from "./models";
import {
  recordIdempotentAuditEntry,
  RecordAuditEntryInput,
} from "../../utils/audit-helpers";

const forbidAuditMutation = async (): Promise<never> => {
  throw new MedusaError(
    MedusaError.Types.NOT_ALLOWED,
    "Audit log is append-only: mutations and deletions are forbidden."
  );
};

class AuditModuleService extends MedusaService({
  AuditEntry,
}) {
  /**
   * Append-only audit entry recorder, idempotent by non-empty request_id.
   */
  @InjectManager()
  async record(
    input: RecordAuditEntryInput,
    @MedusaContext() sharedContext?: Context
  ) {
    return recordIdempotentAuditEntry(input, {
      findByRequestId: async (requestId) => {
        const existing = await this.listAuditEntries(
          { request_id: requestId },
          { take: 1 },
          sharedContext
        );
        return existing[0] ?? null;
      },
      insert: async (normalized) => {
        return super.createAuditEntries(normalized, sharedContext);
      },
    });
  }

  // Explicitly disable all mutations and deletions on the audit log service.
  updateAuditEntries = forbidAuditMutation as any;
  deleteAuditEntries = forbidAuditMutation as any;
  softDeleteAuditEntries = forbidAuditMutation as any;
  restoreAuditEntries = forbidAuditMutation as any;
}

export default AuditModuleService;
