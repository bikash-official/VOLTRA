import { model } from "@medusajs/framework/utils";

export enum QuestionStatus {
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
}

export const ProductQuestion = model.define("product_question", {
  id: model
    .id({
      prefix: "qa",
    })
    .primaryKey(),
  product_id: model.text().searchable(),
  customer_id: model.text().nullable(),
  author_name: model.text().default("CoreWave Customer"),
  question: model.text(),
  answer: model.text().nullable(),
  answered_by: model.text().nullable(),
  answered_at: model.dateTime().nullable(),
  status: model.enum(QuestionStatus).default(QuestionStatus.PENDING),
});
