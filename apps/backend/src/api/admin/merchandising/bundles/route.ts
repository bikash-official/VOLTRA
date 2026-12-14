import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MERCHANDISING_MODULE } from "../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../modules/merchandising/service";
import { UpsertBundleInput } from "../../../../workflows/merchandising/steps/merchandising-steps";
import { upsertBundleWorkflow } from "../../../../workflows/merchandising/workflows";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const merchandisingService: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const bundles = await merchandisingService.listBundles(
    {},
    { relations: ["items"] }
  );
  res.status(200).json({ bundles, count: bundles.length });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const input = (req.validatedBody ?? req.body) as UpsertBundleInput;
  const { result } = await upsertBundleWorkflow(req.scope).run({ input });
  res.status(201).json({ bundle: result });
}
