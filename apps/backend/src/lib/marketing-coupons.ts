import { MedusaContainer } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { BRAND_MODULE } from "../modules/brand";
import BrandModuleService from "../modules/brand/service";
import { MARKETING_MODULE } from "../modules/marketing";
import MarketingModuleService from "../modules/marketing/service";
import { slugifyBrandHandle } from "../utils/brand-logic";
import {
  CartValidationLineItem,
  CouponValidationOutcome,
  normalizeCouponCode,
  validateCouponEligibility,
  validatePromotionStackingCompatibility,
} from "../utils/marketing-logic";

const MAX_COUPON_CODE_LENGTH = 64;

export async function validateCouponForCartContext(
  container: MedusaContainer,
  params: {
    code: string;
    cart_id?: string | null;
    subtotal_aud?: number;
    shipping_aud?: number;
    customer_id?: string | null;
    customer_email?: string | null;
    items?: CartValidationLineItem[];
  }
): Promise<CouponValidationOutcome> {
  const normalized = normalizeCouponCode(params.code);
  if (
    !normalized ||
    normalized.length > MAX_COUPON_CODE_LENGTH ||
    !/^[A-Z0-9_-]+$/.test(normalized)
  ) {
    return {
      valid: false,
      code: normalized.slice(0, MAX_COUPON_CODE_LENGTH),
      error: "Invalid Code",
      reason: "invalid_input",
      discount_aud: 0,
      free_shipping: false,
      eligible_subtotal_aud: 0,
    };
  }

  const marketing: MarketingModuleService =
    container.resolve(MARKETING_MODULE);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const brandService: BrandModuleService = container.resolve(BRAND_MODULE);

  const [coupon] = await marketing.listCouponRules({ code: normalized });
  if (!coupon) {
    return {
      valid: false,
      code: normalized,
      error: "Invalid Code",
      reason: "not_found",
      discount_aud: 0,
      free_shipping: false,
      eligible_subtotal_aud: 0,
    };
  }

  let subtotalAud = Number(params.subtotal_aud ?? 0);
  let shippingAud = Number(params.shipping_aud ?? 0);
  let customerId = params.customer_id ?? null;
  let customerEmail = params.customer_email ?? null;
  let items: CartValidationLineItem[] = params.items ?? [];

  if (params.cart_id) {
    const {
      data: [cart],
    } = await query.graph({
      entity: "cart",
      fields: [
        "id",
        "customer_id",
        "email",
        "subtotal",
        "item_subtotal",
        "shipping_total",
        "items.id",
        "items.product_id",
        "items.variant_id",
        "items.quantity",
        "items.unit_price",
        "items.subtotal",
        "items.product.collection_id",
        "items.product.metadata",
        "promotions.code",
        "promotions.is_automatic",
        "promotions.application_method.target_type",
      ],
      filters: { id: params.cart_id },
    });

    if (cart) {
      const stackingCheck = validatePromotionStackingCompatibility({
        incomingCode: coupon.code,
        incomingType: coupon.type,
        existingPromotions: ((cart as any).promotions ?? []) as any[],
      });
      if (!stackingCheck.ok) {
        return {
          valid: false,
          code: coupon.code,
          error: stackingCheck.error,
          reason: "stacking_conflict",
          discount_aud: 0,
          free_shipping: false,
          eligible_subtotal_aud: 0,
        };
      }

      subtotalAud = Number(
        (cart as any).item_subtotal ?? (cart as any).subtotal ?? subtotalAud
      );
      shippingAud = Number((cart as any).shipping_total ?? shippingAud);
      customerId = customerId || (cart as any).customer_id || null;
      customerEmail = customerEmail || (cart as any).email || null;

      const brandHandleByProduct = new Map<string, string>();
      const allBrands = await brandService.listBrands({});
      if (allBrands.length > 0) {
        const { data: brandProducts } = await query
          .graph({
            entity: "corewave_brand",
            fields: ["id", "handle", "products.id"],
          })
          .catch(() => ({ data: [] }));
        for (const b of brandProducts as any[]) {
          for (const p of b.products ?? []) {
            if (p?.id && b.handle) {
              brandHandleByProduct.set(p.id, b.handle);
            }
          }
        }
      }

      items = ((cart as any).items ?? []).map((it: any) => {
        const pid = it.product_id ?? it.product?.id ?? null;
        const metaBrand =
          typeof it.product?.metadata?.brand === "string"
            ? slugifyBrandHandle(it.product.metadata.brand)
            : null;
        return {
          product_id: pid,
          variant_id: it.variant_id ?? null,
          collection_id: it.product?.collection_id ?? null,
          brand_handle: (pid ? brandHandleByProduct.get(pid) : null) || metaBrand,
          quantity: Number(it.quantity ?? 1),
          unit_price: Number(it.unit_price ?? 0),
          subtotal:
            typeof it.subtotal === "number"
              ? Number(it.subtotal)
              : Number(it.unit_price ?? 0) * Number(it.quantity ?? 1),
        };
      });
    }
  }

  let customerUsageCount = 0;
  if (customerId || customerEmail) {
    const usages = await marketing.listCouponUsages({ coupon_id: coupon.id });
    customerUsageCount = usages.filter(
      (u) =>
        (customerId && u.customer_id === customerId) ||
        (customerEmail &&
          u.customer_email?.toLowerCase() === customerEmail.toLowerCase())
    ).length;
  }

  return validateCouponEligibility(coupon as any, {
    subtotal_aud: subtotalAud,
    shipping_aud: shippingAud,
    customer_id: customerId,
    customer_email: customerEmail,
    customer_usage_count: customerUsageCount,
    items,
  });
}

/**
 * Validates every promotion code on a cart that corresponds to a managed CoreWave CouponRule.
 * Unmanaged native Medusa campaign promotions pass through cleanly unless expired/disabled by Medusa.
 */
export async function enforceCouponRulesOnCart(
  container: MedusaContainer,
  cartId: string,
  codes: string[]
): Promise<void> {
  if (!codes || codes.length === 0) return;
  const marketing: MarketingModuleService =
    container.resolve(MARKETING_MODULE);

  const uniqueNormalized = Array.from(
    new Set(codes.map((c) => normalizeCouponCode(c)).filter(Boolean))
  );
  if (uniqueNormalized.length > 1) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Only one promotion coupon code can be applied per order."
    );
  }

  for (const code of uniqueNormalized) {
    if (code.length > MAX_COUPON_CODE_LENGTH || !/^[A-Z0-9_-]+$/.test(code)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Promotion code format is invalid."
      );
    }
    const [rule] = await marketing.listCouponRules({ code });
    if (!rule) continue;

    const outcome = await validateCouponForCartContext(container, {
      code,
      cart_id: cartId,
    });
    if (!outcome.valid) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        outcome.error || `Promo code ${code} is not eligible for this order.`
      );
    }
  }
}
