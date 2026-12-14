import { authenticate, validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { z } from "zod";

const StoreWishlistPostBody = z
  .object({
    product_id: z.string().trim().min(1).optional(),
    merge_product_ids: z.array(z.string().trim().min(1)).max(100).optional(),
  })
  .refine(
    (val) => Boolean(val.product_id) || Array.isArray(val.merge_product_ids),
    { message: "product_id or merge_product_ids is required." }
  );

export const storeWishlistMiddlewares: MiddlewareRoute[] = [
  {
    method: "ALL",
    matcher: "/store/wishlist*",
    middlewares: [authenticate("customer", ["session", "bearer"])],
  },
  {
    method: ["POST"],
    matcher: "/store/wishlist",
    middlewares: [validateAndTransformBody(StoreWishlistPostBody)],
  },
];
