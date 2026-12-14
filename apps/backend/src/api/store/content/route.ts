import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { CMS_MODULE } from "../../../modules/cms";
import CmsModuleService from "../../../modules/cms/service";
import {
  buildContentSeoMeta,
  isContentVisibleToStore,
} from "../../../utils/cms-logic";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const cms: CmsModuleService = req.scope.resolve(CMS_MODULE);
  const typeParam =
    typeof req.query.type === "string" ? req.query.type.trim().toLowerCase() : "";
  const featuredParam = req.query.featured === "true";

  const [pages, blocks] = await Promise.all([
    cms.listContentPages(typeParam ? { type: typeParam as any } : {}),
    cms.listContentBlocks({}),
  ]);

  const now = new Date();
  const published = pages
    .filter((p) => isContentVisibleToStore(p, now))
    .filter((p) => !featuredParam || Boolean(p.featured))
    .sort((a, b) => {
      const ta = a.published_at ? new Date(a.published_at).getTime() : 0;
      const tb = b.published_at ? new Date(b.published_at).getTime() : 0;
      return tb - ta;
    })
    .map((p) => ({
      ...p,
      seo: buildContentSeoMeta(p as any),
    }));

  res.json({
    pages: published,
    blocks,
    count: published.length,
  });
};
