import {
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { authenticateAndAuthorizeRoles } from "../../middlewares/authorize-roles";
import { approvalTransformQueryConfig } from "./query-config";
import { AdminGetApprovals, AdminUpdateApproval } from "./validators";

export const adminApprovalsMiddlewares: MiddlewareRoute[] = [
  {
    method: "ALL",
    matcher: "/admin/approvals*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "sales_manager",
        "finance_manager",
        "super_admin",
      ]),
    ],
  },
  {
    method: ["GET"],
    matcher: "/admin/approvals",
    middlewares: [
      validateAndTransformQuery(
        AdminGetApprovals,
        approvalTransformQueryConfig
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/approvals/:id",
    middlewares: [validateAndTransformBody(AdminUpdateApproval)],
  },
];
