import { model } from "@medusajs/framework/utils";

export enum ReservationStatus {
  ACTIVE = "active",
  COMMITTED = "committed",
  RELEASED = "released",
  EXPIRED = "expired",
}

export const StockReservation = model
  .define("stock_reservation", {
    id: model.id({ prefix: "resv" }).primaryKey(),
    cart_id: model.text(),
    line_item_id: model.text().nullable(),
    order_id: model.text().nullable(),
    product_variant_id: model.text(),
    inventory_item_id: model.text(),
    stock_location_id: model.text(),
    quantity: model.number(),
    status: model
      .enum(ReservationStatus)
      .default(ReservationStatus.ACTIVE),
    expires_at: model.dateTime(),
    bundle_id: model.text().nullable(),
  })
  .indexes([
    {
      on: ["cart_id", "status"],
    },
    {
      on: ["product_variant_id", "status"],
    },
    {
      on: ["expires_at", "status"],
    },
  ]);
