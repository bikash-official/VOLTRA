import crypto from "node:crypto";
import { Context } from "@medusajs/framework/types";
import {
  InjectManager,
  MedusaContext,
  MedusaService,
} from "@medusajs/framework/utils";
import { formatSequentialInvoiceNumber } from "../../utils/after-sales-logic";
import {
  CorewaveRefundReason,
  CorewaveRefundRecord,
  FinanceSequence,
  InvoiceRecord,
} from "./models";

class FinanceOpsModuleService extends MedusaService({
  CorewaveRefundReason,
  CorewaveRefundRecord,
  InvoiceRecord,
  FinanceSequence,
}) {
  /**
   * Atomically increments the yearly counter row in PostgreSQL and returns a unique
   * sequential invoice number like `INV-2026-0001`.
   */
  @InjectManager()
  async allocateNextInvoiceNumber(
    year: number = new Date().getUTCFullYear(),
    @MedusaContext() sharedContext?: Context
  ): Promise<string> {
    const seqKey = `invoice_${year}`;
    const manager = sharedContext?.manager as any;

    if (manager && typeof manager.getConnection === "function") {
      const seedId = `fseq_${crypto.randomBytes(10).toString("hex")}`;
      const rows = await manager.getConnection().execute(
        `INSERT INTO "finance_sequence" ("id", "seq_key", "current_value", "created_at", "updated_at")
         VALUES (?, ?, 1, now(), now())
         ON CONFLICT ("seq_key") WHERE "deleted_at" IS NULL
         DO UPDATE SET "current_value" = "finance_sequence"."current_value" + 1, "updated_at" = now()
         RETURNING "current_value"`,
        [seedId, seqKey]
      );
      const val = Number(rows?.[0]?.current_value ?? 1);
      return formatSequentialInvoiceNumber(year, val);
    }

    const [existing] = await this.listFinanceSequences(
      { seq_key: seqKey },
      { take: 1 },
      sharedContext
    );
    if (existing) {
      const nextVal = Number(existing.current_value || 0) + 1;
      await this.updateFinanceSequences(
        { id: existing.id, current_value: nextVal },
        sharedContext
      );
      return formatSequentialInvoiceNumber(year, nextVal);
    }

    await this.createFinanceSequences(
      { seq_key: seqKey, current_value: 1 },
      sharedContext
    );
    return formatSequentialInvoiceNumber(year, 1);
  }
}

export default FinanceOpsModuleService;
