import { model } from "@medusajs/framework/utils";

export enum WarehouseLocationKind {
  COREWAVE_HUB = "corewave_hub",
  PARTNER_HUB = "partner_hub",
}

export const WarehouseRule = model.define("warehouse_rule", {
  id: model.id({ prefix: "whr" }).primaryKey(),
  stock_location_id: model.text().unique(),
  location_name: model.text(),
  location_kind: model
    .enum(WarehouseLocationKind)
    .default(WarehouseLocationKind.COREWAVE_HUB),
  processing_days: model.number().default(1),
  low_stock_threshold: model.number().default(5),
  pickup_enabled: model.boolean().default(false),
  pickup_postcodes: model.json().nullable(),
  carrier_transit_days_metro: model.number().default(2),
  carrier_transit_days_regional: model.number().default(5),
  carrier_transit_days_remote: model.number().default(7),
});
