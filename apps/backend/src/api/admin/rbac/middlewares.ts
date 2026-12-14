import { validateAndTransformBody } from "@medusajs/framework";
import { z } from "@medusajs/framework/zod";
import { MiddlewareRoute } from "@medusajs/medusa";
import { STAFF_ROLES } from "../../../lib/rbac";
import { authenticateAndAuthorizeRoles } from "../../middlewares/authorize-roles";

export const AssignStaffRoleSchema = z.object({
  user_id: z.string().trim().min(1),
  role: z.enum(STAFF_ROLES),
});

export const adminRbacMiddlewares: MiddlewareRoute[] = [
  // Authenticated self-permissions probe (any valid CoreWave staff role)
  {
    method: ["GET"],
    matcher: "/admin/me/permissions",
    middlewares: [...authenticateAndAuthorizeRoles(STAFF_ROLES)],
  },

  // Roles governance (super_admin only)
  {
    method: "ALL",
    matcher: "/admin/roles*",
    middlewares: [...authenticateAndAuthorizeRoles(["super_admin"])],
  },
  {
    method: ["POST"],
    matcher: "/admin/roles/assign",
    middlewares: [validateAndTransformBody(AssignStaffRoleSchema)],
  },

  // Audit log (read-only for super_admin + finance_manager; mutations explicitly rejected in handler)
  {
    method: "ALL",
    matcher: "/admin/audit*",
    middlewares: [
      ...authenticateAndAuthorizeRoles(["super_admin", "finance_manager"]),
    ],
  },

  // Finance & refunds (finance_manager + super_admin)
  {
    method: "ALL",
    matcher: "/admin/finance*",
    middlewares: [
      ...authenticateAndAuthorizeRoles(["finance_manager", "super_admin"]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/rmas*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "support_agent",
        "qc_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/rmas",
    middlewares: [
      validateAndTransformBody(
        z.object({
          order_id: z.string().trim().min(1),
          customer_id: z.string().trim().nullable().optional(),
          type: z.enum(["return", "repair", "warranty_claim"]).default("return"),
          reason: z.string().trim().min(2).max(200),
          description: z.string().trim().max(2000).nullable().optional(),
          serial_number: z.string().trim().max(120).nullable().optional(),
          refund_amount: z.coerce.number().min(0).nullable().optional(),
          replacement_product_variant_id: z.string().trim().nullable().optional(),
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
    method: ["POST"],
    matcher: "/admin/rmas/:id",
    middlewares: [
      validateAndTransformBody(
        z.object({
          status: z.enum([
            "requested",
            "approved",
            "in_progress",
            "completed",
            "rejected",
          ]),
          note: z.string().trim().max(1000).nullable().optional(),
          technician_notes: z.string().trim().max(2000).nullable().optional(),
          refund_amount: z.coerce.number().min(0).nullable().optional(),
          refund_reason_code: z.string().trim().nullable().optional(),
          replacement_product_variant_id: z.string().trim().nullable().optional(),
          issue_refund: z.boolean().optional(),
        })
      ),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/support*",
    middlewares: [
      ...authenticateAndAuthorizeRoles(["support_agent", "super_admin"]),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/support/tickets",
    middlewares: [
      validateAndTransformBody(
        z.object({
          customer_id: z.string().trim().min(1),
          order_id: z.string().trim().nullable().optional(),
          subject: z.string().trim().min(3).max(200),
          description: z.string().trim().min(5).max(4000),
          priority: z.enum(["low", "medium", "high"]).optional(),
          assigned_to: z.string().trim().nullable().optional(),
        })
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/support/tickets/:id",
    middlewares: [
      validateAndTransformBody(
        z.object({
          status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
          priority: z.enum(["low", "medium", "high"]).optional(),
          assigned_to: z.string().trim().nullable().optional(),
        })
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/support/tickets/:id/messages",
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
    matcher: "/admin/refunds*",
    middlewares: [
      ...authenticateAndAuthorizeRoles(["finance_manager", "super_admin"]),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/refunds",
    middlewares: [
      validateAndTransformBody(
        z.object({
          order_id: z.string().trim().min(1),
          payment_id: z.string().trim().nullable().optional(),
          rma_id: z.string().trim().nullable().optional(),
          amount_aud: z.coerce.number().positive(),
          reason_code: z.string().trim().min(1).max(100),
          notes: z.string().trim().max(1000).nullable().optional(),
        })
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/refunds/reasons",
    middlewares: [
      validateAndTransformBody(
        z.object({
          id: z.string().trim().optional(),
          code: z.string().trim().min(2).max(60),
          label: z.string().trim().min(2).max(120),
          description: z.string().trim().max(500).nullable().optional(),
          requires_rma: z.boolean().optional(),
          is_active: z.boolean().optional(),
        })
      ),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/invoices*",
    middlewares: [
      ...authenticateAndAuthorizeRoles(["finance_manager", "super_admin"]),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/invoices",
    middlewares: [
      validateAndTransformBody(
        z.object({
          order_id: z.string().trim().min(1),
        })
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/invoices/:id",
    middlewares: [
      validateAndTransformBody(
        z.object({
          status: z.enum(["draft", "issued", "paid", "overdue", "cancelled"]),
        })
      ),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/payments*",
    middlewares: [
      ...authenticateAndAuthorizeRoles(["finance_manager", "super_admin"]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/refund-reasons*",
    middlewares: [
      ...authenticateAndAuthorizeRoles(["finance_manager", "super_admin"]),
    ],
  },

  // Products, Categories, Collections, Brands (catalogue_manager + merchandiser + super_admin)
  {
    method: "ALL",
    matcher: "/admin/products*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "catalogue_manager",
        "merchandiser",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/product-categories*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "catalogue_manager",
        "merchandiser",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/collections*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "catalogue_manager",
        "merchandiser",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/product-types*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "catalogue_manager",
        "merchandiser",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/product-tags*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "catalogue_manager",
        "merchandiser",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/brands*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "catalogue_manager",
        "merchandiser",
        "supplier_manager",
        "marketing_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/content*",
    middlewares: [
      ...authenticateAndAuthorizeRoles(["marketing_manager", "super_admin"]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/coupons*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "marketing_manager",
        "merchandiser",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/newsletter*",
    middlewares: [
      ...authenticateAndAuthorizeRoles(["marketing_manager", "super_admin"]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/prebuilts*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "marketing_manager",
        "catalogue_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/comparison*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "marketing_manager",
        "catalogue_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/reports*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "finance_manager",
        "sales_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/uploads*",
    middlewares: [...authenticateAndAuthorizeRoles(STAFF_ROLES)],
  },
  {
    method: "ALL",
    matcher: "/admin/price-lists*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "catalogue_manager",
        "sales_manager",
        "merchandiser",
        "super_admin",
      ]),
    ],
  },

  // Orders & Customers (sales_manager + support_agent + finance_manager + super_admin)
  {
    method: "ALL",
    matcher: "/admin/orders*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "sales_manager",
        "support_agent",
        "finance_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/draft-orders*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "sales_manager",
        "support_agent",
        "finance_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/customers*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "sales_manager",
        "support_agent",
        "finance_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/customer-groups*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "sales_manager",
        "support_agent",
        "finance_manager",
        "super_admin",
      ]),
    ],
  },

  // Inventory & Warehouses (including custom inventory ops, warehouses & dispatch rules)
  {
    method: "ALL",
    matcher: "/admin/inventory*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "inventory_manager",
        "fulfillment_technician",
        "qc_manager",
        "purchasing_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/inventory/adjust",
    middlewares: [
      validateAndTransformBody(
        z.object({
          inventory_item_id: z.string().trim().min(1),
          stock_location_id: z.string().trim().min(1),
          adjustment: z.coerce.number().int().optional(),
          stocked_quantity: z.coerce.number().int().min(0).optional(),
        })
      ),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/inventory-items*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "inventory_manager",
        "fulfillment_technician",
        "qc_manager",
        "purchasing_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/stock-locations*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "inventory_manager",
        "fulfillment_technician",
        "qc_manager",
        "purchasing_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/warehouses*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "inventory_manager",
        "fulfillment_technician",
        "qc_manager",
        "purchasing_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/dispatch-rules*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "inventory_manager",
        "fulfillment_technician",
        "qc_manager",
        "purchasing_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/reservations*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "inventory_manager",
        "fulfillment_technician",
        "qc_manager",
        "super_admin",
      ]),
    ],
  },

  // Suppliers & Procurement (supplier_manager + purchasing_manager + super_admin)
  {
    method: "ALL",
    matcher: "/admin/suppliers*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "supplier_manager",
        "purchasing_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/suppliers",
    middlewares: [
      validateAndTransformBody(
        z.object({
          id: z.string().trim().optional(),
          name: z.string().trim().min(2).max(160),
          code: z.string().trim().min(2).max(60),
          contacts: z.record(z.string(), z.unknown()).nullable().optional(),
          currency: z.string().trim().max(10).optional(),
          lead_time_days: z.coerce.number().int().min(0).max(180).optional(),
          status: z.enum(["active", "paused", "archived"]).optional(),
          api_adapter: z.string().trim().max(60).optional(),
        })
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/suppliers/:id/products",
    middlewares: [
      validateAndTransformBody(
        z.object({
          id: z.string().trim().optional(),
          product_variant_id: z.string().trim().min(1),
          supplier_sku: z.string().trim().min(1).max(120),
          supplier_cost: z.coerce.number().min(0).max(1000000),
          supplier_availability: z.enum(["in_stock", "limited", "out_of_stock"]),
          supplier_eta_days: z.coerce.number().int().min(0).max(365).nullable().optional(),
        })
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/suppliers/catalog/import",
    middlewares: [
      validateAndTransformBody(
        z.object({
          csv: z.string().min(10),
        })
      ),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/purchase-orders*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "purchasing_manager",
        "supplier_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/purchase-orders",
    middlewares: [
      validateAndTransformBody(
        z.object({
          supplier_id: z.string().trim().min(1),
          stock_location_id: z.string().trim().min(1),
          assembly_work_order_id: z.string().trim().nullable().optional(),
          expected_at: z.string().nullable().optional(),
          notes: z.string().max(1000).nullable().optional(),
          lines: z
            .array(
              z.object({
                supplier_product_id: z.string().trim().optional(),
                product_variant_id: z.string().trim().min(1),
                ordered_qty: z.coerce.number().int().min(1).max(10000),
                unit_cost: z.coerce.number().min(0).optional(),
              })
            )
            .min(1),
        })
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/purchase-orders/:id",
    middlewares: [
      validateAndTransformBody(
        z.object({
          status: z.enum([
            "draft",
            "sent",
            "supplier_confirmed",
            "partially_received",
            "received",
            "closed",
          ]),
          notes: z.string().max(1000).nullable().optional(),
        })
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/purchase-orders/:id/receive",
    middlewares: [
      validateAndTransformBody(
        z.object({
          notes: z.string().max(1000).nullable().optional(),
          items: z
            .array(
              z.object({
                po_line_id: z.string().trim().min(1),
                qty_received: z.coerce.number().int().min(1).max(10000),
              })
            )
            .min(1),
        })
      ),
    ],
  },

  // Promotions & Campaigns
  {
    method: "ALL",
    matcher: "/admin/promotions*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "merchandiser",
        "marketing_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/campaigns*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "merchandiser",
        "marketing_manager",
        "super_admin",
      ]),
    ],
  },

  // Staff Users & Invites (super_admin only, except GET /admin/users/me for any authenticated staff)
  {
    method: "ALL",
    matcher: "/admin/users*",
    middlewares: [
      ...authenticateAndAuthorizeRoles(["super_admin"], {
        allowSelfPaths: ["/admin/users/me"],
      }),
    ],
  },
  {
    method: "ALL",
    matcher: "/admin/invites*",
    middlewares: [...authenticateAndAuthorizeRoles(["super_admin"])],
  },
  {
    method: "ALL",
    matcher: "/admin/api-keys*",
    middlewares: [...authenticateAndAuthorizeRoles(["super_admin"])],
  },

  // Core store settings mutations restricted to super_admin; safe GET bootstrap allowed for staff
  {
    method: ["POST", "PATCH", "PUT", "DELETE"],
    matcher: "/admin/stores*",
    middlewares: [...authenticateAndAuthorizeRoles(["super_admin"])],
  },
  {
    method: ["POST", "PATCH", "PUT", "DELETE"],
    matcher: "/admin/regions*",
    middlewares: [...authenticateAndAuthorizeRoles(["super_admin"])],
  },
  {
    method: ["POST", "PATCH", "PUT", "DELETE"],
    matcher: "/admin/tax-rates*",
    middlewares: [...authenticateAndAuthorizeRoles(["super_admin"])],
  },
  {
    method: ["POST", "PATCH", "PUT", "DELETE"],
    matcher: "/admin/tax-regions*",
    middlewares: [...authenticateAndAuthorizeRoles(["super_admin"])],
  },
  {
    method: ["POST", "PATCH", "PUT", "DELETE"],
    matcher: "/admin/sales-channels*",
    middlewares: [...authenticateAndAuthorizeRoles(["super_admin"])],
  },
  {
    method: ["POST", "PATCH", "PUT", "DELETE"],
    matcher: "/admin/shipping-options*",
    middlewares: [...authenticateAndAuthorizeRoles(["super_admin"])],
  },
  {
    method: ["POST", "PATCH", "PUT", "DELETE"],
    matcher: "/admin/shipping-profiles*",
    middlewares: [...authenticateAndAuthorizeRoles(["super_admin"])],
  },
];
