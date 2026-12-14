import crypto from "node:crypto";
import {
  ContainerRegistrationKeys,
  MedusaError,
  RuleType,
} from "@medusajs/framework/utils";
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  batchPromotionRulesWorkflow,
  createPromotionsWorkflow,
  deletePromotionsWorkflow,
  updatePromotionsWorkflow,
} from "@medusajs/medusa/core-flows";
import { getAuditRequestContext } from "../../lib/audit-context";
import { AUDIT_MODULE } from "../../modules/audit";
import AuditModuleService from "../../modules/audit/service";
import { BRAND_MODULE } from "../../modules/brand";
import BrandModuleService from "../../modules/brand/service";
import { MARKETING_MODULE } from "../../modules/marketing";
import {
  CouponRuleType,
  CouponScope,
  CouponStatus,
  NewsletterSubscriberStatus,
} from "../../modules/marketing/models";
import MarketingModuleService from "../../modules/marketing/service";
import { slugifyBrandHandle } from "../../utils/brand-logic";
import {
  computeCouponEffectiveStatus,
  isValidEmailAddress,
  normalizeCouponCode,
  normalizeSubscriberEmail,
} from "../../utils/marketing-logic";

export interface UpsertCouponRuleInput {
  id?: string;
  code: string;
  description?: string | null;
  type: CouponRuleType | "percent" | "fixed" | "free_shipping" | "buy_n_get";
  value: number;
  scope: CouponScope | "all" | "collection" | "brand" | "product" | "order_min";
  scope_target_ids?: string[] | null;
  min_order_aud?: number | null;
  buy_qty?: number | null;
  get_qty?: number | null;
  usage_limit?: number | null;
  per_customer_limit?: number | null;
  starts_at?: string | Date | null;
  ends_at?: string | Date | null;
  status?: CouponStatus | "active" | "paused" | "draft";
}

function toNullableDate(val?: string | Date | null): Date | null {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function resolveTargetProductIdsForScope(
  container: any,
  scope: string,
  targets: string[]
): Promise<string[]> {
  if (targets.length === 0) return [];
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  if (scope === "product") {
    return targets;
  }

  if (scope === "collection") {
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id"],
      filters: { collection_id: targets },
    });
    return (products ?? []).map((p: any) => p.id).filter(Boolean);
  }

  if (scope === "brand") {
    const targetHandles = new Set(targets.map((t) => slugifyBrandHandle(t)));
    const brandService: BrandModuleService = container.resolve(BRAND_MODULE);
    const brands = await brandService.listBrands({});
    const matchedBrandIds = brands
      .filter((b) => targetHandles.has(b.handle) || targetHandles.has(b.id))
      .map((b) => b.id);

    const productIdSet = new Set<string>();
    if (matchedBrandIds.length > 0) {
      const { data: linkedBrands } = await query.graph({
        entity: "corewave_brand",
        fields: ["id", "products.id"],
        filters: { id: matchedBrandIds },
      });
      for (const b of linkedBrands as any[]) {
        for (const p of b.products ?? []) {
          if (p?.id) productIdSet.add(p.id);
        }
      }
    }

    const { data: allProducts } = await query.graph({
      entity: "product",
      fields: ["id", "metadata"],
    });
    for (const p of allProducts as any[]) {
      const metaBrand = p?.metadata?.brand;
      if (
        typeof metaBrand === "string" &&
        targetHandles.has(slugifyBrandHandle(metaBrand))
      ) {
        productIdSet.add(p.id);
      }
    }

    return Array.from(productIdSet);
  }

  return [];
}

