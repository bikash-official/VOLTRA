import { model } from "@medusajs/framework/utils";
import { RmaItem } from "./rma-item";

export enum RmaType {
  RETURN = "return",
  REPAIR = "repair",
  WARRANTY_CLAIM = "warranty_claim",
}

export enum RmaStatus {
  REQUESTED = "requested",
  APPROVED = "approved",
  IN_PROGRESS = "in_progress",
  COMPLETED = "completed",
  REJECTED = "rejected",
}

export const Rma = model
  .define("rma", {
    id: model.id({ prefix: "rma" }).primaryKey(),
    rma_number: model.text().unique(),
    order_id: model.text(),
    customer_id: model.text(),
    type: model.enum(RmaType).default(RmaType.RETURN),
    status: model.enum(RmaStatus).default(RmaStatus.REQUESTED),
    reason: model.text(),
    description: model.text().nullable(),
    serial_number: model.text().nullable(),
    refund_amount: model.float().nullable(),
    refund_record_id: model.text().nullable(),
    replacement_product_variant_id: model.text().nullable(),
    technician_notes: model.text().nullable(),
    timeline: model.json().nullable(),
    items: model.hasMany(() => RmaItem, {
      mappedBy: "rma",
    }),
  })
  .indexes([
    { on: ["order_id"] },
    { on: ["customer_id", "created_at"] },
    { on: ["status"] },
    { on: ["serial_number"] },
  ]);
