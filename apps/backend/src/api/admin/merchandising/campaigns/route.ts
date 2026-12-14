import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MERCHANDISING_MODULE } from "../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../modules/merchandising/service";
import { computeEffectiveCampaignStatus } from "../../../../utils/merchandising-helpers";
import { UpsertCampaignInput } from "../../../../workflows/merchandising/steps/merchandising-steps";
import { upsertCampaignWorkflow } from "../../../../workflows/merchandising/workflows";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const merchandisingService: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const now = new Date();
  const campaigns = await merchandisingService.listCampaigns(
    {},
    { order: { priority: "DESC" } }
  );

  res.status(200).json({
    campaigns: campaigns.map((c: any) => ({
      ...c,
      effective_status: computeEffectiveCampaignStatus(c, now),
    })),
    count: campaigns.length,
  });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const input = (req.validatedBody ?? req.body) as UpsertCampaignInput;
  const { result } = await upsertCampaignWorkflow(req.scope).run({ input });
  res.status(201).json({ campaign: result });
}
