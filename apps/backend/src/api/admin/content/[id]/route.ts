import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { CMS_MODULE } from "../../../../modules/cms";
import CmsModuleService from "../../../../modules/cms/service";
import { resolveEffectiveContentStatus } from "../../../../utils/cms-logic";
import {
  deleteContentPageWorkflow,
  upsertContentPageWorkflow,
} from "../../../../workflows/cms/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const cms: CmsModuleService = req.scope.resolve(CMS_MODULE);
  const page = await cms.retrieveContentPage(req.params.id).catch(() => null);
  if (!page) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Content page ${req.params.id} not found.`
    );
  }
  res.json({
    page: {
      ...page,
      effective_status: resolveEffectiveContentStatus(page, new Date()),
    },
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertContentPageWorkflow(req.scope).run({
    input: { ...req.body, id: req.params.id },
  });
  res.json({ page: result });
};

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await deleteContentPageWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json(result);
};
