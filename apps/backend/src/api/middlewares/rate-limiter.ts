import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import type { RequestHandler } from "express";

export interface RateLimiterOptions {
  name: string;
  windowMs: number;
  max: number;
  keyBy?: "ip" | "ip_user";
  onlyWhen?: (req: MedusaRequest) => boolean;
  message?: string;
}

interface CounterBucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, CounterBucket>();

function getClientIp(req: MedusaRequest): string {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) {
    return xff.split(",")[0].trim();
  }
  if (Array.isArray(xff) && xff.length > 0) {
    return String(xff[0]).split(",")[0].trim();
  }
  return req.ip || (req.socket as any)?.remoteAddress || "127.0.0.1";
}

function getActorSegment(req: MedusaRequest): string {
  const actorId = (req as any).auth_context?.actor_id;
  if (typeof actorId === "string" && actorId.trim()) {
    return actorId.trim();
  }
  const email = (req.body as any)?.email;
  if (typeof email === "string" && email.trim()) {
    return email.trim().toLowerCase().slice(0, 120);
  }
  return "anon";
}

function sweepExpired(now: number) {
  if (memoryBuckets.size < 2000) return;
  for (const [k, v] of memoryBuckets.entries()) {
    if (v.resetAt <= now) memoryBuckets.delete(k);
  }
}

export function createRateLimiter(options: RateLimiterOptions): RequestHandler {
  const {
    name,
    windowMs,
    max,
    keyBy = "ip_user",
    onlyWhen,
    message = "Too many requests. Please slow down and try again shortly.",
  } = options;

  return (
    req: MedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    if (onlyWhen && !onlyWhen(req)) {
      return next();
    }

    const now = Date.now();
    sweepExpired(now);

    const ip = getClientIp(req);
    const actor = keyBy === "ip_user" ? getActorSegment(req) : "ip";
    const key = `cw_rl:${name}:${ip}:${actor}`;

    let bucket = memoryBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      memoryBuckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, max - bucket.count);
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > max) {
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        type: "too_many_requests",
        message,
        retry_after_seconds: retryAfterSec,
      });
    }

    return next();
  };
}
