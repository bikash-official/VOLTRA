import { model } from "@medusajs/framework/utils";

export enum ReviewStatus {
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
}

export const ProductReview = model.define("product_review", {
  id: model
    .id({
      prefix: "rev",
    })
    .primaryKey(),
  product_id: model.text().searchable(),
  customer_id: model.text().nullable(),
  order_id: model.text().nullable(),
  author_name: model.text().default("CoreWave Customer"),
  rating: model.number(),
  title: model.text(),
  body: model.text(),
  status: model.enum(ReviewStatus).default(ReviewStatus.PENDING),
});
