import { model } from "@medusajs/framework/utils";

export enum HomepageSectionKind {
  ANNOUNCEMENT = "announcement",
  HERO_SPOTLIGHT = "hero_spotlight",
  HERO_BANNER = "hero_banner",
  PROMO_TILE = "promo_tile",
  DEALS_TILE = "deals_tile",
  BRAND_STRIP = "brand_strip",
  ABOUT_BLURB = "about_blurb",
  PRODUCT_RAIL = "product_rail",
}

export const HomepageSection = model.define("merchandising_homepage_section", {
  id: model
    .id({
      prefix: "sec",
    })
    .primaryKey(),
  kind: model.enum(HomepageSectionKind),
  title: model.text(),
  subtitle: model.text().nullable(),
  image_url: model.text().nullable(),
  cta_label: model.text().nullable(),
  cta_href: model.text().nullable(),
  position: model.number().default(0),
  enabled: model.boolean().default(true),
  starts_at: model.dateTime().nullable(),
  ends_at: model.dateTime().nullable(),
  config: model.json().nullable(),
  linked_collection_id: model.text().nullable(),
  linked_product_ids: model.json().nullable(),
});
