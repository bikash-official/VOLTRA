import { allowFields } from "@medusajs/framework/http";
import { defineMiddlewares } from "@medusajs/medusa";
import { adminMiddlewares } from "./admin/middlewares";
import { createRateLimiter } from "./middlewares/rate-limiter";
import { securityHeadersMiddleware } from "./middlewares/security-headers";
import { validateAdminUploadMiddleware, validateMediaUrlsBodyMiddleware } from "./middlewares/validate-upload";
import { storeMiddlewares } from "./store/middlewares";

const authRateLimiter = createRateLimiter({
  name: "auth",
  windowMs: 60 * 1000,
  max: 30,
  keyBy: "ip_user",
  message: "Too many authentication attempts. Please wait a minute before retrying.",
});

const couponRateLimiter = createRateLimiter({
  name: "coupon",
  windowMs: 60 * 1000,
  max: 25,
  keyBy: "ip_user",
  message: "Too many promotion code attempts. Please wait a minute before retrying.",
});

const newsletterRateLimiter = createRateLimiter({
  name: "newsletter",
  windowMs: 60 * 1000,
  max: 15,
  keyBy: "ip",
  message: "Too many newsletter subscription attempts. Please wait before retrying.",
});

const searchRateLimiter = createRateLimiter({
  name: "search",
  windowMs: 60 * 1000,
  max: 120,
  keyBy: "ip_user",
  onlyWhen: (req) => typeof req.query?.q === "string" && req.query.q.trim().length > 0,
  message: "Too many search requests. Please pause briefly and try again.",
});

export default defineMiddlewares({
  routes: [
    {
      method: "ALL",
      matcher: "/*",
      middlewares: [securityHeadersMiddleware],
    },
    {
      method: ["POST"],
      matcher: "/auth/*",
      middlewares: [authRateLimiter],
    },
    {
      method: ["POST"],
      matcher: "/store/coupons/validate",
      middlewares: [couponRateLimiter],
    },
    {
      method: ["POST"],
      matcher: "/store/carts/:id/promotions",
      middlewares: [couponRateLimiter],
    },
    {
      method: ["POST"],
      matcher: "/store/newsletter/subscribe",
      middlewares: [newsletterRateLimiter],
    },
    {
      method: ["GET"],
      matcher: "/store/products",
      middlewares: [searchRateLimiter],
    },
    {
      method: ["POST"],
      matcher: "/admin/uploads*",
      middlewares: [validateAdminUploadMiddleware],
    },
    {
      method: ["POST", "PATCH"],
      matcher: "/admin/brands*",
      middlewares: [validateMediaUrlsBodyMiddleware],
    },
    {
      method: ["POST", "PATCH"],
      matcher: "/admin/content*",
      middlewares: [validateMediaUrlsBodyMiddleware],
    },
    {
      method: ["POST", "PATCH"],
      matcher: "/admin/companies*",
      middlewares: [validateMediaUrlsBodyMiddleware],
    },
    {
      method: ["POST"],
      matcher: "/webhooks/stripe",
      bodyParser: { preserveRawBody: true },
    },
    ...adminMiddlewares,
    ...storeMiddlewares,
    {
      matcher: "/store/customers/me",
      middlewares: [allowFields("employee")],
    },
    {
      matcher: "/store/carts",
      middlewares: [
        allowFields(
          "company",
          "company.approval_settings",
          "approvals",
          "approval_status"
        ),
      ],
    },
  ],
});
