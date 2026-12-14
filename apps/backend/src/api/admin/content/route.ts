import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { CMS_MODULE } from "../../../modules/cms";
import CmsModuleService from "../../../modules/cms/service";
import { resolveEffectiveContentStatus } from "../../../utils/cms-logic";
import { upsertContentPageWorkflow } from "../../../workflows/cms/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const cms: CmsModuleService = req.scope.resolve(CMS_MODULE);
  const typeParam =
    typeof req.query.type === "string" ? req.query.type.trim().toLowerCase() : "";

  const pages = await cms.listContentPages(
    typeParam ? { type: typeParam as any } : {}
  );
  const now = new Date();
  const sorted = [...pages]
    .sort((a, b) => {
      const ta = a.updated_at ? new Date(a.updated_at).getTime() : 0;
      const tb = b.updated_at ? new Date(b.updated_at).getTime() : 0;
      return tb - ta;
    })
    .map((p) => ({
      ...p,
      effective_status: resolveEffectiveContentStatus(p, now),
    }));

  res.json({ pages: sorted, count: sorted.length });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertContentPageWorkflow(req.scope).run({
    input: req.body,
  });
  res.status(201).json({ page: result });
};
