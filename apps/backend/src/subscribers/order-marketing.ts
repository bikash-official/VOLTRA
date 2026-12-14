import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { SubscriberArgs, SubscriberConfig } from "@medusajs/medusa";
import { MARKETING_MODULE } from "../modules/marketing";
import MarketingModuleService from "../modules/marketing/service";
import { recordCouponUsageWorkflow } from "../workflows/marketing/workflows";

export default async function orderMarketingHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const marketing: MarketingModuleService =
    container.resolve(MARKETING_MODULE);

  try {
    const {
      data: [order],
    } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "customer_id",
        "email",
        "discount_total",
        "cart.id",
        "cart.promotions.id",
        "cart.promotions.code",
      ],
      filters: { id: data.id },
    });

    if (!order) return;

    let cartPromos: any[] = Array.isArray((order as any)?.cart?.promotions)
      ? (order as any).cart.promotions
      : [];

    const resolvedCartId: string | null =
      (order as any)?.cart?.id ?? (order as any)?.cart_id ?? null;

    if (cartPromos.length === 0 && resolvedCartId) {
      const {
        data: [cart],
      } = await query
        .graph({
          entity: "cart",
          fields: ["id", "promotions.id", "promotions.code"],
          filters: { id: resolvedCartId },
        })
        .catch(() => ({ data: [] }));
      cartPromos = Array.isArray((cart as any)?.promotions)
        ? (cart as any).promotions
        : [];
    }

    const promoCodes: string[] = cartPromos
      .map((p: any) => p?.code)
      .filter((c: unknown): c is string => typeof c === "string" && Boolean(c.trim()));

    if (promoCodes.length === 0) return;

    const rules = await marketing.listCouponRules({});
    const ruleCodeSet = new Set(rules.map((r) => r.code.toUpperCase()));

    for (const code of promoCodes) {
      if (!ruleCodeSet.has(code.trim().toUpperCase())) continue;
      await recordCouponUsageWorkflow(container).run({
        input: {
          code,
          order_id: order.id,
          customer_id: (order as any).customer_id ?? null,
          customer_email: (order as any).email ?? null,
          discount_amount_aud: Number((order as any).discount_total ?? 0),
        },
      });
    }
  } catch (err) {
    logger.warn(
      `[marketing] Could not record coupon usage for order ${data.id}: ${
        err instanceof Error ? err.message : String(err)
      }`
    );
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
};
