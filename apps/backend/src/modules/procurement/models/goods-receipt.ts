import { model } from "@medusajs/framework/utils";
import { PurchaseOrder } from "./purchase-order";

export const GoodsReceipt = model.define("goods_receipt", {
  id: model.id({ prefix: "grn" }).primaryKey(),
  receipt_number: model.text().unique(),
  purchase_order: model.belongsTo(() => PurchaseOrder, {
    mappedBy: "receipts",
  }),
  stock_location_id: model.text(),
  received_by: model.text(),
  notes: model.text().nullable(),
  items: model.json(),
  received_at: model.dateTime(),
});
