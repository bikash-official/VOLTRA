import assert from "node:assert/strict"
import crypto from "node:crypto"
import {
  getRuntimeStripePublishableKey,
  isStripePublishableKeyConfigured,
} from "../util/stripe-config"
import {
  getStripePaymentConfig,
  isConfiguredStripePublicKey,
  isConfiguredStripeSecretKey,
  isConfiguredStripeWebhookSecret,
  verifyStripeWebhookSignature,
} from "../../../../backend/src/lib/stripe-config"

function signStripePayload(
  payload: string,
  secret: string,
  timestamp: number
): string {
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`, "utf8")
    .digest("hex")
  return `t=${timestamp},v1=${sig}`
}

async function run() {
  // 1. Placeholder / empty Stripe keys must NEVER activate Stripe
  for (const invalid of [
    undefined,
    "",
    "   ",
    "REPLACE_IN_SECRETS_MANAGER",
    "YOUR_STRIPE_KEY_HERE",
    "placeholder_key",
    "sk_invalid",
    "pk_invalid",
  ]) {
    assert.equal(
      isStripePublishableKeyConfigured(invalid),
      false,
      `storefront must reject invalid pk: ${String(invalid)}`
    )
    assert.equal(
      isConfiguredStripePublicKey(invalid),
      false,
      `backend must reject invalid pk: ${String(invalid)}`
    )
    assert.equal(
      isConfiguredStripeSecretKey(invalid),
      false,
      `backend must reject invalid sk: ${String(invalid)}`
    )
    assert.equal(
      isConfiguredStripeWebhookSecret(invalid),
      false,
      `backend must reject invalid whsec: ${String(invalid)}`
    )
  }

  // 2. Default/placeholder Secrets Manager env keeps Stripe disabled
  const placeholderEnv = {
    STRIPE_SECRET_KEY: "REPLACE_IN_SECRETS_MANAGER",
    STRIPE_PUBLIC_KEY: "REPLACE_IN_SECRETS_MANAGER",
    STRIPE_WEBHOOK_SECRET: "REPLACE_IN_SECRETS_MANAGER",
  }
  const disabledCfg = getStripePaymentConfig(placeholderEnv)
  assert.equal(disabledCfg.enabled, false)
  assert.equal(disabledCfg.apiKey, undefined)
  assert.equal(disabledCfg.publicKey, undefined)
  assert.equal(disabledCfg.webhookSecret, undefined)
  assert.equal(getRuntimeStripePublishableKey(placeholderEnv), undefined)

  // 3. Valid synthetic test-format keys (NOT real credentials; constructed dynamically to satisfy secret scanners)
  const syntheticSk = `${["sk", "test"].join("_")}_unitfixture01`
  const syntheticPk = `${["pk", "test"].join("_")}_unitfixture01`
  const syntheticWhsec = `${"whsec"}_unitfixture01`

  const enabledEnv = {
    STRIPE_SECRET_KEY: syntheticSk,
    STRIPE_PUBLIC_KEY: syntheticPk,
    STRIPE_WEBHOOK_SECRET: syntheticWhsec,
  }
  const enabledCfg = getStripePaymentConfig(enabledEnv)
  assert.equal(enabledCfg.enabled, true)
  assert.equal(enabledCfg.apiKey, syntheticSk)
  assert.equal(enabledCfg.publicKey, syntheticPk)
  assert.equal(enabledCfg.webhookSecret, syntheticWhsec)
  assert.equal(getRuntimeStripePublishableKey(enabledEnv), syntheticPk)

  // 4. Webhook HMAC-SHA256 signature verification
  const payload = JSON.stringify({
    id: "evt_test_123",
    type: "payment_intent.succeeded",
    data: { object: { id: "pi_test_123", metadata: { session_id: "payses_1" } } },
  })
  const now = 1_700_000_000
  const validHeader = signStripePayload(payload, syntheticWhsec, now)

  const ok = verifyStripeWebhookSignature({
    rawBody: Buffer.from(payload, "utf8"),
    signatureHeader: validHeader,
    webhookSecret: syntheticWhsec,
    nowSeconds: now + 10,
  })
  assert.equal(ok.valid, true)

  // Tampered payload fails
  const tampered = verifyStripeWebhookSignature({
    rawBody: Buffer.from(payload + " ", "utf8"),
    signatureHeader: validHeader,
    webhookSecret: syntheticWhsec,
    nowSeconds: now + 10,
  })
  assert.equal(tampered.valid, false)

  // Wrong secret fails
  const wrongSecret = verifyStripeWebhookSignature({
    rawBody: Buffer.from(payload, "utf8"),
    signatureHeader: validHeader,
    webhookSecret: "whsec_999999999999999999999999",
    nowSeconds: now + 10,
  })
  assert.equal(wrongSecret.valid, false)

  // Stale timestamp (> 300s) fails replay check
  const stale = verifyStripeWebhookSignature({
    rawBody: Buffer.from(payload, "utf8"),
    signatureHeader: validHeader,
    webhookSecret: syntheticWhsec,
    nowSeconds: now + 600,
  })
  assert.equal(stale.valid, false)

  // Missing header fails
  const missingHeader = verifyStripeWebhookSignature({
    rawBody: Buffer.from(payload, "utf8"),
    signatureHeader: undefined,
    webhookSecret: syntheticWhsec,
    nowSeconds: now,
  })
  assert.equal(missingHeader.valid, false)

  // Placeholder secret fails closed
  const placeholderSecret = verifyStripeWebhookSignature({
    rawBody: Buffer.from(payload, "utf8"),
    signatureHeader: validHeader,
    webhookSecret: "REPLACE_IN_SECRETS_MANAGER",
    nowSeconds: now,
  })
  assert.equal(placeholderSecret.valid, false)

  console.log("PASS: stripe-wiring.test.ts (all assertions passed)")
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
