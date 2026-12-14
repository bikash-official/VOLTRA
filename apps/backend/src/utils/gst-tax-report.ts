import { roundAud } from "./after-sales-logic";

export type TaxReportPeriod = "daily" | "weekly" | "monthly" | "quarterly";

export const ORDER_TAX_QUERY_FIELDS = [
  "id",
  "display_id",
  "status",
  "currency_code",
  "total",
  "subtotal",
  "tax_total",
  "created_at",
  "items.id",
  "items.title",
  "items.variant_sku",
  "items.quantity",
  "items.unit_price",
  "items.subtotal",
  "items.tax_total",
  "items.total",
  "items.tax_lines.id",
  "items.tax_lines.code",
  "items.tax_lines.rate",
  "items.tax_lines.total",
  "shipping_methods.id",
  "shipping_methods.name",
  "shipping_methods.subtotal",
  "shipping_methods.tax_total",
  "shipping_methods.total",
  "shipping_methods.tax_lines.id",
  "shipping_methods.tax_lines.code",
  "shipping_methods.tax_lines.rate",
  "shipping_methods.tax_lines.total",
] as const;

export interface GstTaxOrderInput {
  id: string;
  created_at: string | Date;
  currency_code?: string | null;
  status?: string | null;
  items?: Array<{
    id?: string;
    total?: number;
    subtotal?: number;
    tax_total?: number;
    tax_lines?: Array<{ rate?: number; total?: number }>;
  }>;
  shipping_methods?: Array<{
    id?: string;
    total?: number;
    subtotal?: number;
    tax_total?: number;
    tax_lines?: Array<{ rate?: number; total?: number }>;
  }>;
}

export interface GstTaxRefundInput {
  order_id: string;
  amount_aud: number;
  status: string;
  captured_at?: string | Date | null;
  created_at?: string | Date | null;
}

export interface GstTaxReportRow {
  period_key: string;
  period_label: string;
  order_count: number;
  taxable_subtotal_aud: number;
  gst_collected_aud: number;
  gst_exempt_subtotal_aud: number;
  gross_inc_gst_aud: number;
  refunded_aud: number;
  net_gst_payable_aud: number;
}

export interface GstTaxReportSummary {
  period: TaxReportPeriod;
  from: string | null;
  to: string | null;
  totals: {
    order_count: number;
    taxable_subtotal_aud: number;
    gst_collected_aud: number;
    gst_exempt_subtotal_aud: number;
    gross_inc_gst_aud: number;
    refunded_aud: number;
    net_gst_payable_aud: number;
  };
  rows: GstTaxReportRow[];
}

export function getPeriodBucket(
  rawDate: string | Date,
  period: TaxReportPeriod
): { key: string; label: string } {
  const d = new Date(rawDate);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");

  if (period === "daily") {
    const key = `${year}-${mm}-${dd}`;
    return { key, label: key };
  }

  if (period === "weekly") {
    // ISO Monday-anchored week start
    const utcDay = d.getUTCDay();
    const diffToMonday = utcDay === 0 ? -6 : 1 - utcDay;
    const monday = new Date(Date.UTC(year, month - 1, day + diffToMonday));
    const mKey = monday.toISOString().slice(0, 10);
    return { key: mKey, label: `Week of ${mKey}` };
  }

  if (period === "quarterly") {
    const q = Math.floor((month - 1) / 3) + 1;
    const key = `${year}-Q${q}`;
    return { key, label: `${year} Q${q}` };
  }

  const key = `${year}-${mm}`;
  return { key, label: key };
}

