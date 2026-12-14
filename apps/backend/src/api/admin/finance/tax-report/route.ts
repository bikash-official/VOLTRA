import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { FINANCE_OPS_MODULE } from "../../../../modules/finance-ops";
import FinanceOpsModuleService from "../../../../modules/finance-ops/service";
import {
  computeGstTaxReport,
  ORDER_TAX_QUERY_FIELDS,
  serializeGstTaxReportCsv,
  type TaxReportPeriod,
} from "../../../../utils/gst-tax-report";

const VALID_PERIODS = new Set<TaxReportPeriod>([
  "daily",
  "weekly",
  "monthly",
  "quarterly",
]);

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const financeOps: FinanceOpsModuleService =
    req.scope.resolve(FINANCE_OPS_MODULE);

  const rawPeriod =
    typeof req.query.period === "string"
      ? (req.query.period.trim().toLowerCase() as TaxReportPeriod)
      : "monthly";
  const period: TaxReportPeriod = VALID_PERIODS.has(rawPeriod)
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

  const [{ data: orders }, refunds] = await Promise.all([
    query.graph({
      entity: "order",
      fields: [...ORDER_TAX_QUERY_FIELDS],
    }),
    financeOps.listCorewaveRefundRecords({}),
  ]);

  const report = computeGstTaxReport({
    orders: (orders ?? []) as any[],
    refunds: refunds as any[],
    period,
    from,
    to,
  });

  if (format === "csv") {
    const csv = serializeGstTaxReportCsv(report);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="corewave-gst-report-${period}.csv"`
    );
    return res.status(200).send(csv);
  }

  return res.json(report);
};