async function syncCouponToMedusaPromotion(
  container: any,
  coupon: any,
  existingPromoId?: string | null
): Promise<string | null> {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const effective = computeCouponEffectiveStatus(coupon);
  const promoStatus: "active" | "draft" =
    effective === "active" ? "active" : "draft";

  const targets = Array.isArray(coupon.scope_target_ids)
    ? coupon.scope_target_ids.map(String).filter(Boolean)
    : [];
  const scopedProductIds = await resolveTargetProductIdsForScope(
    container,
    coupon.scope,
    targets
  );

  const isShipping = coupon.type === CouponRuleType.FREE_SHIPPING;
  const targetRules =
    !isShipping && scopedProductIds.length > 0
      ? [
          {
            attribute: "items.product_id",
            operator: "in" as const,
            values: scopedProductIds,
          },
        ]
      : [];

  const baseApplicationMethod: Record<string, unknown> = {
    type: coupon.type === CouponRuleType.FIXED ? "fixed" : "percentage",
    target_type: isShipping ? "shipping_methods" : "items",
    allocation: isShipping ? "each" : "across",
    value: isShipping ? 100 : Math.max(0, Number(coupon.value || 0)),
    currency_code: "aud",
  };

  const replaceTargetRules = async (promoId: string) => {
    const { data: promosWithRules } = await query.graph({
      entity: "promotion",
      fields: ["id", "application_method.target_rules.id"],
      filters: { id: promoId },
    });
    const existingRuleIds: string[] = (
      (promosWithRules?.[0] as any)?.application_method?.target_rules ?? []
    )
      .map((r: any) => r?.id)
      .filter(Boolean);

    if (existingRuleIds.length > 0 || targetRules.length > 0) {
      await batchPromotionRulesWorkflow(container).run({
        input: {
          id: promoId,
          rule_type: RuleType.TARGET_RULES,
          ...(existingRuleIds.length > 0 ? { delete: existingRuleIds } : {}),
          ...(targetRules.length > 0 ? { create: targetRules } : {}),
        },
      });
    }
  };

  try {
    if (existingPromoId) {
      await updatePromotionsWorkflow(container).run({
        input: {
          promotionsData: [
            {
              id: existingPromoId,
              code: coupon.code,
              is_automatic: false,
              status: promoStatus,
              application_method: baseApplicationMethod as any,
            },
          ],
        },
      });
      await replaceTargetRules(existingPromoId);
      return existingPromoId;
    }

    const { data: existingByCode } = await query.graph({
      entity: "promotion",
      fields: ["id", "code"],
      filters: { code: coupon.code },
    });

    if (existingByCode?.[0]?.id) {
      const targetPromoId = existingByCode[0].id;
      await updatePromotionsWorkflow(container).run({
        input: {
          promotionsData: [
            {
              id: targetPromoId,
              is_automatic: false,
              status: promoStatus,
              application_method: baseApplicationMethod as any,
            },
          ],
        },
      });
      await replaceTargetRules(targetPromoId);
      return targetPromoId;
    }

    const { result } = await createPromotionsWorkflow(container).run({
      input: {
        promotionsData: [
          {
            code: coupon.code,
            type: "standard",
            is_automatic: false,
            status: promoStatus,
            application_method: {
              ...baseApplicationMethod,
              ...(targetRules.length > 0 ? { target_rules: targetRules } : {}),
            } as any,
          },
        ],
      },
    });
    return result?.[0]?.id ?? null;
  } catch (err) {
    logger.warn(
      `[marketing] Could not sync Medusa promotion for coupon ${coupon.code}: ${
        err instanceof Error ? err.message : String(err)
      }`
    );
    return existingPromoId ?? null;
  }
}

const upsertCouponRuleStep = createStep(
  "upsert-coupon-rule",
  async (input: UpsertCouponRuleInput, { container }) => {
    const marketing: MarketingModuleService =
      container.resolve(MARKETING_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const code = normalizeCouponCode(input.code);
    if (!code || code.length < 2) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Coupon code must be at least 2 characters."
      );
    }

    const byCode = await marketing.listCouponRules({ code });
    if (byCode.some((c) => c.id !== input.id)) {
      throw new MedusaError(
        MedusaError.Types.DUPLICATE_ERROR,
        `Coupon code "${code}" already exists.`
      );
    }

    const existing = input.id
      ? await marketing.retrieveCouponRule(input.id).catch(() => null)
      : null;

    if (input.id && !existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Coupon ${input.id} not found.`
      );
    }

    const payload = {
      code,
      description: input.description?.trim() || null,
      type: (input.type as CouponRuleType) || CouponRuleType.PERCENT,
      value: Number(input.value ?? 0),
      scope: (input.scope as CouponScope) || CouponScope.ALL,
      scope_target_ids: (input.scope_target_ids ?? []) as any,
      min_order_aud: Number(input.min_order_aud ?? 0),
      buy_qty: input.buy_qty ?? null,
      get_qty: input.get_qty ?? null,
      usage_limit: input.usage_limit ?? null,
      per_customer_limit: input.per_customer_limit ?? null,
      starts_at: toNullableDate(input.starts_at),
      ends_at: toNullableDate(input.ends_at),
      status: (input.status as CouponStatus) || CouponStatus.ACTIVE,
    };

    const tempSaved = existing
      ? await marketing.updateCouponRules({ id: existing.id, ...payload })
      : await marketing.createCouponRules({ ...payload, used_count: 0 });

    const promoId = await syncCouponToMedusaPromotion(
      container,
      tempSaved,
      existing?.medusa_promotion_id ?? tempSaved.medusa_promotion_id
    );

    const saved =
      promoId && promoId !== tempSaved.medusa_promotion_id
        ? await marketing.updateCouponRules({
            id: tempSaved.id,
            medusa_promotion_id: promoId,
          })
        : tempSaved;

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: existing ? "marketing.coupon.update" : "marketing.coupon.create",
      resource_type: "coupon_rule",
      resource_id: saved.id,
      before: existing
        ? {
            code: existing.code,
            status: existing.status,
            value: existing.value,
            usage_limit: existing.usage_limit,
          }
        : null,
      after: {
        code: saved.code,
        type: saved.type,
        value: saved.value,
        scope: saved.scope,
        status: saved.status,
        usage_limit: saved.usage_limit,
        per_customer_limit: saved.per_customer_limit,
        medusa_promotion_id: saved.medusa_promotion_id,
      },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "marketing-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:cpn:${saved.id}`
        : `cpn:${saved.id}:${Date.now()}`,
    });

    return new StepResponse(saved);
  }
);

