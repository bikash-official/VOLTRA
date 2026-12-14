import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { Badge, Container, Heading, Text } from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { sdk } from "../lib/client";

interface MePermissionsResponse {
  actor: { role: string };
  route_groups: string[];
}

interface BiSummaryResponse {
  margin_visible: boolean;
  summary: {
    total_orders: number;
    gross_revenue_inc_gst_aud: number;
    gross_profit_aud: number | null;
    gross_margin_pct: number | null;
    low_stock_count: number;
    rma_rate_pct: number;
  };
}

const CoreWaveBiSummaryWidget = () => {
  const { data: perms } = useQuery({
    queryKey: ["admin-me-permissions"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<MePermissionsResponse>("/admin/me/permissions", {
        method: "GET",
      }),
  });

  const canViewReports =
    perms?.actor?.role === "super_admin" ||
    perms?.actor?.role === "finance_manager" ||
    perms?.actor?.role === "sales_manager";

  const { data: report } = useQuery({
    queryKey: ["admin-bi-widget-summary"],
    enabled: Boolean(canViewReports),
    retry: false,
    queryFn: () =>
      sdk.client.fetch<BiSummaryResponse>("/admin/reports?period=monthly", {
        method: "GET",
      }),
  });

  if (!canViewReports || !report) {
    return null;
  }

  return (
    <Container
      className="p-0 overflow-hidden mb-4"
      data-testid="corewave-bi-summary-widget"
    >
      <div
        className="px-5 py-3 text-white flex items-center justify-between gap-4 flex-wrap"
        style={{
          background: "linear-gradient(135deg, #0F172A 0%, #111827 100%)",
        }}
      >
        <div>
          <span
            className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
            style={{ color: "#22D3EE" }}
          >
            CoreWave AU · Operations Snapshot
          </span>
          <Heading level="h2" className="text-white text-sm mt-0.5">
            Monthly Commerce &amp; Inventory Pulse
          </Heading>
        </div>

        <div className="flex items-center gap-4 flex-wrap text-xs">
          <div>
            <Text size="xsmall" style={{ color: "#94A3B8" }}>
              Revenue (Incl. GST)
            </Text>
            <div className="font-mono font-bold text-white">
              ${report.summary.gross_revenue_inc_gst_aud.toLocaleString("en-AU", { minimumFractionDigits: 2 })} AUD
            </div>
          </div>

          {report.margin_visible && (
            <div>
              <Text size="xsmall" style={{ color: "#94A3B8" }}>
                Gross Margin
              </Text>
              <div className="font-mono font-bold" style={{ color: "#34D399" }}>
                {report.summary.gross_margin_pct !== null
                  ? `${report.summary.gross_margin_pct}%`
                  : "—"}
              </div>
            </div>
          )}

          <div>
            <Text size="xsmall" style={{ color: "#94A3B8" }}>
              Low Stock
            </Text>
            <Badge color={report.summary.low_stock_count > 0 ? "orange" : "green"}>
              {report.summary.low_stock_count} SKUs
            </Badge>
          </div>

          <a
            href="/app/reports"
            className="rounded bg-cyan-500 px-3 py-1 font-semibold text-slate-950 hover:bg-cyan-400"
          >
            Open BI Reports →
          </a>
        </div>
      </div>
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "order.list.before",
  id: "corewave-bi-summary",
});

export default CoreWaveBiSummaryWidget;
