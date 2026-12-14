import { model } from "@medusajs/framework/utils";

export enum PrebuiltCategory {
  GAMING = "gaming",
  WORKSTATION = "workstation",
  OFFICE = "office",
}

export enum PrebuiltStatus {
  DRAFT = "draft",
  PUBLISHED = "published",
}

export const PrebuiltRecipe = model.define("prebuilt_recipe", {
  id: model.id({ prefix: "pbr" }).primaryKey(),
  name: model.text().searchable(),
  handle: model.text().unique(),
  category: model.enum(PrebuiltCategory).default(PrebuiltCategory.GAMING),
  description: model.text().nullable(),
  hero_image: model.text().nullable(),
  base_price_aud: model.number().default(0),
  assembly_service_fee: model.number().default(99),
  warranty_months: model.number().default(24),
  status: model.enum(PrebuiltStatus).default(PrebuiltStatus.DRAFT),
  product_id: model.text().nullable(),
  variant_id: model.text().nullable(),
  items: model.hasMany(() => PrebuiltItem, {
    mappedBy: "recipe",
  }),
});

export const PrebuiltItem = model.define("prebuilt_item", {
  id: model.id({ prefix: "pbi" }).primaryKey(),
  recipe: model.belongsTo(() => PrebuiltRecipe, {
    mappedBy: "items",
  }),
  product_variant_id: model.text().searchable(),
  slot: model.text().default("component"),
  qty: model.number().default(1),
  required: model.boolean().default(true),
});
