import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import {
  createPromotionsWorkflow,
  deletePromotionsWorkflow,
  updateProductVariantsWorkflow,
  updatePromotionsWorkflow,
} from "@medusajs/medusa/core-flows";
import { INVENTORY_OPS_MODULE } from "../../../modules/inventory-ops";
import {
  ConditionCategory,
  ConditionGradeTier,
} from "../../../modules/inventory-ops/models";
import InventoryOpsModuleService from "../../../modules/inventory-ops/service";
import { MERCHANDISING_MODULE } from "../../../modules/merchandising";
import { emitAuditableEvent } from "../../../lib/audit-context";
import { parseConditionProfileFromGrade } from "../../../utils/availability-engine";
import {
  BundlePriceMode,
  CampaignStatus,
  CampaignType,
  ConditionGradeCode,
  HomepageSectionKind,
} from "../../../modules/merchandising/models";
import MerchandisingModuleService from "../../../modules/merchandising/service";
import {
  computeEffectiveCampaignStatus,
  DiscountRuleConfig,
  getConditionGradeLabel,
} from "../../../utils/merchandising-helpers";

export interface UpsertCampaignInput {
  id?: string;
  name: string;
  type: CampaignType;
  status: CampaignStatus;
  starts_at?: string | Date | null;
  ends_at?: string | Date | null;
  priority?: number;
  badge_label?: string | null;
  headline?: string | null;
  subcopy?: string | null;
  cta_label?: string | null;
  cta_href?: string | null;
  banner_image_url?: string | null;
  promo_code?: string | null;
  discount_rule?: DiscountRuleConfig | null;
  collection_id?: string | null;
}

export interface UpsertHomepageSectionInput {
  id?: string;
  kind: HomepageSectionKind;
  title: string;
  subtitle?: string | null;
  image_url?: string | null;
  cta_label?: string | null;
  cta_href?: string | null;
  position?: number;
  enabled?: boolean;
  starts_at?: string | Date | null;
  ends_at?: string | Date | null;
  config?: Record<string, unknown> | null;
  linked_collection_id?: string | null;
  linked_product_ids?: string[] | null;
}

export interface UpsertBundleInput {
  id?: string;
  name: string;
  description?: string | null;
  bundle_price_mode: BundlePriceMode;
  bundle_price: number;
  image_url?: string | null;
  enabled?: boolean;
  items: Array<{ product_variant_id: string; qty: number }>;
}

export interface UpsertAnnouncementInput {
  id?: string;
  message: string;
  link_href?: string | null;
  cta_label?: string | null;
  enabled?: boolean;
  position?: number;
  starts_at?: string | Date | null;
  ends_at?: string | Date | null;
}

export interface UpsertConditionGradingInput {
  product_variant_id: string;
  grade: ConditionGradeCode;
  grade_label?: string | null;
  condition_note?: string | null;
  warranty_months?: number;
}

