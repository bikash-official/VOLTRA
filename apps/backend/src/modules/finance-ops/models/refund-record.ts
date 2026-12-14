import { model } from "@medusajs/framework/utils";

export enum RefundRecordStatus {
  PENDING = "pending",
  CAPTURED = "captured",
  FAILED = "failed",
}

export const CorewaveRefundRecord = model
  .define("corewave_refund_record", {
    id: model.id({ prefix: "rfn" }).primaryKey(),
    refund_number: model.text().unique(),
    order_id: model.text(),
    payment_id: model.text(),
    payment_collection_id: model.text().nullable(),
    rma_id: model.text().nullable(),
    customer_id: model.text().nullable(),
    reason_code: model.text(),
    reason_label: model.text(),
    amount_aud: model.float(),
    currency_code: model.text().default("aud"),
    status: model.enum(RefundRecordStatus).default(RefundRecordStatus.CAPTURED),
    provider_id: model.text().default("mock_corewave_refund"),
    notes: model.text().nullable(),
    initiated_by: model.text().nullable(),
    captured_at: model.dateTime().nullable(),
    customer_notified_at: model.dateTime().nullable(),
  })
  .indexes([
    { on: ["order_id", "created_at"] },
    { on: ["payment_id"] },
    { on: ["rma_id"] },
    { on: ["status"] },
  ]);
