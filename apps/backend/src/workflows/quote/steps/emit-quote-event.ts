import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { emitAuditableEvent } from "../../../lib/audit-context";

export const emitQuoteAuditEventStep = createStep(
  "emit-quote-audit-event",
  async (
    input: {
      eventName: "quote.approved" | "quote.rejected";
      quote_id: string;
      status: string;
    },
    { container }
  ) => {
    await emitAuditableEvent(container, input.eventName, {
      id: input.quote_id,
      quote_id: input.quote_id,
      after: {
        id: input.quote_id,
        status: input.status,
      },
    });
    return new StepResponse({ emitted: true });
  }
);
