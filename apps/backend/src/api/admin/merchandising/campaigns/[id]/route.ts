import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { MERCHANDISING_MODULE } from "../../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../../modules/merchandising/service";
import { UpsertCampaignInput } from "../../../../../workflows/merchandising/steps/merchandising-steps";
import {
  deleteCampaignWorkflow,
  upsertCampaignWorkflow,
} from "../../../../../workflows/merchandising/workflows";

async function updateCampaign(req: MedusaRequest, res: MedusaResponse) {
  const { id } = req.params;
  const merchandisingService: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const existing = await merchandisingService.retrieveCampaign(id).catch(() => null);
  if (!existing) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Campaign not found.");
  }

  const patch = (req.validatedBody ?? req.body) as Partial<UpsertCampaignInput>;
  const { result } = await upsertCampaignWorkflow(req.scope).run({
    input: {
      name: patch.name ?? existing.name,
      type: (patch.type ?? existing.type) as any,
      status: (patch.status ?? existing.status) as any,
      starts_at: patch.starts_at !== undefined ? patch.starts_at : existing.starts_at,
      ends_at: patch.ends_at !== undefined ? patch.ends_at : existing.ends_at,
      priority: patch.priority !== undefined ? patch.priority : existing.priority,
      badge_label:
        patch.badge_label !== undefined ? patch.badge_label : existing.badge_label,
      headline: patch.headline !== undefined ? patch.headline : existing.headline,
      subcopy: patch.subcopy !== undefined ? patch.subcopy : existing.subcopy,
      cta_label:
        patch.cta_label !== undefined ? patch.cta_label : existing.cta_label,
      cta_href: patch.cta_href !== undefined ? patch.cta_href : existing.cta_href,
      banner_image_url:
        patch.banner_image_url !== undefined
          ? patch.banner_image_url
          : existing.banner_image_url,
      promo_code:
        patch.promo_code !== undefined ? patch.promo_code : existing.promo_code,
      discount_rule:
        patch.discount_rule !== undefined
          ? patch.discount_rule
          : (existing.discount_rule as any),
      collection_id:
        patch.collection_id !== undefined
          ? patch.collection_id
          : existing.collection_id,
      id,
    },
  });

  res.status(200).json({ campaign: result });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  return updateCampaign(req, res);
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  return updateCampaign(req, res);
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const { id } = req.params;
  const { result } = await deleteCampaignWorkflow(req.scope).run({
    input: { id },
  });
  res.status(200).json(result);
}
