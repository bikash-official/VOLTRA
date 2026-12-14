import { model } from "@medusajs/framework/utils";
import { SupportTicket } from "./support-ticket";

export enum SupportMessageSenderType {
  CUSTOMER = "customer",
  STAFF = "staff",
}

export const SupportMessage = model
  .define("support_message", {
    id: model.id({ prefix: "smsg" }).primaryKey(),
    ticket: model.belongsTo(() => SupportTicket, {
      mappedBy: "messages",
    }),
    sender_type: model.enum(SupportMessageSenderType),
    sender_id: model.text(),
    sender_name: model.text().nullable(),
    body: model.text(),
  })
  .indexes([
    { on: ["created_at"] },
  ]);
