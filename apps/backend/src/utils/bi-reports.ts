export type BiPeriodGranularity = "daily" | "weekly" | "monthly" | "quarterly";

export interface BiOrderLineInput {
  order_id: string;
  created_at: string | Date;
  currency_code?: string;
  product_id?: string | null;
  variant_id?: string | null;
  sku?: string | null;
  title?: string | null;
  category_handle?: string | null;
  category_name?: string | null;
  brand_name?: string | null;
  quantity: number;
  line_total_aud: number;
  line_tax_aud: number;
  is_gst_exempt: boolean;
  unit_supplier_cost_aud?: number | null;
}

export interface BiSupplierPerfInput {
  supplier_id: string;
  supplier_name: string;
  supplier_code: string;
  lead_time_days: number;
  total_pos: number;
  received_pos: number;
  ordered_units: number;
  received_units: number;
  actual_avg_lead_days: number | null;
}

export interface BiLowStockInput {
  variant_id: string;
  sku: string;
  product_title: string;
  location_name: string;
  stocked_quantity: number;
  low_stock_threshold: number;
}

export interface BiRmaRefundSummaryInput {
  total_orders: number;
  total_revenue_aud: number;
  total_rmas: number;
  completed_rmas: number;
  total_refunds: number;
  refunded_amount_aud: number;
}

export interface SalesBucketRow {
  key: string;
  orders_count: number;
  units_sold: number;
  gross_revenue_inc_gst_aud: number;
  revenue_ex_gst_aud: number;
  gst_collected_aud: number;
  gst_exempt_revenue_aud: number;
  supplier_cost_aud: number | null;
  gross_profit_aud: number | null;
  gross_margin_pct: number | null;
}

export interface FullBiReport {
  generated_at: string;
  period: BiPeriodGranularity;
  from: string | null;
  to: string | null;
  margin_visible: boolean;
  summary: {
    total_orders: number;
    total_units: number;
    gross_revenue_inc_gst_aud: number;
    revenue_ex_gst_aud: number;
    gst_collected_aud: number;
    gst_exempt_revenue_aud: number;
    supplier_cost_aud: number | null;
    gross_profit_aud: number | null;
    gross_margin_pct: number | null;
    low_stock_count: number;
    rma_rate_pct: number;
    refund_rate_pct: number;
    refunded_amount_aud: number;
  };
  sales_by_period: SalesBucketRow[];
  sales_by_category: SalesBucketRow[];
  sales_by_brand: SalesBucketRow[];
  best_sellers: Array<{
    variant_id: string;
    sku: string;
    title: string;
    brand: string;
    units_sold: number;
    revenue_inc_gst_aud: number;
    revenue_ex_gst_aud: number;
    supplier_cost_aud: number | null;
    gross_profit_aud: number | null;
    gross_margin_pct: number | null;
  }>;
  low_stock: Array<BiLowStockInput & { deficit: number }>;
  supplier_performance: Array<
    BiSupplierPerfInput & {
      fill_rate_pct: number | null;
    }
  >;
  rma_refund_rates: BiRmaRefundSummaryInput & {
    rma_rate_pct: number;
    refund_rate_pct: number;
    refund_ratio_of_revenue_pct: number;
  };
}

const r2 = (n: number): number => Math.round(n * 100) / 100;

export function toBiPeriodKey(
  rawDate: string | Date,
  granularity: BiPeriodGranularity
): string {
  const d = rawDate instanceof Date ? rawDate : new Date(rawDate);
  if (Number.isNaN(d.getTime())) return "unknown";
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const mm = String(m).padStart(2, "0");
  const dd = String(day).padStart(2, "0");

  if (granularity === "daily") {
    return `${y}-${mm}-${dd}`;
  }
  if (granularity === "weekly") {
    const tmp = new Date(Date.UTC(y, m - 1, day));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
  }
  if (granularity === "quarterly") {
    const q = Math.floor((m - 1) / 3) + 1;
    return `${y}-Q${q}`;
  }
  return `${y}-${mm}`;
}

