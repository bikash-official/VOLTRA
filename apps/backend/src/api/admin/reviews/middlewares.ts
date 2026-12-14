import { validateAndTransformBody } from "@medusajs/framework";
import { z } from "@medusajs/framework/zod";
import { MiddlewareRoute } from "@medusajs/medusa";
import { authenticateAndAuthorizeRoles } from "../../middlewares/authorize-roles";

const AdminModerateReviewBody = z.object({
  status: z.enum(["approved", "rejected"]),
});

const AdminModerateQuestionBody = z.object({
  status: z.enum(["approved", "rejected"]),
  answer: z.string().trim().max(2000).optional(),
});

export const adminReviewsMiddlewares: MiddlewareRoute[] = [
  {
    method: "ALL",
    matcher: "/admin/reviews*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "catalogue_manager",
        "support_agent",
        "super_admin",
      ]),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/reviews/:id",
    middlewares: [validateAndTransformBody(AdminModerateReviewBody)],
  },
  {
    method: "ALL",
    matcher: "/admin/questions*",
    middlewares: [
      ...authenticateAndAuthorizeRoles([
        "catalogue_manager",
        "support_agent",
        "super_admin",
      ]),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/questions/:id",
    middlewares: [validateAndTransformBody(AdminModerateQuestionBody)],
  },
];