export function extractOrderTaxBreakdownAud(order: GstTaxOrderInput): {
  taxable_subtotal_aud: number;
  gst_collected_aud: number;
  gst_exempt_subtotal_aud: number;
  gross_inc_gst_aud: number;
} {
  let taxableSubtotal = 0;
  let gstCollected = 0;
  let exemptSubtotal = 0;

  const lines = [
    ...(Array.isArray(order.items) ? order.items : []),
    ...(Array.isArray(order.shipping_methods) ? order.shipping_methods : []),
  ];

  for (const line of lines) {
    const lineTaxLines = Array.isArray(line?.tax_lines) ? line.tax_lines : [];
    const lineTax = Number(line?.tax_total ?? 0);
    const has10Gst =
      lineTaxLines.some((tl) => Number(tl?.rate ?? 0) >= 9.9) || lineTax > 0;
    const totalVal = Number(line?.total ?? line?.subtotal ?? 0);
    const subtotalVal =
      line?.subtotal !== undefined && line?.subtotal !== null
        ? Number(line.subtotal)
        : Math.max(0, totalVal - lineTax);

    if (has10Gst) {
      taxableSubtotal += subtotalVal;
      gstCollected += lineTax;
    } else {
      exemptSubtotal += subtotalVal;
    }
  }

  return {
    taxable_subtotal_aud: roundAud(taxableSubtotal),
    gst_collected_aud: roundAud(gstCollected),
    gst_exempt_subtotal_aud: roundAud(exemptSubtotal),
    gross_inc_gst_aud: roundAud(taxableSubtotal + gstCollected + exemptSubtotal),
  };
}

