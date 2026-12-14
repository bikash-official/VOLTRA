import { model } from "@medusajs/framework/utils";

export enum ContentPageType {
  BLOG = "blog",
  GUIDE = "guide",
  PAGE_BLOCK = "page_block",
}

export enum ContentPageStatus {
  DRAFT = "draft",
  SCHEDULED = "scheduled",
  PUBLISHED = "published",
}

export const ContentPage = model.define("cms_content_page", {
  id: model.id({ prefix: "cpg" }).primaryKey(),
  type: model.enum(ContentPageType).default(ContentPageType.BLOG),
  title: model.text().searchable(),
  slug: model.text().unique(),
  excerpt: model.text().nullable(),
  body: model.text().default(""),
  hero_image_url: model.text().nullable(),
  author: model.text().default("CoreWave Editorial Team"),
  category_label: model.text().nullable(),
  read_time: model.text().nullable(),
  status: model.enum(ContentPageStatus).default(ContentPageStatus.DRAFT),
  published_at: model.dateTime().nullable(),
  seo: model.json().nullable(),
  tags: model.json().nullable(),
  highlights: model.json().nullable(),
  cta_href: model.text().nullable(),
  featured: model.boolean().default(false),
});
