import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MERCHANDISING_MODULE } from "../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../modules/merchandising/service";
import { UpsertConditionGradingInput } from "../../../../workflows/merchandising/steps/merchandising-steps";
import { upsertConditionGradingWorkflow } from "../../../../workflows/merchandising/workflows";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const merchandisingService: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const gradings = await merchandisingService.listConditionGradings({});
  res.status(200).json({ gradings, count: gradings.length });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const input = (req.validatedBody ?? req.body) as UpsertConditionGradingInput;
  const { result } = await upsertConditionGradingWorkflow(req.scope).run({
    input,
  });
  res.status(200).json({ grading: result });
}
