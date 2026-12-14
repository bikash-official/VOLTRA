import { model } from "@medusajs/framework/utils";

export enum InvoiceStatus {
  DRAFT = "draft",
  ISSUED = "issued",
  PAID = "paid",
  OVERDUE = "overdue",
  CANCELLED = "cancelled",
}

export const InvoiceRecord = model
  .define("invoice_record", {
    id: model.id({ prefix: "inv" }).primaryKey(),
    invoice_number: model.text().unique(),
    order_id: model.text().unique(),
    customer_id: model.text().nullable(),
    status: model.enum(InvoiceStatus).default(InvoiceStatus.ISSUED),
    issued_at: model.dateTime(),
    due_at: model.dateTime().nullable(),
    line_items: model.json(),
    tax_breakdown: model.json(),
    subtotal_aud: model.float(),
    tax_total_aud: model.float(),
    refunded_total_aud: model.float().default(0),
    total_aud: model.float(),
    currency_code: model.text().default("aud"),
  })
  .indexes([
    { on: ["customer_id", "issued_at"] },
    { on: ["status", "issued_at"] },
  ]);
