import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MERCHANDISING_MODULE } from "../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../modules/merchandising/service";
import { UpsertAnnouncementInput } from "../../../../workflows/merchandising/steps/merchandising-steps";
import { upsertAnnouncementWorkflow } from "../../../../workflows/merchandising/workflows";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const merchandisingService: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const announcements = await merchandisingService.listAnnouncementSlides(
    {},
    { order: { position: "ASC" } }
  );
  res.status(200).json({ announcements, count: announcements.length });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const input = (req.validatedBody ?? req.body) as UpsertAnnouncementInput;
  const { result } = await upsertAnnouncementWorkflow(req.scope).run({ input });
  res.status(201).json({ announcement: result });
}
