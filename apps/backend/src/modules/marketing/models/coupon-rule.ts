import { model } from "@medusajs/framework/utils";

export enum CouponRuleType {
  PERCENT = "percent",
  FIXED = "fixed",
  FREE_SHIPPING = "free_shipping",
  BUY_N_GET = "buy_n_get",
}

export enum CouponScope {
  ALL = "all",
  COLLECTION = "collection",
  BRAND = "brand",
  PRODUCT = "product",
  ORDER_MIN = "order_min",
}

export enum CouponStatus {
  ACTIVE = "active",
  PAUSED = "paused",
  DRAFT = "draft",
}

export const CouponRule = model.define("marketing_coupon_rule", {
  id: model.id({ prefix: "cpn" }).primaryKey(),
  code: model.text().unique(),
  description: model.text().nullable(),
  type: model.enum(CouponRuleType).default(CouponRuleType.PERCENT),
  value: model.number().default(10),
  scope: model.enum(CouponScope).default(CouponScope.ALL),
  scope_target_ids: model.json().nullable(),
  min_order_aud: model.number().default(0),
  buy_qty: model.number().nullable(),
  get_qty: model.number().nullable(),
  usage_limit: model.number().nullable(),
  per_customer_limit: model.number().nullable(),
  used_count: model.number().default(0),
  starts_at: model.dateTime().nullable(),
  ends_at: model.dateTime().nullable(),
  status: model.enum(CouponStatus).default(CouponStatus.ACTIVE),
  medusa_promotion_id: model.text().nullable(),
});