function toNullableDate(val?: string | Date | null): Date | null {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function syncCampaignMedusaPromotion(
  container: any,
  campaign: any,
  existingPromoId?: string | null
): Promise<string | null> {
  const rule = campaign.discount_rule as DiscountRuleConfig | null;
  if (!rule || !Number.isFinite(Number(rule.value)) || Number(rule.value) <= 0) {
    return existingPromoId ?? null;
  }

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const effectiveStatus = computeEffectiveCampaignStatus(campaign);
  const promoStatus: "active" | "draft" =
    effectiveStatus === "active" ? "active" : "draft";

  const trimmedCode =
    typeof campaign.promo_code === "string" && campaign.promo_code.trim()
      ? campaign.promo_code.trim().toUpperCase()
      : "";
  const isAutomatic = !trimmedCode;
  const resolvedCode =
    trimmedCode || `CW_${String(campaign.id).slice(-8).toUpperCase()}`;

  const applicationMethod: Record<string, unknown> = {
    type: rule.type === "fixed" ? "fixed" : "percentage",
    target_type: "items",
    allocation: "across",
    value: Number(rule.value),
    currency_code: "aud",
  };

  if (campaign.collection_id) {
    // Scope discount specifically to products inside the linked collection when provided
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id"],
      filters: { collection_id: campaign.collection_id },
    });
    const productIds = (products ?? []).map((p: any) => p.id).filter(Boolean);
    if (productIds.length > 0) {
      applicationMethod.target_rules = [
        {
          attribute: "items.product_id",
          operator: "in",
          values: productIds,
        },
      ];
    }
  }

  try {
    if (existingPromoId) {
      await updatePromotionsWorkflow(container).run({
        input: {
          promotionsData: [
            {
              id: existingPromoId,
              code: resolvedCode,
              is_automatic: isAutomatic,
              status: promoStatus,
              application_method: applicationMethod as any,
            },
          ],
        },
      });
      return existingPromoId;
    }

    // Reuse an existing promotion if the exact promo code was already seeded
    const { data: existingByCode } = await query.graph({
      entity: "promotion",
      fields: ["id", "code"],
      filters: { code: resolvedCode },
    });
    if (existingByCode?.[0]?.id) {
      await updatePromotionsWorkflow(container).run({
        input: {
          promotionsData: [
            {
              id: existingByCode[0].id,
              is_automatic: isAutomatic,
              status: promoStatus,
              application_method: applicationMethod as any,
            },
          ],
        },
      });
      return existingByCode[0].id;
    }

    const { result } = await createPromotionsWorkflow(container).run({
      input: {
        promotionsData: [
          {
            code: resolvedCode,
            type: "standard",
            is_automatic: isAutomatic,
            status: promoStatus,
            application_method: applicationMethod as any,
          },
        ],
      },
    });

    return result?.[0]?.id ?? null;
  } catch (err) {
    logger.warn(
      `[Merchandising] Could not sync Medusa promotion for campaign ${campaign.id}: ${
        err instanceof Error ? err.message : String(err)
      }`
    );
    return existingPromoId ?? null;
  }
}

