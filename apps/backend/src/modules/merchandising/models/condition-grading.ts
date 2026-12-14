import { model } from "@medusajs/framework/utils";

export enum ConditionGradeCode {
  NEW = "new",
  OPEN_BOX_A = "open_box_grade_a",
  OPEN_BOX_B = "open_box_grade_b",
  OPEN_BOX_C = "open_box_grade_c",
  REFURB_A = "refurb_grade_a",
  REFURB_B = "refurb_grade_b",
}

export const ConditionGrading = model.define(
  "merchandising_condition_grading",
  {
    id: model
      .id({
        prefix: "grd",
      })
      .primaryKey(),
    product_variant_id: model.text().unique(),
    grade: model.enum(ConditionGradeCode).default(ConditionGradeCode.NEW),
    grade_label: model.text(),
    condition_note: model.text().nullable(),
    warranty_months: model.number().default(12),
  }
);
