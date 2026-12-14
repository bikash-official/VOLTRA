export type DiscountRuleType = "percent" | "fixed" | "buy_n_get_m";

export interface DiscountRuleConfig {
  type: DiscountRuleType;
  value: number;
  buy_qty?: number;
  get_qty?: number;
  conditions?: Record<string, unknown>;
  medusa_promotion_id?: string | null;
}

export type ComputedCampaignStatus = "draft" | "scheduled" | "active" | "expired";

export interface ScheduleableEntity {
  starts_at?: string | Date | null;
  ends_at?: string | Date | null;
}

export const CONDITION_GRADE_LABELS: Record<string, string> = {
  new: "Brand New",
  open_box_grade_a: "Open Box — Grade A",
  open_box_grade_b: "Open Box — Grade B",
  open_box_grade_c: "Open Box — Grade C",
  refurb_grade_a: "Refurbished — Grade A",
  refurb_grade_b: "Refurbished — Grade B",
};

export function toDateOrNull(value?: string | Date | null): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isWithinScheduleWindow(
  item: ScheduleableEntity,
  now: Date = new Date()
): boolean {
  const startsAt = toDateOrNull(item.starts_at);
  const endsAt = toDateOrNull(item.ends_at);
  const nowMs = now.getTime();

  if (startsAt && nowMs < startsAt.getTime()) {
    return false;
  }
  if (endsAt && nowMs > endsAt.getTime()) {
    return false;
  }
  return true;
}

/**
 * Read-time status computation: evaluates starts_at/ends_at against current server time
 * when status isn't manually forced to draft/expired.
 * Note: Expiry is evaluated dynamically at read time; add a scheduled persistence job only if read-through caches are introduced.
 */
export function computeEffectiveCampaignStatus(
  campaign: ScheduleableEntity & { status?: string | null },
  now: Date = new Date()
): ComputedCampaignStatus {
  if (campaign.status === "draft") return "draft";
  if (campaign.status === "expired") return "expired";

  const startsAt = toDateOrNull(campaign.starts_at);
  const endsAt = toDateOrNull(campaign.ends_at);
  const nowMs = now.getTime();

  if (endsAt && nowMs > endsAt.getTime()) {
    return "expired";
  }
  if (startsAt && nowMs < startsAt.getTime()) {
    return "scheduled";
  }
  return "active";
}

export function computeCampaignDiscountedAmount(
  unitAmount: number,
  rule?: DiscountRuleConfig | null
): number {
  if (!Number.isFinite(unitAmount) || unitAmount <= 0) return 0;
  if (!rule || !Number.isFinite(rule.value) || rule.value <= 0) {
    return Number(unitAmount.toFixed(2));
  }

  if (rule.type === "percent") {
    const clampedPct = Math.min(100, Math.max(0, rule.value));
    return Number(Math.max(0, unitAmount * (1 - clampedPct / 100)).toFixed(2));
  }
  if (rule.type === "fixed") {
    return Number(Math.max(0, unitAmount - rule.value).toFixed(2));
  }
  // buy_n_get_m applies multi-unit ratio; single unit baseline stays untouched unless quantities meet buy+get
  return Number(unitAmount.toFixed(2));
}

export function computeBundlePricing(input: {
  items: Array<{ unitPrice: number; qty: number }>;
  mode: "fixed" | "percent_off";
  bundlePrice: number;
}): {
  retailTotal: number;
  bundleTotal: number;
  savingsAmount: number;
  savingsPercent: number;
} {
  const retailTotal = Number(
    input.items
      .reduce(
        (sum, it) =>
          sum +
          Math.max(0, Number(it.unitPrice) || 0) * Math.max(0, Number(it.qty) || 0),
        0
      )
      .toFixed(2)
  );

  let bundleTotal = retailTotal;
  if (input.mode === "fixed") {
    bundleTotal = Number(Math.max(0, Number(input.bundlePrice) || 0).toFixed(2));
  } else {
    const pct = Math.min(95, Math.max(0, Number(input.bundlePrice) || 0));
    bundleTotal = Number(Math.max(0, retailTotal * (1 - pct / 100)).toFixed(2));
  }

  const savingsAmount = Number(Math.max(0, retailTotal - bundleTotal).toFixed(2));
  const savingsPercent =
    retailTotal > 0 ? Math.round((savingsAmount / retailTotal) * 100) : 0;

  return {
    retailTotal,
    bundleTotal,
    savingsAmount,
    savingsPercent,
  };
}

export function orderActiveSections<
  T extends ScheduleableEntity & { enabled?: boolean; position?: number }
>(sections: T[], now: Date = new Date()): T[] {
  return [...sections]
    .filter((s) => s.enabled !== false && isWithinScheduleWindow(s, now))
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
}

export function getActiveAnnouncements<
  T extends ScheduleableEntity & { enabled?: boolean; position?: number }
>(slides: T[], now: Date = new Date()): T[] {
  return [...slides]
    .filter((s) => s.enabled !== false && isWithinScheduleWindow(s, now))
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
}

export function rotateAnnouncementIndex(
  currentIndex: number,
  total: number
): number {
  if (total <= 0) return 0;
  return ((currentIndex % total) + total) % total === total - 1
    ? 0
    : (((currentIndex + 1) % total) + total) % total;
}

export function getConditionGradeLabel(
  grade: string,
  customLabel?: string | null
): string {
  if (customLabel && customLabel.trim()) return customLabel.trim();
  return CONDITION_GRADE_LABELS[grade] ?? grade;
}
