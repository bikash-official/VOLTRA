import { model } from "@medusajs/framework/utils";
import { SupportMessage } from "./support-message";

export enum SupportTicketStatus {
  OPEN = "open",
  IN_PROGRESS = "in_progress",
  RESOLVED = "resolved",
  CLOSED = "closed",
}

export enum SupportTicketPriority {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
}

export const SupportTicket = model
  .define("support_ticket", {
    id: model.id({ prefix: "tkt" }).primaryKey(),
    ticket_number: model.text().unique(),
    customer_id: model.text(),
    order_id: model.text().nullable(),
    subject: model.text(),
    description: model.text(),
    status: model.enum(SupportTicketStatus).default(SupportTicketStatus.OPEN),
    priority: model
      .enum(SupportTicketPriority)
      .default(SupportTicketPriority.MEDIUM),
    assigned_to: model.text().nullable(),
    messages: model.hasMany(() => SupportMessage, {
      mappedBy: "ticket",
    }),
  })
  .indexes([
    { on: ["customer_id", "created_at"] },
    { on: ["status", "priority"] },
    { on: ["assigned_to"] },
  ]);