export const upsertCampaignStep = createStep(
  "upsert-campaign",
  async (input: UpsertCampaignInput, { container }) => {
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);
    const link = container.resolve(ContainerRegistrationKeys.LINK);

    const payload = {
      name: input.name.trim(),
      type: input.type,
      status: input.status,
      starts_at: toNullableDate(input.starts_at),
      ends_at: toNullableDate(input.ends_at),
      priority: input.priority ?? 10,
      badge_label: input.badge_label ?? null,
      headline: input.headline ?? null,
      subcopy: input.subcopy ?? null,
      cta_label: input.cta_label ?? null,
      cta_href: input.cta_href ?? null,
      banner_image_url: input.banner_image_url ?? null,
      promo_code: input.promo_code?.trim().toUpperCase() || null,
      discount_rule: (input.discount_rule ?? null) as unknown as Record<
        string,
        unknown
      > | null,
      collection_id: input.collection_id || null,
    };

    if (input.id) {
      const existing = await merchandisingService
        .retrieveCampaign(input.id)
        .catch(() => null);
      if (!existing) {
        throw new MedusaError(MedusaError.Types.NOT_FOUND, "Campaign not found.");
      }

      const prevPromoId = (existing.discount_rule as DiscountRuleConfig | null)
        ?.medusa_promotion_id;
      let updated = await merchandisingService.updateCampaigns({
        id: input.id,
        ...payload,
      });

      const promoId = await syncCampaignMedusaPromotion(
        container,
        updated,
        prevPromoId
      );
      if (promoId && payload.discount_rule) {
        updated = await merchandisingService.updateCampaigns({
          id: input.id,
          discount_rule: {
            ...payload.discount_rule,
            medusa_promotion_id: promoId,
          } as Record<string, unknown>,
        });
      }

      if (existing.collection_id && existing.collection_id !== updated.collection_id) {
        await link
          .dismiss({
            [Modules.PRODUCT]: {
              product_collection_id: existing.collection_id,
            },
            [MERCHANDISING_MODULE]: {
              merchandising_campaign_id: updated.id,
            },
          })
          .catch(() => undefined);
      }
      if (updated.collection_id && existing.collection_id !== updated.collection_id) {
        await link
          .create({
            [Modules.PRODUCT]: {
              product_collection_id: updated.collection_id,
            },
            [MERCHANDISING_MODULE]: {
              merchandising_campaign_id: updated.id,
            },
          })
          .catch(() => undefined);
      }

      if (updated.status === CampaignStatus.ACTIVE) {
        await emitAuditableEvent(container, "merchandising.campaign.published", {
          id: updated.id,
          before: { id: existing.id, status: existing.status },
          after: { id: updated.id, name: updated.name, status: updated.status },
        });
      }

      return new StepResponse(updated, { id: updated.id, wasNew: false });
    }

    let created = await merchandisingService.createCampaigns(payload);
    const promoId = await syncCampaignMedusaPromotion(container, created, null);
    if (promoId && payload.discount_rule) {
      created = await merchandisingService.updateCampaigns({
        id: created.id,
        discount_rule: {
          ...payload.discount_rule,
          medusa_promotion_id: promoId,
        } as Record<string, unknown>,
      });
    }

    if (created.collection_id) {
      await link
        .create({
          [Modules.PRODUCT]: {
            product_collection_id: created.collection_id,
          },
          [MERCHANDISING_MODULE]: {
            merchandising_campaign_id: created.id,
          },
        })
        .catch(() => undefined);
    }

    if (created.status === CampaignStatus.ACTIVE) {
      await emitAuditableEvent(container, "merchandising.campaign.published", {
        id: created.id,
        before: null,
        after: { id: created.id, name: created.name, status: created.status },
      });
    }

    return new StepResponse(created, { id: created.id, wasNew: true });
  },
  async (comp, { container }) => {
    if (!comp?.wasNew || !comp?.id) return;
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);
    await merchandisingService.deleteCampaigns(comp.id).catch(() => undefined);
  }
);

export const deleteCampaignStep = createStep(
  "delete-campaign",
  async ({ id }: { id: string }, { container }) => {
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);
    const link = container.resolve(ContainerRegistrationKeys.LINK);

    const existing = await merchandisingService
      .retrieveCampaign(id)
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Campaign not found.");
    }

    const promoId = (existing.discount_rule as DiscountRuleConfig | null)
      ?.medusa_promotion_id;
    if (promoId) {
      await deletePromotionsWorkflow(container)
        .run({ input: { ids: [promoId] } })
        .catch(() => undefined);
    }
    if (existing.collection_id) {
      await link
        .dismiss({
          [Modules.PRODUCT]: {
            product_collection_id: existing.collection_id,
          },
          [MERCHANDISING_MODULE]: {
            merchandising_campaign_id: existing.id,
          },
        })
        .catch(() => undefined);
    }

    await merchandisingService.deleteCampaigns(id);
    return new StepResponse({ id, deleted: true });
  }
);

