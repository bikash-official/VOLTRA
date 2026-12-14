import { model } from "@medusajs/framework/utils";

export enum BundlePriceMode {
  FIXED = "fixed",
  PERCENT_OFF = "percent_off",
}

export const Bundle = model.define("merchandising_bundle", {
  id: model
    .id({
      prefix: "bnd",
    })
    .primaryKey(),
  name: model.text().searchable(),
  description: model.text().nullable(),
  bundle_price_mode: model
    .enum(BundlePriceMode)
    .default(BundlePriceMode.PERCENT_OFF),
  bundle_price: model.number(),
  image_url: model.text().nullable(),
  enabled: model.boolean().default(true),
  items: model.hasMany(() => BundleItem, {
    mappedBy: "bundle",
  }),
});

export const BundleItem = model.define("merchandising_bundle_item", {
  id: model
    .id({
      prefix: "bni",
    })
    .primaryKey(),
  bundle: model.belongsTo(() => Bundle, {
    mappedBy: "items",
  }),
  product_variant_id: model.text().searchable(),
  qty: model.number().default(1),
});
