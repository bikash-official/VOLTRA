import { model } from "@medusajs/framework/utils";

export enum NewsletterSubscriberStatus {
  PENDING = "pending",
  SUBSCRIBED = "subscribed",
  UNSUBSCRIBED = "unsubscribed",
}

export const NewsletterSubscriber = model.define(
  "marketing_newsletter_subscriber",
  {
    id: model.id({ prefix: "sub" }).primaryKey(),
    email: model.text().unique(),
    status: model
      .enum(NewsletterSubscriberStatus)
      .default(NewsletterSubscriberStatus.SUBSCRIBED),
    source: model.text().default("footer"),
    double_opt_in_token: model.text().nullable(),
    confirmed_at: model.dateTime().nullable(),
    unsubscribed_at: model.dateTime().nullable(),
    metadata: model.json().nullable(),
  }
);