export function canRoleViewMargin(role: string | null | undefined): boolean {
  const r = String(role || "").trim().toLowerCase();
  return r === "super_admin" || r === "admin";
}

function aggregateSalesBuckets(
  lines: BiOrderLineInput[],
  keyFn: (line: BiOrderLineInput) => string
): SalesBucketRow[] {
  const map = new Map<
    string,
    {
      orders: Set<string>;
      units: number;
      incGst: number;
      exGst: number;
      gst: number;
      exempt: number;
      costedExGst: number;
      supplierCost: number;
      hasCost: boolean;
    }
  >();

  for (const line of lines) {
    const key = keyFn(line) || "Uncategorized";
    const cur = map.get(key) ?? {
      orders: new Set<string>(),
      units: 0,
      incGst: 0,
      exGst: 0,
      gst: 0,
      exempt: 0,
      costedExGst: 0,
      supplierCost: 0,
      hasCost: false,
    };

    cur.orders.add(line.order_id);
    const qty = Math.max(0, Number(line.quantity || 0));
    const incGst = Number(line.line_total_aud || 0);
    const gst = line.is_gst_exempt ? 0 : Math.max(0, Number(line.line_tax_aud || 0));
    const exGst = r2(Math.max(0, incGst - gst));

    cur.units += qty;
    cur.incGst += incGst;
    cur.exGst += exGst;
    cur.gst += gst;
    if (line.is_gst_exempt) {
      cur.exempt += exGst;
    }

    if (
      typeof line.unit_supplier_cost_aud === "number" &&
      Number.isFinite(line.unit_supplier_cost_aud) &&
      line.unit_supplier_cost_aud >= 0
    ) {
      cur.hasCost = true;
      cur.costedExGst += exGst;
      cur.supplierCost += Number(line.unit_supplier_cost_aud) * qty;
    }

    map.set(key, cur);
  }

  return Array.from(map.entries())
    .map(([key, v]) => {
      const costAud = v.hasCost ? r2(v.supplierCost) : null;
      const profitAud = v.hasCost ? r2(v.costedExGst - v.supplierCost) : null;
      const marginPct =
        v.hasCost && v.costedExGst > 0
          ? Math.round(((v.costedExGst - v.supplierCost) / v.costedExGst) * 1000) / 10
          : null;
      return {
        key,
        orders_count: v.orders.size,
        units_sold: v.units,
        gross_revenue_inc_gst_aud: r2(v.incGst),
        revenue_ex_gst_aud: r2(v.exGst),
        gst_collected_aud: r2(v.gst),
        gst_exempt_revenue_aud: r2(v.exempt),
        supplier_cost_aud: costAud,
        gross_profit_aud: profitAud,
        gross_margin_pct: marginPct,
      };
    })
    .sort((a, b) => b.gross_revenue_inc_gst_aud - a.gross_revenue_inc_gst_aud);
}

