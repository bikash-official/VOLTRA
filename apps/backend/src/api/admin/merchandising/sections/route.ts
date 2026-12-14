import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MERCHANDISING_MODULE } from "../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../modules/merchandising/service";
import { UpsertHomepageSectionInput } from "../../../../workflows/merchandising/steps/merchandising-steps";
import { upsertHomepageSectionWorkflow } from "../../../../workflows/merchandising/workflows";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const merchandisingService: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const sections = await merchandisingService.listHomepageSections(
    {},
    { order: { position: "ASC" } }
  );
  res.status(200).json({ sections, count: sections.length });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const input = (req.validatedBody ?? req.body) as UpsertHomepageSectionInput;
  const { result } = await upsertHomepageSectionWorkflow(req.scope).run({
    input,
  });
  res.status(201).json({ section: result });
}
