import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MARKETING_MODULE } from "../../../../modules/marketing";
import MarketingModuleService from "../../../../modules/marketing/service";
import { serializeSubscribersCsv } from "../../../../utils/marketing-logic";

export const GET = async (
  _req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const marketing: MarketingModuleService =
    _req.scope.resolve(MARKETING_MODULE);
  const list = await marketing.listNewsletterSubscribers({});
  const csv = serializeSubscribersCsv(list as any);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="corewave-newsletter-subscribers-${new Date()
      .toISOString()
      .slice(0, 10)}.csv"`
  );
  res.send(csv);
};
