import { model } from "@medusajs/framework/utils";

export enum CampaignType {
  FLASH_DEAL = "flash_deal",
  COMBO_DEAL = "combo_deal",
  BUNDLE = "bundle",
  OPEN_BOX = "open_box",
  REFURBISHED = "refurbished",
  NEW_ARRIVALS = "new_arrivals",
  SEASONAL = "seasonal",
}

export enum CampaignStatus {
  DRAFT = "draft",
  SCHEDULED = "scheduled",
  ACTIVE = "active",
  EXPIRED = "expired",
}

export const Campaign = model.define("merchandising_campaign", {
  id: model
    .id({
      prefix: "cmp",
    })
    .primaryKey(),
  name: model.text().searchable(),
  type: model.enum(CampaignType).default(CampaignType.FLASH_DEAL),
  status: model.enum(CampaignStatus).default(CampaignStatus.DRAFT),
  starts_at: model.dateTime().nullable(),
  ends_at: model.dateTime().nullable(),
  priority: model.number().default(10),
  badge_label: model.text().nullable(),
  headline: model.text().nullable(),
  subcopy: model.text().nullable(),
  cta_label: model.text().nullable(),
  cta_href: model.text().nullable(),
  banner_image_url: model.text().nullable(),
  promo_code: model.text().nullable(),
  discount_rule: model.json().nullable(),
  collection_id: model.text().nullable(),
});
