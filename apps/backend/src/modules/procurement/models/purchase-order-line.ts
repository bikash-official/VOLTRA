import { model } from "@medusajs/framework/utils";
import { PurchaseOrder } from "./purchase-order";

export const PurchaseOrderLine = model.define("purchase_order_line", {
  id: model.id({ prefix: "pol" }).primaryKey(),
  purchase_order: model.belongsTo(() => PurchaseOrder, {
    mappedBy: "lines",
  }),
  supplier_product_id: model.text(),
  product_variant_id: model.text(),
  sku: model.text().nullable(),
  title: model.text(),
  ordered_qty: model.number(),
  received_qty: model.number().default(0),
  unit_cost: model.number(),
});
