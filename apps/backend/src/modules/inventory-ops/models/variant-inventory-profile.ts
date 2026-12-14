import { model } from "@medusajs/framework/utils";

export enum ConditionCategory {
  NEW = "new",
  OPEN_BOX = "open_box",
  REFURBISHED = "refurbished",
}

export enum ConditionGradeTier {
  A = "A",
  B = "B",
  C = "C",
}

export const VariantInventoryProfile = model
  .define("variant_inventory_profile", {
    id: model.id({ prefix: "vip" }).primaryKey(),
    product_variant_id: model.text(),
    inventory_item_id: model.text().nullable(),
    condition_category: model
      .enum(ConditionCategory)
      .default(ConditionCategory.NEW),
    open_box_grade: model.enum(ConditionGradeTier).nullable(),
    refurb_grade: model.enum(ConditionGradeTier).nullable(),
    condition_note: model.text().nullable(),
    warranty_months: model.number().default(12),
    is_preorder: model.boolean().default(false),
    is_discontinued: model.boolean().default(false),
  })
  .indexes([
    {
      on: ["product_variant_id"],
      unique: true,
      where: "deleted_at IS NULL",
    },
    {
      on: ["condition_category", "warranty_months"],
    },
    {
      on: ["open_box_grade"],
    },
    {
      on: ["refurb_grade"],
    },
    {
      on: ["is_preorder", "is_discontinued"],
    },
  ]);
