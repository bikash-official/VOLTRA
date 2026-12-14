export interface DiscountRuleDto {
  type: "percent" | "fixed" | "buy_n_get_m";
  value: number;
  buy_qty?: number;
  get_qty?: number;
  medusa_promotion_id?: string | null;
}

export interface CampaignDto {
  id: string;
  name: string;
  type:
    | "flash_deal"
    | "combo_deal"
    | "bundle"
    | "open_box"
    | "refurbished"
    | "new_arrivals"
    | "seasonal";
  status: "draft" | "scheduled" | "active" | "expired";
  effective_status?: "draft" | "scheduled" | "active" | "expired";
  starts_at: string | null;
  ends_at: string | null;
  priority: number;
  badge_label: string | null;
  headline: string | null;
  subcopy: string | null;
  cta_label: string | null;
  cta_href: string | null;
  banner_image_url: string | null;
  promo_code: string | null;
  discount_rule: DiscountRuleDto | null;
  collection_id: string | null;
}

export interface HomepageSectionDto {
  id: string;
  kind:
    | "announcement"
    | "hero_spotlight"
    | "hero_banner"
    | "promo_tile"
    | "deals_tile"
    | "brand_strip"
    | "about_blurb"
    | "product_rail";
  title: string;
  subtitle: string | null;
  image_url: string | null;
  cta_label: string | null;
  cta_href: string | null;
  position: number;
  enabled: boolean;
  starts_at: string | null;
  ends_at: string | null;
  config: Record<string, unknown> | null;
  linked_collection_id: string | null;
  linked_product_ids: string[] | null;
}

export interface BundleItemDto {
  id?: string;
  product_variant_id: string;
  qty: number;
}

export interface BundleDto {
  id: string;
  name: string;
  description: string | null;
  bundle_price_mode: "fixed" | "percent_off";
  bundle_price: number;
  image_url: string | null;
  enabled: boolean;
  items: BundleItemDto[];
}

export interface AnnouncementDto {
  id: string;
  message: string;
  link_href: string | null;
  cta_label: string | null;
  enabled: boolean;
  position: number;
  starts_at: string | null;
  ends_at: string | null;
}

export interface ConditionGradingDto {
  id: string;
  product_variant_id: string;
  grade:
    | "new"
    | "open_box_grade_a"
    | "open_box_grade_b"
    | "open_box_grade_c"
    | "refurb_grade_a"
    | "refurb_grade_b";
  grade_label: string;
  condition_note: string | null;
  warranty_months: number;
}

export interface AdminCollectionOption {
  id: string;
  title: string;
  handle: string;
}

export interface AdminVariantOption {
  id: string;
  title: string;
  sku: string | null;
  productTitle: string;
  unitPriceAud: number;
  metadata?: Record<string, unknown> | null;
}
