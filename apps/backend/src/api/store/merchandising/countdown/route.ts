import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MERCHANDISING_MODULE } from "../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../modules/merchandising/service";
import { computeEffectiveCampaignStatus } from "../../../../utils/merchandising-helpers";

export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  const merchandisingService: MerchandisingModuleService =
    _req.scope.resolve(MERCHANDISING_MODULE);
  const now = new Date();

  const allCampaigns = await merchandisingService.listCampaigns(
    {},
    { order: { priority: "DESC" } }
  );

  const activeTimed = allCampaigns
    .map((c: any) => ({
      ...c,
      effective_status: computeEffectiveCampaignStatus(c, now),
    }))
    .filter(
      (c: any) => c.effective_status === "active" && Boolean(c.ends_at)
    );

  // Pick highest-priority flash_deal first, otherwise any active timed campaign
  const primary =
    activeTimed.find((c: any) => c.type === "flash_deal") ??
    activeTimed[0] ??
    null;

  res.status(200).json({
    server_time: now.toISOString(),
    has_active_countdown: Boolean(primary),
    ends_at: primary?.ends_at ?? null,
    campaign: primary
      ? {
          id: primary.id,
          name: primary.name,
          type: primary.type,
          badge_label: primary.badge_label,
          headline: primary.headline,
          promo_code: primary.promo_code,
          cta_href: primary.cta_href,
        }
      : null,
  });
}
