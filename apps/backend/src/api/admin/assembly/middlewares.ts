import {
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { authenticateAndAuthorizeRoles } from "../../middlewares/authorize-roles";
import {
  AdminGetAssemblyWorkOrders,
  AdminUpdateAssemblyWorkOrder,
} from "./validators";

export const adminAssemblyMiddlewares: MiddlewareRoute[] = [
  {
    method: "ALL",
    matcher: "/admin/assembly*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "fulfillment_technician",
        "qc_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: ["GET"],
    matcher: "/admin/assembly",
    middlewares: [
      validateAndTransformQuery(AdminGetAssemblyWorkOrders, {
        defaults: ["id", "order_id", "assembly_status", "created_at"],
        isList: true,
      }),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/assembly/:id",
    middlewares: [validateAndTransformBody(AdminUpdateAssemblyWorkOrder)],
  },
];