export const upsertHomepageSectionStep = createStep(
  "upsert-homepage-section",
  async (input: UpsertHomepageSectionInput, { container }) => {
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);
    const link = container.resolve(ContainerRegistrationKeys.LINK);

    const payload = {
      kind: input.kind,
      title: input.title.trim(),
      subtitle: input.subtitle ?? null,
      image_url: input.image_url ?? null,
      cta_label: input.cta_label ?? null,
      cta_href: input.cta_href ?? null,
      position: input.position ?? 0,
      enabled: input.enabled !== false,
      starts_at: toNullableDate(input.starts_at),
      ends_at: toNullableDate(input.ends_at),
      config: (input.config ?? null) as Record<string, unknown> | null,
      linked_collection_id: input.linked_collection_id || null,
      linked_product_ids: (input.linked_product_ids ?? null) as unknown as Record<
        string,
        unknown
      > | null,
    };

    if (input.id) {
      const existing = await merchandisingService
        .retrieveHomepageSection(input.id)
        .catch(() => null);
      if (!existing) {
        throw new MedusaError(
          MedusaError.Types.NOT_FOUND,
          "Homepage section not found."
        );
      }

      const updated = await merchandisingService.updateHomepageSections({
        id: input.id,
        ...payload,
      });

      if (
        existing.linked_collection_id &&
        existing.linked_collection_id !== updated.linked_collection_id
      ) {
        await link
          .dismiss({
            [Modules.PRODUCT]: {
              product_collection_id: existing.linked_collection_id,
            },
            [MERCHANDISING_MODULE]: {
              merchandising_homepage_section_id: updated.id,
            },
          })
          .catch(() => undefined);
      }
      if (
        updated.linked_collection_id &&
        existing.linked_collection_id !== updated.linked_collection_id
      ) {
        await link
          .create({
            [Modules.PRODUCT]: {
              product_collection_id: updated.linked_collection_id,
            },
            [MERCHANDISING_MODULE]: {
              merchandising_homepage_section_id: updated.id,
            },
          })
          .catch(() => undefined);
      }

      return new StepResponse(updated, { id: updated.id, wasNew: false });
    }

    const created = await merchandisingService.createHomepageSections(payload);
    if (created.linked_collection_id) {
      await link
        .create({
          [Modules.PRODUCT]: {
            product_collection_id: created.linked_collection_id,
          },
          [MERCHANDISING_MODULE]: {
            merchandising_homepage_section_id: created.id,
          },
        })
        .catch(() => undefined);
    }

    return new StepResponse(created, { id: created.id, wasNew: true });
  },
  async (comp, { container }) => {
    if (!comp?.wasNew || !comp?.id) return;
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);
    await merchandisingService
      .deleteHomepageSections(comp.id)
      .catch(() => undefined);
  }
);

export const reorderHomepageSectionsStep = createStep(
  "reorder-homepage-sections",
  async ({ orderedIds }: { orderedIds: string[] }, { container }) => {
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);

    const updated: any[] = [];
    for (let index = 0; index < orderedIds.length; index++) {
      const id = orderedIds[index];
      const existing = await merchandisingService
        .retrieveHomepageSection(id)
        .catch(() => null);
      if (!existing) continue;
      const saved = await merchandisingService.updateHomepageSections({
        id,
        position: index,
      });
      updated.push(saved);
    }
    return new StepResponse(updated);
  }
);

export const deleteHomepageSectionStep = createStep(
  "delete-homepage-section",
  async ({ id }: { id: string }, { container }) => {
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);
    const existing = await merchandisingService
      .retrieveHomepageSection(id)
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Homepage section not found."
      );
    }
    await merchandisingService.deleteHomepageSections(id);
    return new StepResponse({ id, deleted: true });
  }
);