export function computeGstTaxReport(params: {
  orders: GstTaxOrderInput[];
  refunds?: GstTaxRefundInput[];
  period?: TaxReportPeriod;
  from?: string | null;
  to?: string | null;
}): GstTaxReportSummary {
  const period: TaxReportPeriod = params.period ?? "monthly";
  const fromTs = params.from ? new Date(params.from).getTime() : null;
  const toDate = params.to ? new Date(params.to) : null;
  if (toDate && !Number.isNaN(toDate.getTime())) {
    // Include entire ending calendar day when YYYY-MM-DD is passed
    if (String(params.to).length === 10) {
      toDate.setUTCHours(23, 59, 59, 999);
    }
  }
  const toTs = toDate && !Number.isNaN(toDate.getTime()) ? toDate.getTime() : null;

  const buckets = new Map<string, GstTaxReportRow>();

  for (const order of params.orders) {
    if (String(order.status || "").toLowerCase() === "canceled") continue;
    const currency = String(order.currency_code || "aud").toLowerCase();
    if (currency !== "aud") continue;

    const ts = new Date(order.created_at).getTime();
    if (Number.isNaN(ts)) continue;
    if (fromTs !== null && !Number.isNaN(fromTs) && ts < fromTs) continue;
    if (toTs !== null && ts > toTs) continue;

    const { key, label } = getPeriodBucket(order.created_at, period);
    const breakdown = extractOrderTaxBreakdownAud(order);

    const existing = buckets.get(key) ?? {
      period_key: key,
      period_label: label,
      order_count: 0,
      taxable_subtotal_aud: 0,
      gst_collected_aud: 0,
      gst_exempt_subtotal_aud: 0,
      gross_inc_gst_aud: 0,
      refunded_aud: 0,
      net_gst_payable_aud: 0,
    };

    existing.order_count += 1;
    existing.taxable_subtotal_aud = roundAud(
      existing.taxable_subtotal_aud + breakdown.taxable_subtotal_aud
    );
    existing.gst_collected_aud = roundAud(
      existing.gst_collected_aud + breakdown.gst_collected_aud
    );
    existing.gst_exempt_subtotal_aud = roundAud(
      existing.gst_exempt_subtotal_aud + breakdown.gst_exempt_subtotal_aud
    );
    existing.gross_inc_gst_aud = roundAud(
      existing.gross_inc_gst_aud + breakdown.gross_inc_gst_aud
    );
    buckets.set(key, existing);
  }

  for (const refund of params.refunds ?? []) {
    if (String(refund.status).toLowerCase() !== "captured") continue;
    const rawDt = refund.captured_at || refund.created_at;
    if (!rawDt) continue;
    const ts = new Date(rawDt).getTime();
    if (Number.isNaN(ts)) continue;
    if (fromTs !== null && !Number.isNaN(fromTs) && ts < fromTs) continue;
    if (toTs !== null && ts > toTs) continue;

    const { key, label } = getPeriodBucket(rawDt, period);
    const existing = buckets.get(key) ?? {
      period_key: key,
      period_label: label,
      order_count: 0,
      taxable_subtotal_aud: 0,
      gst_collected_aud: 0,
      gst_exempt_subtotal_aud: 0,
      gross_inc_gst_aud: 0,
      refunded_aud: 0,
      net_gst_payable_aud: 0,
    };

    existing.refunded_aud = roundAud(
      existing.refunded_aud + Math.max(0, Number(refund.amount_aud || 0))
    );
    buckets.set(key, existing);
  }

  const rows = Array.from(buckets.values())
    .map((row) => {
      // Proportional GST credit when refunds occur (capped cleanly at gst_collected_aud)
      const refundGstCredit =
        row.gross_inc_gst_aud > 0 && row.gst_collected_aud > 0
          ? Math.min(
              row.gst_collected_aud,
              roundAud(
                row.refunded_aud * (row.gst_collected_aud / row.gross_inc_gst_aud)
              )
            )
          : 0;
      return {
        ...row,
        net_gst_payable_aud: roundAud(
          Math.max(0, row.gst_collected_aud - refundGstCredit)
        ),
      };
    })
    .sort((a, b) => a.period_key.localeCompare(b.period_key));

  const totals = rows.reduce(
    (acc, r) => ({
      order_count: acc.order_count + r.order_count,
      taxable_subtotal_aud: roundAud(acc.taxable_subtotal_aud + r.taxable_subtotal_aud),
      gst_collected_aud: roundAud(acc.gst_collected_aud + r.gst_collected_aud),
      gst_exempt_subtotal_aud: roundAud(
        acc.gst_exempt_subtotal_aud + r.gst_exempt_subtotal_aud
      ),
      gross_inc_gst_aud: roundAud(acc.gross_inc_gst_aud + r.gross_inc_gst_aud),
      refunded_aud: roundAud(acc.refunded_aud + r.refunded_aud),
      net_gst_payable_aud: roundAud(acc.net_gst_payable_aud + r.net_gst_payable_aud),
    }),
    {
      order_count: 0,
      taxable_subtotal_aud: 0,
      gst_collected_aud: 0,
      gst_exempt_subtotal_aud: 0,
      gross_inc_gst_aud: 0,
      refunded_aud: 0,
      net_gst_payable_aud: 0,
    }
  );

  return {
    period,
    from: params.from ?? null,
    to: params.to ?? null,
    totals,
    rows,
  };
}

export function serializeGstTaxReportCsv(report: GstTaxReportSummary): string {
  const headers = [
    "period_key",
    "period_label",
    "order_count",
    "taxable_subtotal_aud",
    "gst_collected_aud",
    "gst_exempt_subtotal_aud",
    "gross_inc_gst_aud",
    "refunded_aud",
    "net_gst_payable_aud",
  ].join(",");

  const escape = (v: unknown) => {
    const raw = v === null || v === undefined ? "" : String(v);
    const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const lines = report.rows.map((r) =>
    [
      r.period_key,
      r.period_label,
      r.order_count,
      r.taxable_subtotal_aud.toFixed(2),
      r.gst_collected_aud.toFixed(2),
      r.gst_exempt_subtotal_aud.toFixed(2),
      r.gross_inc_gst_aud.toFixed(2),
      r.refunded_aud.toFixed(2),
      r.net_gst_payable_aud.toFixed(2),
    ]
      .map(escape)
      .join(",")
  );

  return [headers, ...lines].join("\n");
}
