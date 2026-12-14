export type CouponRuleTypeValue =
  | "percent"
  | "fixed"
  | "free_shipping"
  | "buy_n_get";

export type CouponScopeValue =
  | "all"
  | "collection"
  | "brand"
  | "product"
  | "order_min";

export type CouponStatusValue = "active" | "paused" | "draft";

export type NewsletterStatusValue = "pending" | "subscribed" | "unsubscribed";

export interface CouponRuleLike {
  id?: string;
  code: string;
  description?: string | null;
  type: CouponRuleTypeValue | string;
  value: number;
  scope: CouponScopeValue | string;
  scope_target_ids?: string[] | null;
  min_order_aud?: number | null;
  buy_qty?: number | null;
  get_qty?: number | null;
  usage_limit?: number | null;
  per_customer_limit?: number | null;
  used_count?: number | null;
  starts_at?: string | Date | null;
  ends_at?: string | Date | null;
  status?: CouponStatusValue | string;
}

export interface CartValidationLineItem {
  product_id?: string | null;
  variant_id?: string | null;
  collection_id?: string | null;
  brand_handle?: string | null;
  quantity: number;
  unit_price: number;
  subtotal?: number;
}

export interface CartValidationContext {
  subtotal_aud: number;
  shipping_aud?: number;
  customer_id?: string | null;
  customer_email?: string | null;
  customer_usage_count?: number;
  items: CartValidationLineItem[];
  now?: Date;
}

export interface CouponValidationOutcome {
  valid: boolean;
  code: string;
  error?: string;
  reason?:
    | "not_found"
    | "inactive"
    | "not_started"
    | "expired"
    | "usage_limit_reached"
    | "per_customer_limit_reached"
    | "min_order_not_met"
    | "scope_mismatch"
    | "stacking_conflict"
    | "invalid_input";
  discount_aud: number;
  free_shipping: boolean;
  eligible_subtotal_aud: number;
}

export interface CartPromotionSnapshot {
  code?: string | null;
  is_automatic?: boolean;
  application_method?: {
    target_type?: string | null;
  } | null;
}

/**
 * Prevents promotion double-discounting:
 * 1) Only one manual promo coupon code may be applied per order.
 * 2) A manual discount coupon cannot stack on top of an active automatic campaign discount.
 */
export function validatePromotionStackingCompatibility(params: {
  incomingCode: string;
  incomingType: string;
  existingPromotions: CartPromotionSnapshot[];
}): { ok: true } | { ok: false; error: string } {
  const incomingCode = normalizeCouponCode(params.incomingCode);
  const existing = (params.existingPromotions ?? []).filter((p) =>
    Boolean(p?.code)
  );

  const conflictingManual = existing.find(
    (p) =>
      !p.is_automatic &&
      normalizeCouponCode(String(p.code || "")) !== incomingCode
  );
  if (conflictingManual) {
    return {
      ok: false,
      error: `Only one coupon code can be applied per order (${conflictingManual.code} is already active).`,
    };
  }

  if (params.incomingType !== "free_shipping") {
    const activeAutoCampaign = existing.find(
      (p) =>
        Boolean(p.is_automatic) &&
        p.application_method?.target_type !== "shipping_methods"
    );
    if (activeAutoCampaign) {
      return {
        ok: false,
        error: `Promo code ${incomingCode} cannot be stacked on top of an active campaign discount (${activeAutoCampaign.code}).`,
      };
    }
  }

  return { ok: true };
}

