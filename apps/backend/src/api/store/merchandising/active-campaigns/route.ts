import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { MERCHANDISING_MODULE } from "../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../modules/merchandising/service";
import { computeEffectiveCampaignStatus } from "../../../../utils/merchandising-helpers";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const merchandisingService: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const now = new Date();

  const allCampaigns = await merchandisingService.listCampaigns(
    {},
    { order: { priority: "DESC" } }
  );

  const active = allCampaigns
    .map((c: any) => ({
      ...c,
      effective_status: computeEffectiveCampaignStatus(c, now),
    }))
    .filter((c: any) => c.effective_status === "active");

  const collectionIds = Array.from(
    new Set(
      active
        .map((c: any) => c.collection_id)
        .filter((id: unknown): id is string => typeof id === "string" && id.length > 0)
    )
  );

  const collectionMap = new Map<string, any>();
  if (collectionIds.length > 0) {
    const { data: cols } = await query.graph({
      entity: "product_collection",
      fields: ["id", "title", "handle"],
      filters: { id: collectionIds },
    });
    for (const c of cols ?? []) {
      collectionMap.set(c.id, c);
    }
  }

  res.status(200).json({
    server_time: now.toISOString(),
    campaigns: active.map((c: any) => ({
      ...c,
      collection: c.collection_id ? collectionMap.get(c.collection_id) ?? null : null,
    })),
  });
}
