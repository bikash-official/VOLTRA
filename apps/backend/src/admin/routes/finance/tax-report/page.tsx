import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ChartBar } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Input,
  Table,
  Text,
} from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../../lib/client";

interface TaxReportResponse {
  period: "daily" | "weekly" | "monthly" | "quarterly";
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
  rows: Array<{
    period_key: string;
    period_label: string;
    order_count: number;
    taxable_subtotal_aud: number;
    gst_collected_aud: number;
    gst_exempt_subtotal_aud: number;
    gross_inc_gst_aud: number;
    refunded_aud: number;
    net_gst_payable_aud: number;
  }>;
}

const formatAud = (n: number) =>
  new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(
    Number(n || 0)
  );

const TaxReportAdminPage = () => {
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly" | "quarterly">(
    "monthly"
  );
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const queryParams = new URLSearchParams({ period });
  if (fromDate) queryParams.set("from", fromDate);
  if (toDate) queryParams.set("to", toDate);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-gst-tax-report", period, fromDate, toDate],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<TaxReportResponse>(
        `/admin/finance/tax-report?${queryParams.toString()}`,
        { method: "GET" }
      ),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").toLowerCase().includes("forbidden");

  const handleExportCsv = async () => {
    const csvParams = new URLSearchParams(queryParams);
    csvParams.set("format", "csv");
    const res = await fetch(`/admin/finance/tax-report?${csvParams.toString()}`, {
      credentials: "include",
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `corewave-gst-report-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="tax-report-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          GST Tax Reports require <code>finance_manager</code> or{" "}
          <code>super_admin</code> privileges.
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
            CoreWave Finance · ATO BAS Preparation
          </p>
          <Heading className="font-sans font-bold text-white h1-core">
            Australian GST Tax Report
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            10% GST collected vs GST-Exempt breakdown across item &amp; shipping tax lines, net of refunds.
          </Text>
        </div>
        <Button size="small" variant="secondary" onClick={handleExportCsv}>
          Export CSV
        </Button>
      </div>

      <div className="p-6 space-y-6">
        <div className="flex items-end gap-3 flex-wrap rounded-lg border border-ui-border-base p-4">
          <div>
            <Text size="xsmall" className="mb-1">
              Period Granularity
            </Text>
            <select
              aria-label="Period granularity"
              className="rounded border border-ui-border-base bg-ui-bg-field px-2 py-1.5 text-xs"
              value={period}
              onChange={(e) => setPeriod(e.target.value as any)}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
            </select>
          </div>
          <div>
            <Text size="xsmall" className="mb-1">
              From Date
            </Text>
            <Input
              size="small"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div>
            <Text size="xsmall" className="mb-1">
              To Date
            </Text>
            <Input
              size="small"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <Button
            size="small"
            variant="secondary"
            onClick={() => {
              setFromDate("");
              setToDate("");
            }}
          >
            Reset Range
          </Button>
        </div>

        {data && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="rounded-lg border border-ui-border-base p-4">
              <Text size="xsmall" className="text-ui-fg-subtle">
                Taxable Subtotal (Ex GST)
              </Text>
              <div className="mt-1 font-mono text-base font-bold">
                {formatAud(data.totals.taxable_subtotal_aud)}
              </div>
            </div>
            <div className="rounded-lg border border-ui-border-base p-4">
              <Text size="xsmall" className="text-ui-fg-subtle">
                10% GST Collected
              </Text>
              <div className="mt-1 font-mono text-base font-bold">
                {formatAud(data.totals.gst_collected_aud)}
              </div>
            </div>
            <div className="rounded-lg border border-ui-border-base p-4">
              <Text size="xsmall" className="text-ui-fg-subtle">
                GST-Exempt Subtotal
              </Text>
              <div className="mt-1 font-mono text-base font-bold">
                {formatAud(data.totals.gst_exempt_subtotal_aud)}
              </div>
            </div>
            <div className="rounded-lg border border-ui-border-base p-4">
              <Text size="xsmall" className="text-ui-fg-subtle">
                Refunds in Period
              </Text>
              <div className="mt-1 font-mono text-base font-bold text-red-600">
                -{formatAud(data.totals.refunded_aud)}
              </div>
            </div>
            <div className="rounded-lg border border-ui-border-base p-4">
              <Text size="xsmall" className="text-ui-fg-subtle">
                Net GST Payable
              </Text>
              <div className="mt-1 font-mono text-base font-bold text-emerald-700">
                {formatAud(data.totals.net_gst_payable_aud)}
              </div>
            </div>
          </div>
        )}

        <div className="rounded-lg border border-ui-border-base overflow-x-auto">
          {isLoading ? (
            <div className="p-6 text-xs text-ui-fg-subtle">Computing GST report...</div>
          ) : (data?.rows ?? []).length === 0 ? (
            <div className="p-6 text-center text-xs text-ui-fg-subtle">
              No order tax lines in selected period.
            </div>
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Period</Table.HeaderCell>
                  <Table.HeaderCell>Orders</Table.HeaderCell>
                  <Table.HeaderCell>Taxable Base</Table.HeaderCell>
                  <Table.HeaderCell>GST Collected</Table.HeaderCell>
                  <Table.HeaderCell>GST-Exempt</Table.HeaderCell>
                  <Table.HeaderCell>Refunds</Table.HeaderCell>
                  <Table.HeaderCell>Net GST Payable</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {(data?.rows ?? []).map((row) => (
                  <Table.Row key={row.period_key}>
                    <Table.Cell className="font-mono text-xs font-semibold">
                      {row.period_label}
                    </Table.Cell>
                    <Table.Cell>
                      <Badge color="grey" className="font-mono text-[10px]">
                        {row.order_count}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">
                      {formatAud(row.taxable_subtotal_aud)}
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs font-semibold">
                      {formatAud(row.gst_collected_aud)}
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">
                      {formatAud(row.gst_exempt_subtotal_aud)}
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs text-red-600">
                      -{formatAud(row.refunded_aud)}
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs font-bold text-emerald-700">
                      {formatAud(row.net_gst_payable_aud)}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          )}
        </div>
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "GST Tax Report",
  icon: ChartBar,
});

export default TaxReportAdminPage;
