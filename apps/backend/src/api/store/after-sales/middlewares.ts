import { authenticate, validateAndTransformBody } from "@medusajs/framework";
import { z } from "@medusajs/framework/zod";
import { MiddlewareRoute } from "@medusajs/medusa";

export const storeAfterSalesMiddlewares: MiddlewareRoute[] = [
  {
    method: "ALL",
    matcher: "/store/rmas*",
    middlewares: [authenticate("customer", ["session", "bearer"])],
  },
  {
    method: ["POST"],
    matcher: "/store/rmas",
    middlewares: [
      validateAndTransformBody(
        z.object({
          order_id: z.string().trim().min(1),
          type: z.enum(["return", "repair", "warranty_claim"]).default("return"),
          reason: z.string().trim().min(2).max(200),
          description: z.string().trim().max(2000).nullable().optional(),
          serial_number: z.string().trim().max(120).nullable().optional(),
          refund_amount: z.coerce.number().min(0).nullable().optional(),
          items: z
            .array(
              z.object({
                product_variant_id: z.string().trim().min(1),
                sku: z.string().trim().nullable().optional(),
                title: z.string().trim().nullable().optional(),
                quantity: z.coerce.number().int().min(1).max(100),
                condition_received: z.string().trim().nullable().optional(),
                notes: z.string().trim().nullable().optional(),
              })
            )
            .optional(),
        })
      ),
    ],
  },
  {
    method: "ALL",
    matcher: "/store/support*",
    middlewares: [authenticate("customer", ["session", "bearer"])],
  },
  {
    method: ["POST"],
    matcher: "/store/support/tickets",
    middlewares: [
      validateAndTransformBody(
        z.object({
          order_id: z.string().trim().nullable().optional(),
          subject: z.string().trim().min(3).max(200),
          description: z.string().trim().min(5).max(4000),
          priority: z.enum(["low", "medium", "high"]).optional(),
        })
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/store/support/tickets/:id/messages",
    middlewares: [
      validateAndTransformBody(
        z.object({
          body: z.string().trim().min(1).max(4000),
        })
      ),
    ],
  },
  {
    method: "ALL",
    matcher: "/store/orders/:id/invoice",
    middlewares: [authenticate("customer", ["session", "bearer"])],
  },
];