export function buildBiReport(params: {
  lines: BiOrderLineInput[];
  lowStock: BiLowStockInput[];
  suppliers: BiSupplierPerfInput[];
  rmaRefund: BiRmaRefundSummaryInput;
  period: BiPeriodGranularity;
  from?: string | null;
  to?: string | null;
  role?: string | null;
}): FullBiReport {
  const fromDate = params.from ? new Date(params.from) : null;
  const toDate = params.to ? new Date(params.to) : null;

  const filteredLines = params.lines.filter((l) => {
    const dt = new Date(l.created_at);
    if (Number.isNaN(dt.getTime())) return false;
    if (fromDate && !Number.isNaN(fromDate.getTime()) && dt < fromDate) return false;
    if (toDate && !Number.isNaN(toDate.getTime()) && dt > toDate) return false;
    return true;
  });

  const periodBuckets = aggregateSalesBuckets(filteredLines, (l) =>
    toBiPeriodKey(l.created_at, params.period)
  ).sort((a, b) => a.key.localeCompare(b.key));
  const categoryBuckets = aggregateSalesBuckets(
    filteredLines,
    (l) => l.category_name || l.category_handle || "Uncategorized"
  );
  const brandBuckets = aggregateSalesBuckets(
    filteredLines,
    (l) => l.brand_name || "Unbranded"
  );

  // Best sellers
  const byVariant = new Map<
    string,
    {
      variant_id: string;
      sku: string;
      title: string;
      brand: string;
      units: number;
      incGst: number;
      exGst: number;
      costedExGst: number;
      supplierCost: number;
      hasCost: boolean;
    }
  >();

  for (const l of filteredLines) {
    const vid = l.variant_id || l.product_id || l.sku || l.title || "unknown";
    const cur = byVariant.get(vid) ?? {
      variant_id: vid,
      sku: l.sku || "—",
      title: l.title || "Hardware Item",
      brand: l.brand_name || "CoreWave",
      units: 0,
      incGst: 0,
      exGst: 0,
      costedExGst: 0,
      supplierCost: 0,
      hasCost: false,
    };
    const qty = Math.max(0, Number(l.quantity || 0));
    const incGst = Number(l.line_total_aud || 0);
    const gst = l.is_gst_exempt ? 0 : Math.max(0, Number(l.line_tax_aud || 0));
    const exGst = r2(Math.max(0, incGst - gst));
    cur.units += qty;
    cur.incGst += incGst;
    cur.exGst += exGst;
    if (
      typeof l.unit_supplier_cost_aud === "number" &&
      Number.isFinite(l.unit_supplier_cost_aud) &&
      l.unit_supplier_cost_aud >= 0
    ) {
      cur.hasCost = true;
      cur.costedExGst += exGst;
      cur.supplierCost += Number(l.unit_supplier_cost_aud) * qty;
    }
    byVariant.set(vid, cur);
  }

  const bestSellers = Array.from(byVariant.values())
    .sort((a, b) => b.units - a.units || b.incGst - a.incGst)
    .map((v) => ({
      variant_id: v.variant_id,
      sku: v.sku,
      title: v.title,
      brand: v.brand,
      units_sold: v.units,
      revenue_inc_gst_aud: r2(v.incGst),
      revenue_ex_gst_aud: r2(v.exGst),
      supplier_cost_aud: v.hasCost ? r2(v.supplierCost) : null,
      gross_profit_aud: v.hasCost ? r2(v.costedExGst - v.supplierCost) : null,
      gross_margin_pct:
        v.hasCost && v.costedExGst > 0
          ? Math.round(((v.costedExGst - v.supplierCost) / v.costedExGst) * 1000) / 10
          : null,
    }));

  const uniqueOrders = new Set(filteredLines.map((l) => l.order_id));
  const totalIncGst = r2(filteredLines.reduce((s, l) => s + l.line_total_aud, 0));
  const totalGst = r2(
    filteredLines.reduce((s, l) => s + (l.is_gst_exempt ? 0 : l.line_tax_aud), 0)
  );
  const totalExGst = r2(Math.max(0, totalIncGst - totalGst));
  const totalExempt = r2(
    filteredLines.reduce(
      (s, l) => s + (l.is_gst_exempt ? l.line_total_aud : 0),
      0
    )
  );
  const totalUnits = filteredLines.reduce((s, l) => s + l.quantity, 0);

  let anyCost = false;
  let costedExGstSum = 0;
  let totalCostSum = 0;
  for (const l of filteredLines) {
    if (
      typeof l.unit_supplier_cost_aud === "number" &&
      Number.isFinite(l.unit_supplier_cost_aud) &&
      l.unit_supplier_cost_aud >= 0
    ) {
      anyCost = true;
      const gst = l.is_gst_exempt ? 0 : Math.max(0, Number(l.line_tax_aud || 0));
      costedExGstSum += Math.max(0, l.line_total_aud - gst);
      totalCostSum += Number(l.unit_supplier_cost_aud) * l.quantity;
    }
  }

  const totalOrdersCount = Math.max(params.rmaRefund.total_orders, uniqueOrders.size);
  const rmaRatePct =
    totalOrdersCount > 0
      ? Math.round((params.rmaRefund.total_rmas / totalOrdersCount) * 1000) / 10
      : 0;
  const refundRatePct =
    totalOrdersCount > 0
      ? Math.round((params.rmaRefund.total_refunds / totalOrdersCount) * 1000) / 10
      : 0;
  const refundRatioPct =
    params.rmaRefund.total_revenue_aud > 0
      ? Math.round(
          (params.rmaRefund.refunded_amount_aud / params.rmaRefund.total_revenue_aud) *
            1000
        ) / 10
      : 0;

  const rawReport: FullBiReport = {
    generated_at: new Date().toISOString(),
    period: params.period,
    from: params.from ?? null,
    to: params.to ?? null,
    margin_visible: true,
    summary: {
      total_orders: uniqueOrders.size,
      total_units: totalUnits,
      gross_revenue_inc_gst_aud: totalIncGst,
      revenue_ex_gst_aud: totalExGst,
      gst_collected_aud: totalGst,
      gst_exempt_revenue_aud: totalExempt,
      supplier_cost_aud: anyCost ? r2(totalCostSum) : null,
      gross_profit_aud: anyCost ? r2(costedExGstSum - totalCostSum) : null,
      gross_margin_pct:
        anyCost && costedExGstSum > 0
          ? Math.round(((costedExGstSum - totalCostSum) / costedExGstSum) * 1000) / 10
          : null,
      low_stock_count: params.lowStock.length,
      rma_rate_pct: rmaRatePct,
      refund_rate_pct: refundRatePct,
      refunded_amount_aud: r2(params.rmaRefund.refunded_amount_aud),
    },
    sales_by_period: periodBuckets,
    sales_by_category: categoryBuckets,
    sales_by_brand: brandBuckets,
    best_sellers: bestSellers,
    low_stock: params.lowStock
      .map((item) => ({
        ...item,
        deficit: Math.max(0, item.low_stock_threshold - item.stocked_quantity),
      }))
      .sort((a, b) => b.deficit - a.deficit),
    supplier_performance: params.suppliers.map((sup) => ({
      ...sup,
      fill_rate_pct:
        sup.ordered_units > 0
          ? Math.round((sup.received_units / sup.ordered_units) * 1000) / 10
          : null,
    })),
    rma_refund_rates: {
      ...params.rmaRefund,
      rma_rate_pct: rmaRatePct,
      refund_rate_pct: refundRatePct,
      refund_ratio_of_revenue_pct: refundRatioPct,
    },
  };

  return redactBiReportMarginForRole(rawReport, params.role);
}

