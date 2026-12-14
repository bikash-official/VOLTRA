import { model } from "@medusajs/framework/utils";

export const CorewaveRefundReason = model
  .define("corewave_refund_reason", {
    id: model.id({ prefix: "rfnr" }).primaryKey(),
    code: model.text().unique(),
    label: model.text(),
    description: model.text().nullable(),
    requires_rma: model.boolean().default(false),
    is_active: model.boolean().default(true),
  })
  .indexes([
    { on: ["is_active"] },
  ]);
