import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  Modules,
  PaymentWebhookEvents,
} from "@medusajs/framework/utils";
import {
  getStripePaymentConfig,
  verifyStripeWebhookSignature,
} from "../../../lib/stripe-config";

const STRIPE_PROVIDER_ID = "pp_stripe_stripe";
const STRIPE_WEBHOOK_PROVIDER = "stripe_stripe";

/**
 * POST /webhooks/stripe
 *
 * Synchronously verifies Stripe's `Stripe-Signature` HMAC-SHA256 header against
 * `STRIPE_WEBHOOK_SECRET` (from AWS Secrets Manager) before forwarding the event
 * to Medusa's native `payment.webhook_received` handler.
 *
 * Returns 503 when Stripe keys/webhook secret are not configured (placeholder/local mode),
 * 400 when signature verification fails, and 200 once verified and queued.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER);
  const stripeConfig = getStripePaymentConfig();

  if (!stripeConfig.enabled || !stripeConfig.webhookSecret) {
    return res.status(503).json({
      message:
        "Stripe payment webhooks are not active in this environment. Populate STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in Secrets Manager.",
    });
  }

  const rawBody = (req as MedusaRequest & { rawBody?: Buffer | string }).rawBody;
  const verification = verifyStripeWebhookSignature({
    rawBody,
    signatureHeader: req.headers["stripe-signature"],
    webhookSecret: stripeConfig.webhookSecret,
  });

  if (!verification.valid) {
    logger.warn(`[corewave-stripe-webhook] Rejected webhook: ${verification.reason}`);
    return res.status(400).json({
      message: `Webhook signature verification failed: ${verification.reason}`,
    });
  }

  try {
    const paymentService = req.scope.resolve(Modules.PAYMENT);
    const providers = await paymentService.listPaymentProviders({
      id: STRIPE_PROVIDER_ID,
      is_enabled: true,
    });

    if (!providers.length) {
      return res.status(503).json({
        message: `Payment provider ${STRIPE_PROVIDER_ID} is not enabled`,
      });
    }

    const eventBus = req.scope.resolve(Modules.EVENT_BUS);
    await eventBus.emit(
      {
        name: PaymentWebhookEvents.WebhookReceived,
        data: {
          provider: STRIPE_WEBHOOK_PROVIDER,
          payload: {
            data: req.body,
            rawData: rawBody,
            headers: req.headers,
          },
        },
      },
      {
        delay: 5000,
        attempts: 3,
      }
    );

    const parsedBody = (req.body || {}) as { id?: string; type?: string };
    return res.status(200).json({
      received: true,
      verified: true,
      event_id: parsedBody.id ?? null,
      event_type: parsedBody.type ?? null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown webhook dispatch error";
    logger.error(`[corewave-stripe-webhook] Failed to process verified webhook: ${message}`);
    return res.status(500).json({
      message: "Failed to queue verified Stripe webhook event.",
    });
  }
}