export function redactBiReportMarginForRole(
  report: FullBiReport,
  role: string | null | undefined
): FullBiReport {
  if (canRoleViewMargin(role)) {
    return { ...report, margin_visible: true };
  }

  const stripBucket = (row: SalesBucketRow): SalesBucketRow => ({
    ...row,
    supplier_cost_aud: null,
    gross_profit_aud: null,
    gross_margin_pct: null,
  });

  return {
    ...report,
    margin_visible: false,
    summary: {
      ...report.summary,
      supplier_cost_aud: null,
      gross_profit_aud: null,
      gross_margin_pct: null,
    },
    sales_by_period: report.sales_by_period.map(stripBucket),
    sales_by_category: report.sales_by_category.map(stripBucket),
    sales_by_brand: report.sales_by_brand.map(stripBucket),
    best_sellers: report.best_sellers.map((item) => ({
      ...item,
      supplier_cost_aud: null,
      gross_profit_aud: null,
      gross_margin_pct: null,
    })),
  };
}

export function serializeBiReportCsv(
  report: FullBiReport,
  section:
    | "sales_by_period"
    | "sales_by_category"
    | "sales_by_brand"
    | "best_sellers"
    | "low_stock"
    | "supplier_performance" = "sales_by_period"
): string {
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  if (
    section === "sales_by_period" ||
    section === "sales_by_category" ||
    section === "sales_by_brand"
  ) {
    const baseHeaders = [
      "bucket",
      "orders_count",
      "units_sold",
      "gross_revenue_inc_gst_aud",
      "revenue_ex_gst_aud",
      "gst_collected_aud",
      "gst_exempt_revenue_aud",
    ];
    const headers = report.margin_visible
      ? [...baseHeaders, "supplier_cost_aud", "gross_profit_aud", "gross_margin_pct"]
      : baseHeaders;
    const rows = report[section].map((row) => {
      const cells: unknown[] = [
        row.key,
        row.orders_count,
        row.units_sold,
        row.gross_revenue_inc_gst_aud.toFixed(2),
        row.revenue_ex_gst_aud.toFixed(2),
        row.gst_collected_aud.toFixed(2),
        row.gst_exempt_revenue_aud.toFixed(2),
      ];
      if (report.margin_visible) {
        cells.push(
          row.supplier_cost_aud !== null ? row.supplier_cost_aud.toFixed(2) : "",
          row.gross_profit_aud !== null ? row.gross_profit_aud.toFixed(2) : "",
          row.gross_margin_pct !== null ? String(row.gross_margin_pct) : ""
        );
      }
      return cells.map(esc).join(",");
    });
    return [headers.join(","), ...rows].join("\n");
  }

  if (section === "best_sellers") {
    const baseHeaders = [
      "sku",
      "title",
      "brand",
      "units_sold",
      "revenue_inc_gst_aud",
      "revenue_ex_gst_aud",
    ];
    const headers = report.margin_visible
      ? [...baseHeaders, "supplier_cost_aud", "gross_profit_aud", "gross_margin_pct"]
      : baseHeaders;
    const rows = report.best_sellers.map((item) => {
      const cells: unknown[] = [
        item.sku,
        item.title,
        item.brand,
        item.units_sold,
        item.revenue_inc_gst_aud.toFixed(2),
        item.revenue_ex_gst_aud.toFixed(2),
      ];
      if (report.margin_visible) {
        cells.push(
          item.supplier_cost_aud !== null ? item.supplier_cost_aud.toFixed(2) : "",
          item.gross_profit_aud !== null ? item.gross_profit_aud.toFixed(2) : "",
          item.gross_margin_pct !== null ? String(item.gross_margin_pct) : ""
        );
      }
      return cells.map(esc).join(",");
    });
    return [headers.join(","), ...rows].join("\n");
  }

  if (section === "low_stock") {
    const headers = [
      "sku",
      "product_title",
      "location_name",
      "stocked_quantity",
      "low_stock_threshold",
      "deficit",
    ];
    const rows = report.low_stock.map((item) =>
      [
        item.sku,
        item.product_title,
        item.location_name,
        item.stocked_quantity,
        item.low_stock_threshold,
        item.deficit,
      ]
        .map(esc)
        .join(",")
    );
    return [headers.join(","), ...rows].join("\n");
  }

  const headers = [
    "supplier_code",
    "supplier_name",
    "lead_time_days",
    "total_pos",
    "received_pos",
    "ordered_units",
    "received_units",
    "fill_rate_pct",
    "actual_avg_lead_days",
  ];
  const rows = report.supplier_performance.map((s) =>
    [
      s.supplier_code,
      s.supplier_name,
      s.lead_time_days,
      s.total_pos,
      s.received_pos,
      s.ordered_units,
      s.received_units,
      s.fill_rate_pct ?? "",
      s.actual_avg_lead_days ?? "",
    ]
      .map(esc)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}
