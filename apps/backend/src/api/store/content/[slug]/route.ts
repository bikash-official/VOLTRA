import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { CMS_MODULE } from "../../../../modules/cms";
import CmsModuleService from "../../../../modules/cms/service";
import {
  buildContentSeoMeta,
  isContentVisibleToStore,
} from "../../../../utils/cms-logic";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const cms: CmsModuleService = req.scope.resolve(CMS_MODULE);
  const slug = String(req.params.slug || "").trim().toLowerCase();

  const [page] = await cms.listContentPages({ slug });
  if (!page || !isContentVisibleToStore(page, new Date())) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Content page "${slug}" not found.`
    );
  }

  res.json({
    page: {
      ...page,
      seo: buildContentSeoMeta(page as any),
    },
  });
};
