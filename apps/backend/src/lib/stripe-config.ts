import crypto from "crypto";

const PLACEHOLDER_PREFIXES = [
  "replace_",
  "your_",
  "placeholder",
  "changeme",
  "todo",
];

function normalizeEnvValue(value?: string | null): string {
  return typeof value === "string" ? value.trim() : "";
}

function isPlaceholderValue(value: string): boolean {
  const lower = value.toLowerCase();
  return PLACEHOLDER_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

export function isConfiguredStripeSecretKey(value?: string | null): boolean {
  const trimmed = normalizeEnvValue(value);
  if (!trimmed || isPlaceholderValue(trimmed)) {
    return false;
  }
  return /^(?:sk|rk)_(?:test|live)_[A-Za-z0-9]{8,}$/.test(trimmed);
}

export function isConfiguredStripePublicKey(value?: string | null): boolean {
  const trimmed = normalizeEnvValue(value);
  if (!trimmed || isPlaceholderValue(trimmed)) {
    return false;
  }
  return /^pk_(?:test|live)_[A-Za-z0-9]{8,}$/.test(trimmed);
}

export function isConfiguredStripeWebhookSecret(value?: string | null): boolean {
  const trimmed = normalizeEnvValue(value);
  if (!trimmed || isPlaceholderValue(trimmed)) {
    return false;
  }
  return /^whsec_[A-Za-z0-9]{8,}$/.test(trimmed);
}

export interface StripePaymentConfig {
  enabled: boolean;
  apiKey?: string;
  publicKey?: string;
  webhookSecret?: string;
}

export function getStripePaymentConfig(
  env: Record<string, string | undefined> = process.env
): StripePaymentConfig {
  const rawSecret = normalizeEnvValue(env.STRIPE_SECRET_KEY);
  const rawPublic = normalizeEnvValue(
    env.STRIPE_PUBLIC_KEY || env.NEXT_PUBLIC_STRIPE_KEY
  );
  const rawWebhook = normalizeEnvValue(env.STRIPE_WEBHOOK_SECRET);

  const hasSecret = isConfiguredStripeSecretKey(rawSecret);
  const hasPublic = isConfiguredStripePublicKey(rawPublic);
  const hasWebhook = isConfiguredStripeWebhookSecret(rawWebhook);

  return {
    enabled: hasSecret,
    ...(hasSecret ? { apiKey: rawSecret } : {}),
    ...(hasPublic ? { publicKey: rawPublic } : {}),
    ...(hasWebhook ? { webhookSecret: rawWebhook } : {}),
  };
}

export interface StripeWebhookVerificationInput {
  rawBody: Buffer | string | undefined;
  signatureHeader: string | string[] | undefined;
  webhookSecret: string;
  toleranceSeconds?: number;
  nowSeconds?: number;
}

export type StripeWebhookVerificationResult =
  | { valid: true; timestamp: number }
  | { valid: false; reason: string };

/**
 * Verifies Stripe's `Stripe-Signature` header (`t=<unix>,v1=<hmac_sha256_hex>`)
 * using constant-time digest comparison and replay timestamp tolerance.
 */
export function verifyStripeWebhookSignature({
  rawBody,
  signatureHeader,
  webhookSecret,
  toleranceSeconds = 300,
  nowSeconds = Math.floor(Date.now() / 1000),
}: StripeWebhookVerificationInput): StripeWebhookVerificationResult {
  if (!isConfiguredStripeWebhookSecret(webhookSecret)) {
    return { valid: false, reason: "Stripe webhook secret is not configured" };
  }

  const headerValue = Array.isArray(signatureHeader)
    ? signatureHeader[0]
    : signatureHeader;

  if (!headerValue || typeof headerValue !== "string") {
    return { valid: false, reason: "Missing Stripe-Signature header" };
  }

  if (rawBody === undefined || rawBody === null) {
    return { valid: false, reason: "Missing raw webhook request body" };
  }

  const rawPayload = Buffer.isBuffer(rawBody)
    ? rawBody.toString("utf8")
    : String(rawBody);

  let timestamp: number | null = null;
  const v1Signatures: string[] = [];

  for (const part of headerValue.split(",")) {
    const idx = part.indexOf("=");
    if (idx <= 0) {
      continue;
    }
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === "t") {
      const parsed = Number(val);
      if (Number.isFinite(parsed) && parsed > 0) {
        timestamp = parsed;
      }
    } else if (key === "v1" && val) {
      v1Signatures.push(val);
    }
  }

  if (timestamp === null || v1Signatures.length === 0) {
    return {
      valid: false,
      reason: "Malformed Stripe-Signature header (expected t and v1 fields)",
    };
  }

  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    return {
      valid: false,
      reason: "Stripe webhook timestamp is outside the allowed tolerance window",
    };
  }

  const expectedHex = crypto
    .createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${rawPayload}`, "utf8")
    .digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "utf8");

  const matched = v1Signatures.some((candidate) => {
    if (!/^[a-fA-F0-9]+$/.test(candidate)) {
      return false;
    }
    const candidateBuf = Buffer.from(candidate.toLowerCase(), "utf8");
    if (candidateBuf.length !== expectedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(candidateBuf, expectedBuf);
  });

  if (!matched) {
    return { valid: false, reason: "Stripe webhook HMAC signature mismatch" };
  }

  return { valid: true, timestamp };
}
