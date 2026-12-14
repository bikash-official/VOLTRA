import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ArrowDownTray, ChartBar } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Input,
  Label,
  Select,
  Table,
  Tabs,
  Text,
} from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface BucketRow {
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

interface BiReportResponse {
  generated_at: string;
  period: string;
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
  sales_by_period: BucketRow[];
  sales_by_category: BucketRow[];
  sales_by_brand: BucketRow[];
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
  low_stock: Array<{
    variant_id: string;
    sku: string;
    product_title: string;
    location_name: string;
    stocked_quantity: number;
    low_stock_threshold: number;
    deficit: number;
  }>;
  supplier_performance: Array<{
    supplier_id: string;
    supplier_name: string;
    supplier_code: string;
    lead_time_days: number;
    total_pos: number;
    received_pos: number;
    ordered_units: number;
    received_units: number;
    fill_rate_pct: number | null;
    actual_avg_lead_days: number | null;
  }>;
  rma_refund_rates: {
    total_orders: number;
    total_revenue_aud: number;
    total_rmas: number;
    completed_rmas: number;
    total_refunds: number;
    refunded_amount_aud: number;
    rma_rate_pct: number;
    refund_rate_pct: number;
    refund_ratio_of_revenue_pct: number;
  };
}

const fmtAud = (n: number | null | undefined) =>
  typeof n === "number" ? `$${n.toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—";

const AdminReportsPage = () => {
  const [period, setPeriod] = useState("monthly");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [activeTab, setActiveTab] = useState("sales_by_period");

  const qs = new URLSearchParams({ period });
  if (from) qs.set("from", from);
  if (to) qs.set("to", to);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-bi-reports", period, from, to],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<BiReportResponse>(`/admin/reports?${qs.toString()}`, {
        method: "GET",
      }),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").includes("403");

  if (isForbidden) {
    return (
      <Container className="p-8" data-testid="reports-access-denied">
        <Heading level="h1" className="text-red-700">
          Access Blocked (403 Forbidden)
        </Heading>
        <Text size="small" className="mt-2 text-ui-fg-subtle">
          Business Intelligence &amp; Financial Reporting requires finance_manager, sales_manager, or super_admin role.
        </Text>
      </Container>
    );
  }

  const csvUrl = `/admin/reports?${qs.toString()}&section=${encodeURIComponent(
    activeTab === "rma_refund_rates" ? "sales_by_period" : activeTab
  )}&format=csv`;

  const renderSalesTable = (rows: BucketRow[]) => (
    <Table>
      <Table.Header>
        <Table.Row>
          <Table.HeaderCell>Bucket</Table.HeaderCell>
          <Table.HeaderCell>Orders</Table.HeaderCell>
          <Table.HeaderCell>Units</Table.HeaderCell>
          <Table.HeaderCell>Revenue (Incl. GST)</Table.HeaderCell>
          <Table.HeaderCell>Ex-GST Base</Table.HeaderCell>
          <Table.HeaderCell>10% GST</Table.HeaderCell>
          {data?.margin_visible && (
            <>
              <Table.HeaderCell>Supplier Cost</Table.HeaderCell>
              <Table.HeaderCell>Gross Profit</Table.HeaderCell>
              <Table.HeaderCell>Margin %</Table.HeaderCell>
            </>
          )}
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.length === 0 ? (
          <Table.Row>
            <Table.Cell className="text-xs text-ui-fg-subtle">
              No matching order lines recorded in selected range.
            </Table.Cell>
          </Table.Row>
        ) : (
          rows.map((r) => (
            <Table.Row key={r.key}>
              <Table.Cell className="font-semibold text-xs">{r.key}</Table.Cell>
              <Table.Cell className="font-mono text-xs">{r.orders_count}</Table.Cell>
              <Table.Cell className="font-mono text-xs">{r.units_sold}</Table.Cell>
              <Table.Cell className="font-mono text-xs">
                {fmtAud(r.gross_revenue_inc_gst_aud)}
              </Table.Cell>
              <Table.Cell className="font-mono text-xs">
                {fmtAud(r.revenue_ex_gst_aud)}
              </Table.Cell>
              <Table.Cell className="font-mono text-xs">
                {fmtAud(r.gst_collected_aud)}
              </Table.Cell>
              {data?.margin_visible && (
                <>
                  <Table.Cell className="font-mono text-xs" data-testid="bi-supplier-cost">
                    {fmtAud(r.supplier_cost_aud)}
                  </Table.Cell>
                  <Table.Cell className="font-mono text-xs font-bold text-emerald-700" data-testid="bi-gross-profit">
                    {fmtAud(r.gross_profit_aud)}
                  </Table.Cell>
                  <Table.Cell className="font-mono text-xs font-bold">
                    {r.gross_margin_pct !== null ? `${r.gross_margin_pct}%` : "—"}
                  </Table.Cell>
                </>
              )}
            </Table.Row>
          ))
        )}
      </Table.Body>
    </Table>
  );

  return (
    <Container className="p-0 overflow-hidden" data-testid="admin-reports-page">
      <div
        className="px-6 py-5 text-white flex items-center justify-between gap-4 flex-wrap"
        style={{
          background: "linear-gradient(135deg, #0F172A 0%, #111827 100%)",
        }}
      >
        <div>
          <div
            className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: "#22D3EE" }}
          >
            CoreWave BI · Real-Time Operations &amp; Margin Intelligence
          </div>
          <Heading level="h1" className="text-white mt-1">
            Reporting &amp; BI Dashboard
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            AUD revenue, role-scoped gross margin vs supplier cost, low-stock alerts, supplier SLA, and RMA/refund ratios.
          </Text>
        </div>

        <div className="flex items-center gap-2">
          <Badge color={data?.margin_visible ? "green" : "orange"}>
            {data?.margin_visible
              ? "Cost & Margin Unlocked"
              : "Margin Hidden (Role-Scoped)"}
          </Badge>
          <a
            href={csvUrl}
            target="_blank"
            rel="noreferrer"
            data-testid="bi-export-csv"
            className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100"
          >
            <ArrowDownTray /> Export CSV
          </a>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div className="flex flex-wrap items-end gap-4 rounded-lg border border-ui-border-base p-4 bg-ui-bg-subtle">
          <div className="w-40">
            <Label htmlFor="report-granularity" size="xsmall">Granularity</Label>
            <Select value={period} onValueChange={setPeriod}>
              <Select.Trigger id="report-granularity" aria-label="Granularity">
                <Select.Value />
              </Select.Trigger>
              <Select.Content>
                <Select.Item value="daily">Daily</Select.Item>
                <Select.Item value="weekly">Weekly</Select.Item>
                <Select.Item value="monthly">Monthly</Select.Item>
                <Select.Item value="quarterly">Quarterly</Select.Item>
              </Select.Content>
            </Select>
          </div>
          <div>
            <Label htmlFor="report-from-date" size="xsmall">From Date</Label>
            <Input
              id="report-from-date"
              aria-label="From Date"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="report-to-date" size="xsmall">To Date</Label>
            <Input
              id="report-to-date"
              aria-label="To Date"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <Button
            size="small"
            variant="secondary"
            onClick={() => {
              setFrom("");
              setTo("");
            }}
          >
            Reset Range
          </Button>
        </div>

        {isLoading || !data ? (
          <div className="p-8 text-xs text-ui-fg-subtle">
            Computing live AUD analytics...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="rounded-lg border border-ui-border-base p-4">
                <Text size="xsmall" className="text-ui-fg-subtle">
                  Gross Revenue (Incl. GST)
                </Text>
                <div className="font-mono text-xl font-bold mt-1">
                  {fmtAud(data.summary.gross_revenue_inc_gst_aud)}
                </div>
                <div className="font-mono text-[11px] text-ui-fg-subtle mt-0.5">
                  {data.summary.total_orders} orders · {data.summary.total_units} units
                </div>
              </div>

              <div className="rounded-lg border border-ui-border-base p-4">
                <Text size="xsmall" className="text-ui-fg-subtle">
                  Ex-GST Revenue / GST
                </Text>
                <div className="font-mono text-xl font-bold mt-1">
                  {fmtAud(data.summary.revenue_ex_gst_aud)}
                </div>
                <div className="font-mono text-[11px] text-ui-fg-subtle mt-0.5">
                  GST: {fmtAud(data.summary.gst_collected_aud)}
                </div>
              </div>

              {data.margin_visible ? (
                <div
                  className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-4"
                  data-testid="bi-margin-kpi-card"
                >
                  <Text size="xsmall" className="text-emerald-900">
                    Gross Margin (Ex-GST vs Cost)
                  </Text>
                  <div className="font-mono text-xl font-bold text-emerald-800 mt-1">
                    {data.summary.gross_margin_pct !== null
                      ? `${data.summary.gross_margin_pct}%`
                      : "—"}
                  </div>
                  <div className="font-mono text-[11px] text-emerald-700 mt-0.5">
                    Profit: {fmtAud(data.summary.gross_profit_aud)}
                  </div>
                </div>
              ) : (
                <div
                  className="rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4"
                  data-testid="bi-margin-redacted-card"
                >
                  <Text size="xsmall" className="text-ui-fg-subtle">
                    Gross Margin
                  </Text>
                  <div className="font-mono text-sm font-semibold mt-2 text-ui-fg-subtle">
                    Restricted (Super Admin Only)
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-ui-border-base p-4">
                <Text size="xsmall" className="text-ui-fg-subtle">
                  Low-Stock Alerts
                </Text>
                <div className="font-mono text-xl font-bold text-amber-700 mt-1">
                  {data.summary.low_stock_count}
                </div>
                <div className="font-mono text-[11px] text-ui-fg-subtle mt-0.5">
                  Below warehouse threshold
                </div>
              </div>

              <div className="rounded-lg border border-ui-border-base p-4">
                <Text size="xsmall" className="text-ui-fg-subtle">
                  RMA / Refund Rate
                </Text>
                <div className="font-mono text-xl font-bold mt-1">
                  {data.summary.rma_rate_pct}% / {data.summary.refund_rate_pct}%
                </div>
                <div className="font-mono text-[11px] text-red-700 mt-0.5">
                  Refunded: {fmtAud(data.summary.refunded_amount_aud)}
                </div>
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <Tabs.List>
                <Tabs.Trigger value="sales_by_period">By Period</Tabs.Trigger>
                <Tabs.Trigger value="sales_by_category">By Category</Tabs.Trigger>
                <Tabs.Trigger value="sales_by_brand">By Brand</Tabs.Trigger>
                <Tabs.Trigger value="best_sellers">Best Sellers</Tabs.Trigger>
                <Tabs.Trigger value="low_stock">Low Stock</Tabs.Trigger>
                <Tabs.Trigger value="supplier_performance">Suppliers</Tabs.Trigger>
                <Tabs.Trigger value="rma_refund_rates">RMA &amp; Refunds</Tabs.Trigger>
              </Tabs.List>

              <Tabs.Content value="sales_by_period" className="pt-4">
                {renderSalesTable(data.sales_by_period)}
              </Tabs.Content>
              <Tabs.Content value="sales_by_category" className="pt-4">
                {renderSalesTable(data.sales_by_category)}
              </Tabs.Content>
              <Tabs.Content value="sales_by_brand" className="pt-4">
                {renderSalesTable(data.sales_by_brand)}
              </Tabs.Content>

              <Tabs.Content value="best_sellers" className="pt-4">
                <Table>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell>SKU</Table.HeaderCell>
                      <Table.HeaderCell>Product</Table.HeaderCell>
                      <Table.HeaderCell>Brand</Table.HeaderCell>
                      <Table.HeaderCell>Units</Table.HeaderCell>
                      <Table.HeaderCell>Revenue (Incl. GST)</Table.HeaderCell>
                      {data.margin_visible && (
                        <>
                          <Table.HeaderCell>Supplier Cost</Table.HeaderCell>
                          <Table.HeaderCell>Margin %</Table.HeaderCell>
                        </>
                      )}
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {data.best_sellers.map((item) => (
                      <Table.Row key={item.variant_id}>
                        <Table.Cell className="font-mono text-xs">{item.sku}</Table.Cell>
                        <Table.Cell className="text-xs font-semibold">{item.title}</Table.Cell>
                        <Table.Cell className="text-xs">{item.brand}</Table.Cell>
                        <Table.Cell className="font-mono text-xs">{item.units_sold}</Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {fmtAud(item.revenue_inc_gst_aud)}
                        </Table.Cell>
                        {data.margin_visible && (
                          <>
                            <Table.Cell className="font-mono text-xs">
                              {fmtAud(item.supplier_cost_aud)}
                            </Table.Cell>
                            <Table.Cell className="font-mono text-xs font-bold">
                              {item.gross_margin_pct !== null ? `${item.gross_margin_pct}%` : "—"}
                            </Table.Cell>
                          </>
                        )}
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table>
              </Tabs.Content>

              <Tabs.Content value="low_stock" className="pt-4">
                <Table>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell>SKU</Table.HeaderCell>
                      <Table.HeaderCell>Product</Table.HeaderCell>
                      <Table.HeaderCell>Location</Table.HeaderCell>
                      <Table.HeaderCell>On Hand</Table.HeaderCell>
                      <Table.HeaderCell>Threshold</Table.HeaderCell>
                      <Table.HeaderCell>Deficit</Table.HeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {data.low_stock.map((row, idx) => (
                      <Table.Row key={`${row.variant_id}-${idx}`}>
                        <Table.Cell className="font-mono text-xs">{row.sku}</Table.Cell>
                        <Table.Cell className="text-xs">{row.product_title}</Table.Cell>
                        <Table.Cell className="text-xs">{row.location_name}</Table.Cell>
                        <Table.Cell className="font-mono text-xs text-red-700 font-bold">
                          {row.stocked_quantity}
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {row.low_stock_threshold}
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">-{row.deficit}</Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table>
              </Tabs.Content>

              <Tabs.Content value="supplier_performance" className="pt-4">
                <Table>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell>Code</Table.HeaderCell>
                      <Table.HeaderCell>Supplier</Table.HeaderCell>
                      <Table.HeaderCell>Configured Lead</Table.HeaderCell>
                      <Table.HeaderCell>POs (Received/Total)</Table.HeaderCell>
                      <Table.HeaderCell>Fill Rate</Table.HeaderCell>
                      <Table.HeaderCell>Actual Avg Lead</Table.HeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {data.supplier_performance.map((s) => (
                      <Table.Row key={s.supplier_id}>
                        <Table.Cell className="font-mono text-xs">{s.supplier_code}</Table.Cell>
                        <Table.Cell className="text-xs font-semibold">{s.supplier_name}</Table.Cell>
                        <Table.Cell className="font-mono text-xs">{s.lead_time_days}d</Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {s.received_pos} / {s.total_pos}
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {s.fill_rate_pct !== null ? `${s.fill_rate_pct}%` : "—"}
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {s.actual_avg_lead_days !== null ? `${s.actual_avg_lead_days}d` : "—"}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table>
              </Tabs.Content>

              <Tabs.Content value="rma_refund_rates" className="pt-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="rounded border border-ui-border-base p-4">
                    <Text size="xsmall" className="text-ui-fg-subtle">Total RMAs</Text>
                    <div className="font-mono text-lg font-bold mt-1">
                      {data.rma_refund_rates.total_rmas} ({data.rma_refund_rates.completed_rmas} completed)
                    </div>
                  </div>
                  <div className="rounded border border-ui-border-base p-4">
                    <Text size="xsmall" className="text-ui-fg-subtle">RMA Rate (% Orders)</Text>
                    <div className="font-mono text-lg font-bold mt-1">
                      {data.rma_refund_rates.rma_rate_pct}%
                    </div>
                  </div>
                  <div className="rounded border border-ui-border-base p-4">
                    <Text size="xsmall" className="text-ui-fg-subtle">Refunded AUD</Text>
                    <div className="font-mono text-lg font-bold text-red-700 mt-1">
                      {fmtAud(data.rma_refund_rates.refunded_amount_aud)}
                    </div>
                  </div>
                  <div className="rounded border border-ui-border-base p-4">
                    <Text size="xsmall" className="text-ui-fg-subtle">Refund % of Revenue</Text>
                    <div className="font-mono text-lg font-bold mt-1">
                      {data.rma_refund_rates.refund_ratio_of_revenue_pct}%
                    </div>
                  </div>
                </div>
              </Tabs.Content>
            </Tabs>
          </>
        )}
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "Reports & BI",
  icon: ChartBar,
});

export default AdminReportsPage;
