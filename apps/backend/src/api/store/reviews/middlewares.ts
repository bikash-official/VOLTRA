import {
  authenticate,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
  validateAndTransformBody,
} from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { z } from "@medusajs/framework/zod";

const UNSAFE_HTML_PATTERN = /<[^>]*>|javascript:|on\w+\s*=/i;

const CreateStoreReviewBody = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .refine((v) => !UNSAFE_HTML_PATTERN.test(v), {
      message: "HTML or script markup is not allowed in review titles.",
    }),
  body: z
    .string()
    .trim()
    .min(10)
    .max(2000)
    .refine((v) => !UNSAFE_HTML_PATTERN.test(v), {
      message: "HTML or script markup is not allowed in review comments.",
    }),
});

const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_REVIEWS_PER_WINDOW = 5;
const reviewSubmissionsByActor = new Map<string, number[]>();

const reviewRateLimiter = (
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) => {
  const actorKey =
    (req as any).auth_context?.actor_id ||
    req.ip ||
    "anonymous";
  const now = Date.now();
  const recent = (reviewSubmissionsByActor.get(actorKey) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );

  if (recent.length >= MAX_REVIEWS_PER_WINDOW) {
    res.status(429).json({
      message:
        "Too many review submissions. Please wait a few minutes before submitting another review.",
    });
    return;
  }

  recent.push(now);
  reviewSubmissionsByActor.set(actorKey, recent);
  next();
};

const CreateStoreQuestionBody = z.object({
  question: z
    .string()
    .trim()
    .min(10)
    .max(1000)
    .refine((v) => !UNSAFE_HTML_PATTERN.test(v), {
      message: "HTML or script markup is not allowed in product questions.",
    }),
});

export const storeReviewsMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/store/products/:id/reviews",
    middlewares: [
      authenticate("customer", ["session", "bearer"]),
      reviewRateLimiter,
      validateAndTransformBody(CreateStoreReviewBody),
    ],
  },
  {
    method: ["POST"],
    matcher: "/store/products/:id/questions",
    middlewares: [
      authenticate("customer", ["session", "bearer"]),
      reviewRateLimiter,
      validateAndTransformBody(CreateStoreQuestionBody),
    ],
  },
];
