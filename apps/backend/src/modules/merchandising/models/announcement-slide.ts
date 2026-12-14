import { model } from "@medusajs/framework/utils";

export const AnnouncementSlide = model.define(
  "merchandising_announcement_slide",
  {
    id: model
      .id({
        prefix: "ann",
      })
      .primaryKey(),
    message: model.text(),
    link_href: model.text().nullable(),
    cta_label: model.text().nullable(),
    enabled: model.boolean().default(true),
    position: model.number().default(0),
    starts_at: model.dateTime().nullable(),
    ends_at: model.dateTime().nullable(),
  }
);
