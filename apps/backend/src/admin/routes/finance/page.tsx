import { defineRouteConfig } from "@medusajs/admin-sdk";
import { CurrencyDollar } from "@medusajs/icons";
import { Badge, Container, Heading, Table, Text } from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { sdk } from "../../lib/client";

interface FinanceSummaryResponse {
  currency_code: string;
  order_count: number;
  canceled_count: number;
  pending_payment_count: number;
  captured_payment_count: number;
  refund_count?: number;
  gross_captured_revenue_aud?: number | null;
  captured_revenue_aud: number | null;
  net_captured_revenue_aud: number | null;
  authorized_unpaid_aud: number;
  refunded_total_aud: number;
  gst_collected_aud: number | null;
  gst_10_taxable_subtotal_aud: number | null;
  gst_exempt_subtotal_aud: number | null;
  recent_orders: Array<{
    id: string;
    display_id: number;
    status: string;
    currency_code: string;
    total: number;
    tax_total: number;
    captured_amount: number;
    payment_status: string;
    created_at: string;
  }>;
}

const formatAudOrDash = (amount: number | null | undefined): string => {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return "—";
  }
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
  }).format(amount);
};

const FinanceAdminPage = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-finance-overview"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<FinanceSummaryResponse>("/admin/finance", {
        method: "GET",
      }),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "")
      .toLowerCase()
      .includes("forbidden");

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="finance-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Blocked (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Finance &amp; GST ledgers require <code>finance_manager</code> or{" "}
          <code>super_admin</code> role privileges.
        </Text>
      </Container>
    );
  }

  return (
    <Container className="flex flex-col p-0 overflow-hidden">
      <div
        className="p-6 text-white flex items-center justify-between gap-4 flex-wrap border-b"
        style={{
          background:
            "linear-gradient(135deg, #0F172A 0%, #111827 60%, #1E293B 100%)",
          borderColor: "rgba(6, 182, 212, 0.3)",
        }}
      >
        <div>
          <p
            className="font-mono text-[11px] uppercase tracking-[0.16em] font-semibold mb-1"
            style={{ color: "#22D3EE" }}
          >
            CoreWave Finance · Australia (AUD / 10% GST vs GST-Exempt)
          </p>
          <Heading className="font-sans font-bold text-white h1-core">
            Finance &amp; GST Ledger
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            Derived strictly from <code>payment.captured</code> records and
            order tax lines. Unrecorded metrics display &ldquo;—&rdquo;.
          </Text>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge color="blue" className="font-mono">
            {data ? `${data.captured_payment_count} Captures` : "AUD Incl. GST"}
          </Badge>
          <a
            href="/app/finance/tax-report"
            className="inline-flex items-center rounded-md bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors"
            data-testid="open-tax-report-link"
          >
            GST Tax Report →
          </a>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {isLoading || !data ? (
          <div className="text-sm text-ui-fg-subtle">
            Loading finance ledger...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="rounded-lg border border-ui-border-base p-4">
                <Text size="xsmall" className="text-ui-fg-subtle">
                  Net Captured Revenue
                </Text>
                <div
                  className="mt-1 font-mono text-lg font-bold tabular-nums"
                  data-testid="finance-captured-revenue"
                >
                  {formatAudOrDash(data.captured_revenue_aud)}
                </div>
                {data.gross_captured_revenue_aud !== null &&
                  data.gross_captured_revenue_aud !== undefined &&
                  data.refunded_total_aud > 0 && (
                    <Text size="xsmall" className="mt-1 font-mono text-ui-fg-subtle">
                      Gross {formatAudOrDash(data.gross_captured_revenue_aud)}
                    </Text>
                  )}
              </div>
              <div className="rounded-lg border border-ui-border-base p-4">
                <Text size="xsmall" className="text-ui-fg-subtle">
                  Authorised / Awaiting Capture
                </Text>
                <div className="mt-1 font-mono text-lg font-bold tabular-nums">
                  {formatAudOrDash(data.authorized_unpaid_aud)}
                </div>
              </div>
              <div className="rounded-lg border border-ui-border-base p-4">
                <Text size="xsmall" className="text-ui-fg-subtle">
                  10% GST Collected
                </Text>
                <div
                  className="mt-1 font-mono text-lg font-bold tabular-nums"
                  data-testid="finance-gst-collected"
                >
                  {formatAudOrDash(data.gst_collected_aud)}
                </div>
              </div>
              <div className="rounded-lg border border-ui-border-base p-4">
                <Text size="xsmall" className="text-ui-fg-subtle">
                  10% GST Taxable Base
                </Text>
                <div className="mt-1 font-mono text-lg font-bold tabular-nums">
                  {formatAudOrDash(data.gst_10_taxable_subtotal_aud)}
                </div>
              </div>
              <div className="rounded-lg border border-ui-border-base p-4">
                <Text size="xsmall" className="text-ui-fg-subtle">
                  GST-Exempt Subtotal
                </Text>
                <div
                  className="mt-1 font-mono text-lg font-bold tabular-nums"
                  data-testid="finance-gst-exempt"
                >
                  {formatAudOrDash(data.gst_exempt_subtotal_aud)}
                </div>
              </div>
              <div className="rounded-lg border border-ui-border-base p-4">
                <Text size="xsmall" className="text-ui-fg-subtle">
                  Refunds Issued (Deduction)
                </Text>
                <div
                  className="mt-1 font-mono text-lg font-bold tabular-nums text-red-600"
                  data-testid="finance-refunds-deduction"
                >
                  {data.refunded_total_aud > 0
                    ? `-${formatAudOrDash(data.refunded_total_aud)}`
                    : formatAudOrDash(data.refunded_total_aud)}
                </div>
                <Text size="xsmall" className="mt-1 text-ui-fg-subtle">
                  Deducted from captured AUD
                </Text>
              </div>
            </div>

            <div className="rounded-lg border border-ui-border-base overflow-x-auto">
              <Table>
                <Table.Header>
                  <Table.Row>
                    <Table.HeaderCell>Order #</Table.HeaderCell>
                    <Table.HeaderCell>Status</Table.HeaderCell>
                    <Table.HeaderCell>Payment</Table.HeaderCell>
                    <Table.HeaderCell>Total (AUD)</Table.HeaderCell>
                    <Table.HeaderCell>Captured</Table.HeaderCell>
                    <Table.HeaderCell>GST Lines</Table.HeaderCell>
                    <Table.HeaderCell>Placed</Table.HeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {data.recent_orders.map((order) => (
                    <Table.Row key={order.id}>
                      <Table.Cell className="font-mono text-xs">
                        #{order.display_id}
                      </Table.Cell>
                      <Table.Cell>
                        <Badge color="grey" className="font-mono">
                          {order.status}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell>
                        <Badge
                          color={
                            order.payment_status === "captured"
                              ? "green"
                              : "orange"
                          }
                          className="font-mono"
                        >
                          {order.payment_status}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell className="font-mono tabular-nums">
                        {formatAudOrDash(order.total)}
                      </Table.Cell>
                      <Table.Cell className="font-mono tabular-nums">
                        {order.captured_amount > 0
                          ? formatAudOrDash(order.captured_amount)
                          : "—"}
                      </Table.Cell>
                      <Table.Cell className="font-mono tabular-nums">
                        {formatAudOrDash(order.tax_total)}
                      </Table.Cell>
                      <Table.Cell className="font-mono text-xs">
                        {new Date(order.created_at).toLocaleString("en-AU")}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table>
            </div>
          </>
        )}
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "Finance & GST",
  icon: CurrencyDollar,
});

export default FinanceAdminPage;
