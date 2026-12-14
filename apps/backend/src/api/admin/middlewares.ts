import { MiddlewareRoute } from "@medusajs/medusa";
import { adminAuditMiddleware } from "../middlewares/admin-audit";
import { adminApprovalsMiddlewares } from "./approvals/middlewares";
import { adminAssemblyMiddlewares } from "./assembly/middlewares";
import { adminCompaniesMiddlewares } from "./companies/middlewares";
import { adminMerchandisingMiddlewares } from "./merchandising/middlewares";
import { adminQuotesMiddlewares } from "./quotes/middlewares";
import { adminRbacMiddlewares } from "./rbac/middlewares";
import { adminReviewsMiddlewares } from "./reviews/middlewares";

export const adminMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST", "PATCH", "PUT", "DELETE"],
    matcher: "/admin/*",
    middlewares: [adminAuditMiddleware],
  },
  ...adminRbacMiddlewares,
  ...adminCompaniesMiddlewares,
  ...adminQuotesMiddlewares,
  ...adminApprovalsMiddlewares,
  ...adminAssemblyMiddlewares,
  ...adminReviewsMiddlewares,
  ...adminMerchandisingMiddlewares,
];
