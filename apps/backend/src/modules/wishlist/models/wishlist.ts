import { model } from "@medusajs/framework/utils";

export const CustomerWishlist = model.define("customer_wishlist", {
  id: model
    .id({
      prefix: "wl",
    })
    .primaryKey(),
  customer_id: model.text().unique(),
  product_ids: model.json().nullable(),
});
