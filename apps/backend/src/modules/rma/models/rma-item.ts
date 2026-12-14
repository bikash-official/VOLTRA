import { model } from "@medusajs/framework/utils";
import { Rma } from "./rma";

export const RmaItem = model
  .define("rma_item", {
    id: model.id({ prefix: "rmai" }).primaryKey(),
    rma: model.belongsTo(() => Rma, {
      mappedBy: "items",
    }),
    product_variant_id: model.text(),
    sku: model.text().nullable(),
    title: model.text().nullable(),
    quantity: model.number().default(1),
    condition_received: model.text().nullable(),
    notes: model.text().nullable(),
  })
  .indexes([
    { on: ["product_variant_id"] },
  ]);
