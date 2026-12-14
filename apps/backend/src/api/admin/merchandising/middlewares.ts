import { validateAndTransformBody } from "@medusajs/framework";
import { z } from "@medusajs/framework/zod";
import { MiddlewareRoute } from "@medusajs/medusa";
import { authenticateAndAuthorizeRoles } from "../../middlewares/authorize-roles";

const NullableIsoDate = z.string().trim().min(1).nullable().optional();

const DiscountRuleSchema = z
  .object({
    type: z.enum(["percent", "fixed", "buy_n_get_m"]),
    value: z.coerce.number().min(0).max(100000),
    buy_qty: z.coerce.number().int().min(1).optional(),
    get_qty: z.coerce.number().int().min(1).optional(),
    conditions: z.record(z.string(), z.unknown()).optional(),
    medusa_promotion_id: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

const CampaignBodySchema = z.object({
  name: z.string().trim().min(2).max(160),
  type: z.enum([
    "flash_deal",
    "combo_deal",
    "bundle",
    "open_box",
    "refurbished",
    "new_arrivals",
    "seasonal",
  ]),
  status: z.enum(["draft", "scheduled", "active", "expired"]),
  starts_at: NullableIsoDate,
  ends_at: NullableIsoDate,
  priority: z.coerce.number().int().min(0).max(9999).optional(),
  badge_label: z.string().trim().max(80).nullable().optional(),
  headline: z.string().trim().max(240).nullable().optional(),
  subcopy: z.string().trim().max(500).nullable().optional(),
  cta_label: z.string().trim().max(80).nullable().optional(),
  cta_href: z.string().trim().max(300).nullable().optional(),
  banner_image_url: z.string().trim().max(500).nullable().optional(),
  promo_code: z.string().trim().max(40).nullable().optional(),
  discount_rule: DiscountRuleSchema,
  collection_id: z.string().trim().nullable().optional(),
});

const CampaignPatchSchema = CampaignBodySchema.partial();

const HomepageSectionBodySchema = z.object({
  kind: z.enum([
    "announcement",
    "hero_spotlight",
    "hero_banner",
    "promo_tile",
    "deals_tile",
    "brand_strip",
    "about_blurb",
    "product_rail",
  ]),
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(500).nullable().optional(),
  image_url: z.string().trim().max(500).nullable().optional(),
  cta_label: z.string().trim().max(80).nullable().optional(),
  cta_href: z.string().trim().max(300).nullable().optional(),
  position: z.coerce.number().int().min(0).max(9999).optional(),
  enabled: z.boolean().optional(),
  starts_at: NullableIsoDate,
  ends_at: NullableIsoDate,
  config: z.record(z.string(), z.unknown()).nullable().optional(),
  linked_collection_id: z.string().trim().nullable().optional(),
  linked_product_ids: z.array(z.string().trim()).nullable().optional(),
});

const HomepageSectionPatchSchema = HomepageSectionBodySchema.partial();

const ReorderSectionsBodySchema = z.object({
  orderedIds: z.array(z.string().trim().min(1)).min(1),
});

const BundleBodySchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(600).nullable().optional(),
  bundle_price_mode: z.enum(["fixed", "percent_off"]),
  bundle_price: z.coerce.number().min(0).max(100000),
  image_url: z.string().trim().max(500).nullable().optional(),
  enabled: z.boolean().optional(),
  items: z
    .array(
      z.object({
        product_variant_id: z.string().trim().min(1),
        qty: z.coerce.number().int().min(1).max(99),
      })
    )
    .min(1),
});

const BundlePatchSchema = BundleBodySchema.partial();

const AnnouncementBodySchema = z.object({
  message: z.string().trim().min(2).max(240),
  link_href: z.string().trim().max(300).nullable().optional(),
  cta_label: z.string().trim().max(60).nullable().optional(),
  enabled: z.boolean().optional(),
  position: z.coerce.number().int().min(0).max(9999).optional(),
  starts_at: NullableIsoDate,
  ends_at: NullableIsoDate,
});

const AnnouncementPatchSchema = AnnouncementBodySchema.partial();

const ConditionGradingBodySchema = z.object({
  product_variant_id: z.string().trim().min(1),
  grade: z.enum([
    "new",
    "open_box_grade_a",
    "open_box_grade_b",
    "open_box_grade_c",
    "refurb_grade_a",
    "refurb_grade_b",
  ]),
  grade_label: z.string().trim().max(80).nullable().optional(),
  condition_note: z.string().trim().max(500).nullable().optional(),
  warranty_months: z.coerce.number().int().min(0).max(120).optional(),
});

export const adminMerchandisingMiddlewares: MiddlewareRoute[] = [
  {
    method: "ALL",
    matcher: "/admin/merchandising*",
    middlewares: [
      ...authenticateAndAuthorizeRoles(["merchandiser", "super_admin"]),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/merchandising/campaigns",
    middlewares: [validateAndTransformBody(CampaignBodySchema)],
  },
  {
    method: ["POST", "PATCH"],
    matcher: "/admin/merchandising/campaigns/:id",
    middlewares: [validateAndTransformBody(CampaignPatchSchema)],
  },
  {
    method: ["POST"],
    matcher: "/admin/merchandising/sections",
    middlewares: [validateAndTransformBody(HomepageSectionBodySchema)],
  },
  {
    method: ["POST"],
    matcher: "/admin/merchandising/sections/reorder",
    middlewares: [validateAndTransformBody(ReorderSectionsBodySchema)],
  },
  {
    method: ["POST", "PATCH"],
    matcher: "/admin/merchandising/sections/:id",
    middlewares: [validateAndTransformBody(HomepageSectionPatchSchema)],
  },
  {
    method: ["POST"],
    matcher: "/admin/merchandising/bundles",
    middlewares: [validateAndTransformBody(BundleBodySchema)],
  },
  {
    method: ["POST", "PATCH"],
    matcher: "/admin/merchandising/bundles/:id",
    middlewares: [validateAndTransformBody(BundlePatchSchema)],
  },
  {
    method: ["POST"],
    matcher: "/admin/merchandising/announcements",
    middlewares: [validateAndTransformBody(AnnouncementBodySchema)],
  },
  {
    method: ["POST", "PATCH"],
    matcher: "/admin/merchandising/announcements/:id",
    middlewares: [validateAndTransformBody(AnnouncementPatchSchema)],
  },
  {
    method: ["POST"],
    matcher: "/admin/merchandising/conditions",
    middlewares: [validateAndTransformBody(ConditionGradingBodySchema)],
  },
];
