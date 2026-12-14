import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { generateLiveBiReport } from "../../../lib/bi-reports";
import {
  BiPeriodGranularity,
  serializeBiReportCsv,
} from "../../../utils/bi-reports";
import type { StaffActor } from "../../middlewares/authorize-roles";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const actor = ((req as any).staffActor ||
    (req as any).workshopActor) as StaffActor | undefined;
  const rawPeriod =
    typeof req.query.period === "string"
      ? req.query.period.trim().toLowerCase()
      : "monthly";
  const period: BiPeriodGranularity =
    rawPeriod === "daily" ||
    rawPeriod === "weekly" ||
    rawPeriod === "monthly" ||
    rawPeriod === "quarterly"
      ? rawPeriod
      : "monthly";

  const from =
    typeof req.query.from === "string" && req.query.from.trim()
      ? req.query.from.trim()
      : null;
  const to =
    typeof req.query.to === "string" && req.query.to.trim()
      ? req.query.to.trim()
      : null;
  const format =
    typeof req.query.format === "string"
      ? req.query.format.trim().toLowerCase()
      : "json";
  const section =
    typeof req.query.section === "string"
      ? req.query.section.trim().toLowerCase()
      : "sales_by_period";

  const report = await generateLiveBiReport(req.scope, {
    period,
    from,
    to,
    role: actor?.role ?? null,
  });

  if (format === "csv") {
    const allowedSection =
      section === "sales_by_category" ||
      section === "sales_by_brand" ||
      section === "best_sellers" ||
      section === "low_stock" ||
      section === "supplier_performance"
        ? section
        : "sales_by_period";

    const csv = serializeBiReportCsv(report, allowedSection);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="corewave-bi-${allowedSection}-${period}.csv"`
    );
    res.send(csv);
    return;
  }

  res.json(report);
};
