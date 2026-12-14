export type RmaTypeValue = "return" | "repair" | "warranty_claim";
export type RmaStatusValue =
  | "requested"
  | "approved"
  | "in_progress"
  | "completed"
  | "rejected";

export type SupportTicketStatusValue =
  | "open"
  | "in_progress"
  | "resolved"
  | "closed";

export type SupportTicketPriorityValue = "low" | "medium" | "high";

export type RefundRecordStatusValue = "pending" | "captured" | "failed";

export type InvoiceStatusValue =
  | "draft"
  | "issued"
  | "paid"
  | "overdue"
  | "cancelled";

export const VALID_RMA_TRANSITIONS: Record<RmaStatusValue, RmaStatusValue[]> = {
  requested: ["approved", "rejected"],
  approved: ["in_progress", "completed", "rejected"],
  in_progress: ["completed", "rejected"],
  completed: [],
  rejected: [],
};

export function canTransitionRmaStatus(
  from: RmaStatusValue,
  to: RmaStatusValue
): boolean {
  if (from === to) return true;
  return Boolean(VALID_RMA_TRANSITIONS[from]?.includes(to));
}

export const VALID_TICKET_TRANSITIONS: Record<
  SupportTicketStatusValue,
  SupportTicketStatusValue[]
> = {
  open: ["in_progress", "resolved", "closed"],
  in_progress: ["open", "resolved", "closed"],
  resolved: ["in_progress", "closed"],
  closed: ["open"],
};

export function canTransitionTicketStatus(
  from: SupportTicketStatusValue,
  to: SupportTicketStatusValue
): boolean {
  if (from === to) return true;
  return Boolean(VALID_TICKET_TRANSITIONS[from]?.includes(to));
}

export function canAssignSupportTicket(
  actorRole: string | null | undefined,
  assigneeId: string | null | undefined
): boolean {
  if (!actorRole || !["super_admin", "support_agent"].includes(actorRole)) {
    return false;
  }
  if (assigneeId === null || assigneeId === undefined || assigneeId === "") {
    return true;
  }
  return typeof assigneeId === "string" && assigneeId.trim().length > 0;
}

export interface RefundBalanceInput {
  capturedPaymentAmountAud: number;
  existingRefundsAud: number[];
}

export interface RefundValidationResult {
  ok: boolean;
  error?: string;
  already_refunded_aud: number;
  remaining_refundable_aud: number;
}

export function roundAud(val: number): number {
  return Math.round(Number(val || 0) * 100) / 100;
}

export function validatePartialRefundAmount(
  input: RefundBalanceInput,
  requestedAmountAud: number
): RefundValidationResult {
  const captured = roundAud(Math.max(0, input.capturedPaymentAmountAud));
  const alreadyRefunded = roundAud(
    input.existingRefundsAud.reduce((sum, n) => sum + Math.max(0, Number(n || 0)), 0)
  );
  const remaining = roundAud(Math.max(0, captured - alreadyRefunded));
  const reqAmt = roundAud(requestedAmountAud);

  if (!Number.isFinite(reqAmt) || reqAmt <= 0) {
    return {
      ok: false,
      error: "Refund amount must be greater than $0.00 AUD.",
      already_refunded_aud: alreadyRefunded,
      remaining_refundable_aud: remaining,
    };
  }

  if (captured <= 0) {
    return {
      ok: false,
      error: "Cannot refund an uncaptured payment (no captured AUD balance).",
      already_refunded_aud: alreadyRefunded,
      remaining_refundable_aud: remaining,
    };
  }

  if (reqAmt > remaining) {
    return {
      ok: false,
      error: `Requested refund $${reqAmt.toFixed(2)} exceeds remaining refundable balance $${remaining.toFixed(2)} AUD.`,
      already_refunded_aud: alreadyRefunded,
      remaining_refundable_aud: remaining,
    };
  }

  return {
    ok: true,
    already_refunded_aud: alreadyRefunded,
    remaining_refundable_aud: roundAud(remaining - reqAmt),
  };
}

export const DEFAULT_REFUND_REASONS = [
  {
    code: "defective",
    label: "Defective / DOA Hardware",
    description: "Component failed bench POST or exhibits hardware defect.",
    requires_rma: true,
    is_active: true,
  },
  {
    code: "wrong_item",
    label: "Wrong Item Shipped",
    description: "Delivered SKU or variant does not match the customer order.",
    requires_rma: false,
    is_active: true,
  },
  {
    code: "customer_changed_mind",
    label: "Customer Changed Mind",
    description: "Unopened return accepted within Australian store policy window.",
    requires_rma: true,
    is_active: true,
  },
  {
    code: "warranty_claim",
    label: "Australian Consumer Law / Warranty Claim",
    description: "Major failure or Australian manufacturer warranty remedy.",
    requires_rma: true,
    is_active: true,
  },
  {
    code: "damaged_in_transit",
    label: "Damaged in Transit",
    description: "Carrier transit damage reported with photo evidence.",
    requires_rma: false,
    is_active: true,
  },
  {
    code: "other",
    label: "Other Billing / Operational Adjustment",
    description: "Goodwill credit, pricing adjustment, or duplicate charge reversal.",
    requires_rma: false,
    is_active: true,
  },
] as const;

export function formatSequentialInvoiceNumber(
  year: number,
  sequenceValue: number
): string {
  const safeYear = Math.max(2020, Math.min(2099, Math.trunc(year)));
  const safeSeq = Math.max(1, Math.trunc(sequenceValue));
  return `INV-${safeYear}-${String(safeSeq).padStart(4, "0")}`;
}