export const upsertCouponRuleWorkflow = createWorkflow(
  "upsert-coupon-rule",
  (input: UpsertCouponRuleInput) =>
    new WorkflowResponse(upsertCouponRuleStep(input))
);

const deleteCouponRuleStep = createStep(
  "delete-coupon-rule",
  async (input: { id: string }, { container }) => {
    const marketing: MarketingModuleService =
      container.resolve(MARKETING_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const existing = await marketing.retrieveCouponRule(input.id).catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Coupon ${input.id} not found.`
      );
    }

    if (existing.medusa_promotion_id) {
      try {
        await deletePromotionsWorkflow(container).run({
          input: { ids: [existing.medusa_promotion_id] },
        });
      } catch {
        // Promotion might already be deleted
      }
    }

    await marketing.deleteCouponRules([existing.id]);

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: "marketing.coupon.delete",
      resource_type: "coupon_rule",
      resource_id: existing.id,
      before: { code: existing.code, status: existing.status },
      after: null,
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "marketing-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:cpn_del:${existing.id}`
        : `cpn_del:${existing.id}:${Date.now()}`,
    });

    return new StepResponse({ id: existing.id, deleted: true });
  }
);

export const deleteCouponRuleWorkflow = createWorkflow(
  "delete-coupon-rule",
  (input: { id: string }) => new WorkflowResponse(deleteCouponRuleStep(input))
);

const recordCouponUsageStep = createStep(
  "record-coupon-usage",
  async (
    input: {
      code: string;
      order_id: string;
      customer_id?: string | null;
      customer_email?: string | null;
      discount_amount_aud?: number;
    },
    { container }
  ) => {
    const marketing: MarketingModuleService =
      container.resolve(MARKETING_MODULE);
    const normalized = normalizeCouponCode(input.code);
    if (!normalized) return new StepResponse(null);

    const [coupon] = await marketing.listCouponRules({ code: normalized });
    if (!coupon) return new StepResponse(null);

    const existingUsage = await marketing.listCouponUsages({
      coupon_id: coupon.id,
      order_id: input.order_id,
    });
    if (existingUsage.length > 0) {
      return new StepResponse(existingUsage[0]);
    }

    const usage = await marketing.createCouponUsages({
      coupon_id: coupon.id,
      code: coupon.code,
      order_id: input.order_id,
      customer_id: input.customer_id ?? null,
      customer_email: input.customer_email ?? null,
      discount_amount_aud: Number(input.discount_amount_aud ?? 0),
      redeemed_at: new Date(),
    });

    await marketing.updateCouponRules({
      id: coupon.id,
      used_count: Number(coupon.used_count ?? 0) + 1,
    });

    return new StepResponse(usage);
  }
);

export const recordCouponUsageWorkflow = createWorkflow(
  "record-coupon-usage",
  (input: {
    code: string;
    order_id: string;
    customer_id?: string | null;
    customer_email?: string | null;
    discount_amount_aud?: number;
  }) => new WorkflowResponse(recordCouponUsageStep(input))
);

