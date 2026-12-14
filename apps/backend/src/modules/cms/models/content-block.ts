import { model } from "@medusajs/framework/utils";

export enum ContentBlockKind {
  PROMO_STRIP = "promo_strip",
  EDITORIAL_CALLOUT = "editorial_callout",
  HERO_CALLOUT = "hero_callout",
  HTML_MARKDOWN = "html_markdown",
}

export const ContentBlock = model.define("cms_content_block", {
  id: model.id({ prefix: "cbk" }).primaryKey(),
  name: model.text().searchable(),
  key: model.text().unique(),
  kind: model.enum(ContentBlockKind).default(ContentBlockKind.EDITORIAL_CALLOUT),
  title: model.text(),
  body: model.text().nullable(),
  config: model.json().nullable(),
});
