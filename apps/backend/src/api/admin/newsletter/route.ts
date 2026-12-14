import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MARKETING_MODULE } from "../../../modules/marketing";
import MarketingModuleService from "../../../modules/marketing/service";
import { subscribeNewsletterWorkflow } from "../../../workflows/marketing/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const marketing: MarketingModuleService =
    req.scope.resolve(MARKETING_MODULE);
  const status =
    typeof req.query.status === "string" ? req.query.status.trim() : "";
  const list = await marketing.listNewsletterSubscribers(
    status ? { status: status as any } : {}
  );
  const sorted = [...list].sort((a, b) => {
    const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
    return tb - ta;
  });
  res.json({ subscribers: sorted, count: sorted.length });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await subscribeNewsletterWorkflow(req.scope).run({
    input: {
      email: String(req.body?.email || ""),
      source: req.body?.source || "admin",
      double_opt_in: Boolean(req.body?.double_opt_in),
    },
  });
  res.status(201).json(result);
};
