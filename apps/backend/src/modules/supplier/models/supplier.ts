import { model } from "@medusajs/framework/utils";

export enum SupplierStatus {
  ACTIVE = "active",
  PAUSED = "paused",
  ARCHIVED = "archived",
}

export const Supplier = model.define("supplier", {
  id: model.id({ prefix: "sup" }).primaryKey(),
  name: model.text().searchable(),
  code: model.text().unique(),
  contacts: model.json().nullable(),
  currency: model.text().default("aud"),
  lead_time_days: model.number().default(3),
  status: model.enum(SupplierStatus).default(SupplierStatus.ACTIVE),
  api_adapter: model.text().default("dev_stub"),
});