export function normalizeCouponCode(code: string): string {
  return String(code || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}

export function computeCouponEffectiveStatus(
  coupon: Pick<CouponRuleLike, "status" | "starts_at" | "ends_at" | "usage_limit" | "used_count">,
  now: Date = new Date()
): "active" | "scheduled" | "expired" | "exhausted" | "paused" | "draft" {
  const status = (coupon.status || "draft").toLowerCase();
  if (status === "draft") return "draft";
  if (status === "paused") return "paused";

  if (
    typeof coupon.usage_limit === "number" &&
    coupon.usage_limit > 0 &&
    Number(coupon.used_count ?? 0) >= coupon.usage_limit
  ) {
    return "exhausted";
  }

  const startsAt = coupon.starts_at ? new Date(coupon.starts_at) : null;
  if (startsAt && !Number.isNaN(startsAt.getTime()) && now < startsAt) {
    return "scheduled";
  }

  const endsAt = coupon.ends_at ? new Date(coupon.ends_at) : null;
  if (endsAt && !Number.isNaN(endsAt.getTime()) && now > endsAt) {
    return "expired";
  }

  return "active";
}

function itemMatchesScope(
  item: CartValidationLineItem,
  scope: CouponScopeValue | string,
  targets: string[]
): boolean {
  if (scope === "all" || scope === "order_min") return true;
  if (targets.length === 0) return false;

  const targetSet = new Set(targets.map((t) => t.toLowerCase()));
  if (scope === "collection") {
    return Boolean(item.collection_id && targetSet.has(item.collection_id.toLowerCase()));
  }
  if (scope === "brand") {
    return Boolean(item.brand_handle && targetSet.has(item.brand_handle.toLowerCase()));
  }
  if (scope === "product") {
    return Boolean(item.product_id && targetSet.has(item.product_id.toLowerCase()));
  }
  return false;
}

export function validateCouponEligibility(
  coupon: CouponRuleLike | null | undefined,
  ctx: CartValidationContext
): CouponValidationOutcome {
  const now = ctx.now ?? new Date();
  if (!coupon) {
    return {
      valid: false,
      code: "",
      error: "Invalid promotion code.",
      reason: "not_found",
      discount_aud: 0,
      free_shipping: false,
      eligible_subtotal_aud: 0,
    };
  }

  const code = normalizeCouponCode(coupon.code);
  const rawStatus = (coupon.status || "draft").toLowerCase();
  if (rawStatus !== "active") {
    return {
      valid: false,
      code,
      error: `Promo code ${code} is not active.`,
      reason: "inactive",
      discount_aud: 0,
      free_shipping: false,
      eligible_subtotal_aud: 0,
    };
  }

  const startsAt = coupon.starts_at ? new Date(coupon.starts_at) : null;
  if (startsAt && !Number.isNaN(startsAt.getTime()) && now < startsAt) {
    return {
      valid: false,
      code,
      error: `Promo code ${code} is not active yet.`,
      reason: "not_started",
      discount_aud: 0,
      free_shipping: false,
      eligible_subtotal_aud: 0,
    };
  }

  const endsAt = coupon.ends_at ? new Date(coupon.ends_at) : null;
  if (endsAt && !Number.isNaN(endsAt.getTime()) && now > endsAt) {
    return {
      valid: false,
      code,
      error: `Promo code ${code} has expired.`,
      reason: "expired",
      discount_aud: 0,
      free_shipping: false,
      eligible_subtotal_aud: 0,
    };
  }

  if (
    typeof coupon.usage_limit === "number" &&
    coupon.usage_limit > 0 &&
    Number(coupon.used_count ?? 0) >= coupon.usage_limit
  ) {
    return {
      valid: false,
      code,
      error: `Promo code ${code} has reached its global redemption limit.`,
      reason: "usage_limit_reached",
      discount_aud: 0,
      free_shipping: false,
      eligible_subtotal_aud: 0,
    };
  }

  if (
    typeof coupon.per_customer_limit === "number" &&
    coupon.per_customer_limit > 0 &&
    Number(ctx.customer_usage_count ?? 0) >= coupon.per_customer_limit
  ) {
    return {
      valid: false,
      code,
      error: `You have already reached the per-customer limit (${coupon.per_customer_limit}) for ${code}.`,
      reason: "per_customer_limit_reached",
      discount_aud: 0,
      free_shipping: false,
      eligible_subtotal_aud: 0,
    };
  }

  const cartSubtotal = Number(ctx.subtotal_aud ?? 0);
  const minOrder = Number(coupon.min_order_aud ?? 0);
  if (minOrder > 0 && cartSubtotal < minOrder) {
    return {
      valid: false,
      code,
      error: `Promo code ${code} requires a minimum order of $${minOrder.toFixed(2)} AUD.`,
      reason: "min_order_not_met",
      discount_aud: 0,
      free_shipping: false,
      eligible_subtotal_aud: 0,
    };
  }

  const scopeTargets = Array.isArray(coupon.scope_target_ids)
    ? coupon.scope_target_ids.map(String).filter(Boolean)
    : [];

  const matchingItems = ctx.items.filter((it) =>
    itemMatchesScope(it, coupon.scope, scopeTargets)
  );
  if (
    coupon.scope !== "all" &&
    coupon.scope !== "order_min" &&
    matchingItems.length === 0
  ) {
    return {
      valid: false,
      code,
      error: `Promo code ${code} does not apply to the hardware items in your cart.`,
      reason: "scope_mismatch",
      discount_aud: 0,
      free_shipping: false,
      eligible_subtotal_aud: 0,
    };
  }

  const eligibleSubtotal =
    coupon.scope === "all" || coupon.scope === "order_min"
      ? cartSubtotal
      : matchingItems.reduce((sum, item) => {
          const line =
            typeof item.subtotal === "number"
              ? item.subtotal
              : Number(item.unit_price || 0) * Number(item.quantity || 1);
          return sum + line;
        }, 0);

  let discountAud = 0;
  let freeShipping = false;
  const val = Number(coupon.value ?? 0);

  if (coupon.type === "percent") {
    discountAud =
      Math.round(eligibleSubtotal * (Math.min(100, Math.max(0, val)) / 100) * 100) /
      100;
  } else if (coupon.type === "fixed") {
    discountAud = Math.round(Math.min(eligibleSubtotal, Math.max(0, val)) * 100) / 100;
  } else if (coupon.type === "free_shipping") {
    freeShipping = true;
    discountAud = Math.round(Math.max(0, Number(ctx.shipping_aud ?? 0)) * 100) / 100;
  } else if (coupon.type === "buy_n_get") {
    const buyQty = Math.max(1, Number(coupon.buy_qty ?? 2));
    const getQty = Math.max(1, Number(coupon.get_qty ?? 1));
    const expandedUnitPrices: number[] = [];
    for (const item of matchingItems) {
      const qty = Math.max(0, Math.floor(Number(item.quantity || 0)));
      for (let i = 0; i < qty; i++) {
        expandedUnitPrices.push(Number(item.unit_price || 0));
      }
    }
    expandedUnitPrices.sort((a, b) => a - b);
    const groupSize = buyQty + getQty;
    const freeUnitsCount =
      Math.floor(expandedUnitPrices.length / groupSize) * getQty;
    const rawFreeSum = expandedUnitPrices
      .slice(0, freeUnitsCount)
      .reduce((acc, p) => acc + p, 0);
    const pct = val > 0 ? Math.min(100, val) / 100 : 1;
    discountAud = Math.round(rawFreeSum * pct * 100) / 100;
  }

  return {
    valid: true,
    code,
    discount_aud: discountAud,
    free_shipping: freeShipping,
    eligible_subtotal_aud: Math.round(eligibleSubtotal * 100) / 100,
  };
}

export function normalizeSubscriberEmail(email: string): string {
  return String(email || "").trim().toLowerCase();
}

export function isValidEmailAddress(email: string): boolean {
  const normalized = normalizeSubscriberEmail(email);
  if (!normalized || normalized.length > 254) return false;
  if (/[<>"'\\`\s\0]/.test(normalized)) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(
    normalized
  );
}

export function serializeSubscribersCsv(
  subscribers: Array<{
    id: string;
    email: string;
    status: string;
    source: string;
    confirmed_at?: string | Date | null;
    created_at?: string | Date | null;
  }>
): string {
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = ["id", "email", "status", "source", "confirmed_at", "created_at"].join(",");
  const rows = subscribers.map((s) =>
    [
      esc(s.id),
      esc(s.email),
      esc(s.status),
      esc(s.source),
      esc(s.confirmed_at ? new Date(s.confirmed_at).toISOString() : ""),
      esc(s.created_at ? new Date(s.created_at).toISOString() : ""),
    ].join(",")
  );
  return [header, ...rows].join("\n");
}