export const upsertBundleStep = createStep(
  "upsert-bundle",
  async (input: UpsertBundleInput, { container }) => {
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);
    const link = container.resolve(ContainerRegistrationKeys.LINK);

    if (!input.items.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "A bundle requires at least one product variant."
      );
    }

    let bundleId = input.id;
    let bundleRecord: any;

    if (bundleId) {
      const existing = await merchandisingService
        .retrieveBundle(bundleId, { relations: ["items"] })
        .catch(() => null);
      if (!existing) {
        throw new MedusaError(MedusaError.Types.NOT_FOUND, "Bundle not found.");
      }

      for (const oldItem of (existing as any).items ?? []) {
        await link
          .dismiss({
            [Modules.PRODUCT]: {
              product_variant_id: oldItem.product_variant_id,
            },
            [MERCHANDISING_MODULE]: {
              merchandising_bundle_item_id: oldItem.id,
            },
          })
          .catch(() => undefined);
        await merchandisingService
          .deleteBundleItems(oldItem.id)
          .catch(() => undefined);
      }

      bundleRecord = await merchandisingService.updateBundles({
        id: bundleId,
        name: input.name.trim(),
        description: input.description ?? null,
        bundle_price_mode: input.bundle_price_mode,
        bundle_price: Number(input.bundle_price),
        image_url: input.image_url ?? null,
        enabled: input.enabled !== false,
      });
    } else {
      bundleRecord = await merchandisingService.createBundles({
        name: input.name.trim(),
        description: input.description ?? null,
        bundle_price_mode: input.bundle_price_mode,
        bundle_price: Number(input.bundle_price),
        image_url: input.image_url ?? null,
        enabled: input.enabled !== false,
      });
      bundleId = bundleRecord.id;
    }

    const createdItems: any[] = [];
    for (const item of input.items) {
      const bi = await merchandisingService.createBundleItems({
        bundle_id: bundleId,
        product_variant_id: item.product_variant_id,
        qty: Math.max(1, Math.round(item.qty)),
      });
      await link
        .create({
          [Modules.PRODUCT]: {
            product_variant_id: item.product_variant_id,
          },
          [MERCHANDISING_MODULE]: {
            merchandising_bundle_item_id: bi.id,
          },
        })
        .catch(() => undefined);
      createdItems.push(bi);
    }

    return new StepResponse({ ...bundleRecord, items: createdItems });
  }
);

export const deleteBundleStep = createStep(
  "delete-bundle",
  async ({ id }: { id: string }, { container }) => {
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);
    const link = container.resolve(ContainerRegistrationKeys.LINK);

    const existing = await merchandisingService
      .retrieveBundle(id, { relations: ["items"] })
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Bundle not found.");
    }

    for (const oldItem of (existing as any).items ?? []) {
      await link
        .dismiss({
          [Modules.PRODUCT]: {
            product_variant_id: oldItem.product_variant_id,
          },
          [MERCHANDISING_MODULE]: {
            merchandising_bundle_item_id: oldItem.id,
          },
        })
        .catch(() => undefined);
      await merchandisingService
        .deleteBundleItems(oldItem.id)
        .catch(() => undefined);
    }

    await merchandisingService.deleteBundles(id);
    return new StepResponse({ id, deleted: true });
  }
);

export const upsertAnnouncementStep = createStep(
  "upsert-announcement",
  async (input: UpsertAnnouncementInput, { container }) => {
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);

    const payload = {
      message: input.message.trim(),
      link_href: input.link_href ?? null,
      cta_label: input.cta_label ?? null,
      enabled: input.enabled !== false,
      position: input.position ?? 0,
      starts_at: toNullableDate(input.starts_at),
      ends_at: toNullableDate(input.ends_at),
    };

    if (input.id) {
      const existing = await merchandisingService
        .retrieveAnnouncementSlide(input.id)
        .catch(() => null);
      if (!existing) {
        throw new MedusaError(
          MedusaError.Types.NOT_FOUND,
          "Announcement slide not found."
        );
      }
      const updated = await merchandisingService.updateAnnouncementSlides({
        id: input.id,
        ...payload,
      });
      return new StepResponse(updated);
    }

    const created = await merchandisingService.createAnnouncementSlides(payload);
    return new StepResponse(created);
  }
);

export const deleteAnnouncementStep = createStep(
  "delete-announcement",
  async ({ id }: { id: string }, { container }) => {
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);
    const existing = await merchandisingService
      .retrieveAnnouncementSlide(id)
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Announcement slide not found."
      );
    }
    await merchandisingService.deleteAnnouncementSlides(id);
    return new StepResponse({ id, deleted: true });
  }
);