const subscribeNewsletterStep = createStep(
  "subscribe-newsletter",
  async (
    input: {
      email: string;
      source?: string | null;
      double_opt_in?: boolean;
    },
    { container }
  ) => {
    const marketing: MarketingModuleService =
      container.resolve(MARKETING_MODULE);
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER);

    const email = normalizeSubscriberEmail(input.email);
    if (!isValidEmailAddress(email)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Please enter a valid email address."
      );
    }
    const cleanSource =
      String(input.source || "footer")
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, 48) || "footer";

    const [existing] = await marketing.listNewsletterSubscribers({ email });
    const token = crypto.randomBytes(16).toString("hex");
    const useDoubleOptIn = Boolean(input.double_opt_in);
    const targetStatus = useDoubleOptIn
      ? NewsletterSubscriberStatus.PENDING
      : NewsletterSubscriberStatus.SUBSCRIBED;

    if (existing) {
      if (existing.status === NewsletterSubscriberStatus.SUBSCRIBED && !useDoubleOptIn) {
        return new StepResponse({
          subscriber: existing,
          already_subscribed: true,
          dev_opt_in_token: null,
        });
      }

      const updated = await marketing.updateNewsletterSubscribers({
        id: existing.id,
        status: targetStatus,
        source: cleanSource || existing.source || "footer",
        double_opt_in_token: useDoubleOptIn ? token : existing.double_opt_in_token,
        confirmed_at: useDoubleOptIn ? null : new Date(),
        unsubscribed_at: null,
      });

      if (useDoubleOptIn) {
        logger.info(
          `[newsletter-dev-opt-in] Token for ${email}: ${token} (stub — no external email sent)`
        );
      }

      return new StepResponse({
        subscriber: updated,
        already_subscribed: false,
        dev_opt_in_token: useDoubleOptIn ? token : null,
      });
    }

    const created = await marketing.createNewsletterSubscribers({
      email,
      status: targetStatus,
      source: cleanSource,
      double_opt_in_token: useDoubleOptIn ? token : null,
      confirmed_at: useDoubleOptIn ? null : new Date(),
      unsubscribed_at: null,
      metadata: null,
    });

    if (useDoubleOptIn) {
      logger.info(
        `[newsletter-dev-opt-in] Token for ${email}: ${token} (stub — no external email sent)`
      );
    }

    return new StepResponse({
      subscriber: created,
      already_subscribed: false,
      dev_opt_in_token: useDoubleOptIn ? token : null,
    });
  }
);

export const subscribeNewsletterWorkflow = createWorkflow(
  "subscribe-newsletter",
  (input: { email: string; source?: string | null; double_opt_in?: boolean }) =>
    new WorkflowResponse(subscribeNewsletterStep(input))
);

const confirmNewsletterStep = createStep(
  "confirm-newsletter",
  async (input: { token: string }, { container }) => {
    const marketing: MarketingModuleService =
      container.resolve(MARKETING_MODULE);
    const [sub] = await marketing.listNewsletterSubscribers({
      double_opt_in_token: input.token,
    });
    if (!sub) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Confirmation token not found or expired."
      );
    }
    const updated = await marketing.updateNewsletterSubscribers({
      id: sub.id,
      status: NewsletterSubscriberStatus.SUBSCRIBED,
      confirmed_at: new Date(),
      unsubscribed_at: null,
    });
    return new StepResponse(updated);
  }
);

export const confirmNewsletterWorkflow = createWorkflow(
  "confirm-newsletter",
  (input: { token: string }) => new WorkflowResponse(confirmNewsletterStep(input))
);

const unsubscribeNewsletterStep = createStep(
  "unsubscribe-newsletter",
  async (input: { email?: string; id?: string }, { container }) => {
    const marketing: MarketingModuleService =
      container.resolve(MARKETING_MODULE);
    let target: any = null;
    if (input.id) {
      target = await marketing.retrieveNewsletterSubscriber(input.id).catch(() => null);
    } else if (input.email) {
      const [found] = await marketing.listNewsletterSubscribers({
        email: normalizeSubscriberEmail(input.email),
      });
      target = found ?? null;
    }

    if (!target) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Subscriber not found."
      );
    }

    const updated = await marketing.updateNewsletterSubscribers({
      id: target.id,
      status: NewsletterSubscriberStatus.UNSUBSCRIBED,
      unsubscribed_at: new Date(),
    });
    return new StepResponse(updated);
  }
);

export const unsubscribeNewsletterWorkflow = createWorkflow(
  "unsubscribe-newsletter",
  (input: { email?: string; id?: string }) =>
    new WorkflowResponse(unsubscribeNewsletterStep(input))
);

const deleteNewsletterSubscriberStep = createStep(
  "delete-newsletter-subscriber",
  async (input: { id: string }, { container }) => {
    const marketing: MarketingModuleService =
      container.resolve(MARKETING_MODULE);
    const existing = await marketing
      .retrieveNewsletterSubscriber(input.id)
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Subscriber ${input.id} not found.`
      );
    }
    await marketing.deleteNewsletterSubscribers([existing.id]);
    return new StepResponse({ id: existing.id, deleted: true });
  }
);

export const deleteNewsletterSubscriberWorkflow = createWorkflow(
  "delete-newsletter-subscriber",
  (input: { id: string }) =>
    new WorkflowResponse(deleteNewsletterSubscriberStep(input))
);
