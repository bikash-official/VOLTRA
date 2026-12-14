import { model } from "@medusajs/framework/utils";

export const CouponUsage = model.define("marketing_coupon_usage", {
  id: model.id({ prefix: "cpu" }).primaryKey(),
  coupon_id: model.text().searchable(),
  code: model.text().searchable(),
  order_id: model.text().searchable(),
  customer_id: model.text().nullable(),
  customer_email: model.text().nullable(),
  discount_amount_aud: model.number().default(0),
  redeemed_at: model.dateTime(),
});