export const upsertConditionGradingStep = createStep(
  "upsert-condition-grading",
  async (input: UpsertConditionGradingInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const merchandisingService: MerchandisingModuleService =
      container.resolve(MERCHANDISING_MODULE);

    const { data: variants } = await query.graph({
      entity: "product_variant",
      fields: ["id", "metadata", "product_id"],
      filters: { id: input.product_variant_id },
    });
    const variant = variants?.[0];
    if (!variant) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Product variant not found."
      );
    }

    const gradeLabel = getConditionGradeLabel(input.grade, input.grade_label);
    const warrantyMonths = Math.max(0, Math.round(input.warranty_months ?? 12));
    const conditionNote = input.condition_note?.trim() || null;

    const [existing] = await merchandisingService.listConditionGradings({
      product_variant_id: input.product_variant_id,
    });

    let gradingRecord: any;
    if (existing) {
      gradingRecord = await merchandisingService.updateConditionGradings({
        id: existing.id,
        grade: input.grade,
        grade_label: gradeLabel,
        condition_note: conditionNote,
        warranty_months: warrantyMonths,
      });
    } else {
      gradingRecord = await merchandisingService.createConditionGradings({
        product_variant_id: input.product_variant_id,
        grade: input.grade,
        grade_label: gradeLabel,
        condition_note: conditionNote,
        warranty_months: warrantyMonths,
      });
      await link
        .create({
          [MERCHANDISING_MODULE]: {
            merchandising_condition_grading_id: gradingRecord.id,
          },
          [Modules.PRODUCT]: {
            product_variant_id: input.product_variant_id,
          },
        })
        .catch(() => undefined);
    }

    // Mirror onto variant.metadata so Storefront /store/products renders badges & warranty notes natively
    const existingMeta = (variant.metadata ?? {}) as Record<string, unknown>;
    const updatedMeta: Record<string, unknown> = {
      ...existingMeta,
      condition_grade: input.grade,
      condition_label:
        input.grade === ConditionGradeCode.NEW ? null : gradeLabel,
      condition_note:
        input.grade === ConditionGradeCode.NEW ? null : conditionNote,
      warranty_months: warrantyMonths,
    };

    await updateProductVariantsWorkflow(container).run({
      input: {
        product_variants: [
          {
            id: input.product_variant_id,
            metadata: updatedMeta,
          },
        ],
      },
    });

    // Promote into indexed variant_inventory_profile table
    try {
      const inventoryOps: InventoryOpsModuleService =
        container.resolve(INVENTORY_OPS_MODULE);
      const parsedProfile = parseConditionProfileFromGrade(
        input.grade,
        conditionNote,
        warrantyMonths
      );
      const [existingProfile] = await inventoryOps.listVariantInventoryProfiles({
        product_variant_id: input.product_variant_id,
      });

      const catEnum =
        parsedProfile.condition_category === "open_box"
          ? ConditionCategory.OPEN_BOX
          : parsedProfile.condition_category === "refurbished"
            ? ConditionCategory.REFURBISHED
            : ConditionCategory.NEW;

      if (existingProfile) {
        await inventoryOps.updateVariantInventoryProfiles({
          id: existingProfile.id,
          condition_category: catEnum,
          open_box_grade: (parsedProfile.open_box_grade as ConditionGradeTier) ?? null,
          refurb_grade: (parsedProfile.refurb_grade as ConditionGradeTier) ?? null,
          condition_note: parsedProfile.condition_note ?? null,
          warranty_months: parsedProfile.warranty_months,
        });
      } else {
        await inventoryOps.createVariantInventoryProfiles({
          product_variant_id: input.product_variant_id,
          condition_category: catEnum,
          open_box_grade: (parsedProfile.open_box_grade as ConditionGradeTier) ?? null,
          refurb_grade: (parsedProfile.refurb_grade as ConditionGradeTier) ?? null,
          condition_note: parsedProfile.condition_note ?? null,
          warranty_months: parsedProfile.warranty_months,
        });
      }
    } catch {
      // Non-fatal if inventory_ops isn't mounted in isolated test context
    }

    return new StepResponse(gradingRecord);
  }
);
