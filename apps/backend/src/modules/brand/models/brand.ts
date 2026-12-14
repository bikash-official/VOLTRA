import { model } from "@medusajs/framework/utils";

export const Brand = model.define("corewave_brand", {
  id: model.id({ prefix: "brd" }).primaryKey(),
  name: model.text().searchable(),
  handle: model.text().unique(),
  logo_url: model.text().nullable(),
  description: model.text().nullable(),
  featured: model.boolean().default(false),
  sort_order: model.number().default(100),
  seo: model.json().nullable(),
});
