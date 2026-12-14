import { model } from "@medusajs/framework/utils";
import { GoodsReceipt } from "./goods-receipt";
import { PurchaseOrderLine } from "./purchase-order-line";

export enum PurchaseOrderStatus {
  DRAFT = "draft",
  SENT = "sent",
  SUPPLIER_CONFIRMED = "supplier_confirmed",
  PARTIALLY_RECEIVED = "partially_received",
  RECEIVED = "received",
  CLOSED = "closed",
}

export const PurchaseOrder = model.define("purchase_order", {
  id: model.id({ prefix: "po" }).primaryKey(),
  po_number: model.text().unique(),
  supplier_id: model.text(),
  stock_location_id: model.text(),
  assembly_work_order_id: model.text().nullable(),
  status: model
    .enum(PurchaseOrderStatus)
    .default(PurchaseOrderStatus.DRAFT),
  currency_code: model.text().default("aud"),
  expected_at: model.dateTime().nullable(),
  notes: model.text().nullable(),
  created_by: model.text().nullable(),
  lines: model.hasMany(() => PurchaseOrderLine, {
    mappedBy: "purchase_order",
  }),
  receipts: model.hasMany(() => GoodsReceipt, {
    mappedBy: "purchase_order",
  }),
});
