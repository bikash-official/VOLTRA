import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { CMS_MODULE } from "../../../../modules/cms";
import CmsModuleService from "../../../../modules/cms/service";
import { upsertContentBlockWorkflow } from "../../../../workflows/cms/workflows";

export const GET = async (
  _req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const cms: CmsModuleService = _req.scope.resolve(CMS_MODULE);
  const blocks = await cms.listContentBlocks({});
  res.json({ blocks, count: blocks.length });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertContentBlockWorkflow(req.scope).run({
    input: req.body,
  });
  res.status(201).json({ block: result });
};
