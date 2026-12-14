import { model } from "@medusajs/framework/utils";

export const ComparableAttribute = model.define("comparison_attribute", {
  id: model.id({ prefix: "cmpa" }).primaryKey(),
  category_id: model.text().nullable(),
  category_handle: model.text().nullable(),
  label: model.text().searchable(),
  source_field: model.text(),
  unit: model.text().nullable(),
  sort_order: model.number().default(10),
  enabled: model.boolean().default(true),
});
