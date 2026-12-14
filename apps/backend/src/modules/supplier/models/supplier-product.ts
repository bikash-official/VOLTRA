import { model } from "@medusajs/framework/utils";

export enum SupplierAvailability {
  IN_STOCK = "in_stock",
  LIMITED = "limited",
  OUT_OF_STOCK = "out_of_stock",
}

export const SupplierProduct = model
  .define("supplier_product", {
    id: model.id({ prefix: "sp" }).primaryKey(),
    supplier_id: model.text(),
    product_variant_id: model.text(),
    supplier_sku: model.text(),
    supplier_cost: model.number().default(0),
    supplier_availability: model
      .enum(SupplierAvailability)
      .default(SupplierAvailability.IN_STOCK),
    supplier_eta_days: model.number().nullable(),
    last_feed_sync_at: model.dateTime().nullable(),
    is_dev_stub: model.boolean().default(true),
  })
  .indexes([
    {
      on: ["supplier_id", "product_variant_id"],
      unique: true,
      where: "deleted_at IS NULL",
    },
    {
      on: ["product_variant_id"],
    },
  ]);
