import { defineRouteConfig } from "@medusajs/admin-sdk";
import { DocumentText } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Table,
  Text,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface InvoiceRow {
  id: string;
  invoice_number: string;
  order_id: string;
  order_display_id: number | null;
  order_email: string | null;
  status: "draft" | "issued" | "paid" | "overdue" | "cancelled";
  issued_at: string;
  due_at: string | null;
  subtotal_aud: number;
  tax_total_aud: number;
  refunded_total_aud: number;
  total_aud: number;
  line_items: Array<{
    id: string;
    title: string;
    sku: string | null;
    quantity: number;
    subtotal_aud: number;
    tax_total_aud: number;
    total_aud: number;
  }>;
  tax_breakdown: {
    taxable_subtotal_aud: number;
    gst_collected_aud: number;
    gst_exempt_subtotal_aud: number;
    gross_inc_gst_aud: number;
  };
}

const formatAud = (n: number) =>
  new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(
    Number(n || 0)
  );

const InvoicesAdminPage = () => {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-invoices-list"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{ invoices: InvoiceRow[] }>("/admin/invoices", {
        method: "GET",
      }),
  });

  const activeInvoice =
    data?.invoices?.find((inv) => inv.id === selectedId) ??
    data?.invoices?.[0] ??
    null;

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").toLowerCase().includes("forbidden");

  const statusMutation = useMutation({
    mutationFn: (payload: { id: string; status: string }) =>
      sdk.client.fetch(`/admin/invoices/${payload.id}`, {
        method: "POST",
        body: { status: payload.status },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-invoices-list"] });
    },
  });

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="invoices-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Tax Invoice management requires <code>finance_manager</code> or{" "}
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
            CoreWave Finance · Sequential Tax Invoices
          </p>
          <Heading className="font-sans font-bold text-white h1-core">
            Invoices &amp; Tax Breakdown
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            Auto-generated sequential Australian tax invoices (INV-YYYY-NNNN) on order placement.
          </Text>
        </div>
        <Badge color="blue" className="font-mono">
          {data ? `${data.invoices.length} Invoice(s)` : "Loading..."}
        </Badge>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-lg border border-ui-border-base overflow-hidden">
          {isLoading ? (
            <div className="p-6 text-xs text-ui-fg-subtle">Loading invoices...</div>
          ) : (data?.invoices ?? []).length === 0 ? (
            <div className="p-6 text-center text-xs text-ui-fg-subtle">
              No invoices generated yet.
            </div>
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Invoice #</Table.HeaderCell>
                  <Table.HeaderCell>Order</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell>Total (AUD)</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {(data?.invoices ?? []).map((inv) => (
                  <Table.Row
                    key={inv.id}
                    onClick={() => setSelectedId(inv.id)}
                    className={`cursor-pointer ${
                      activeInvoice?.id === inv.id ? "bg-ui-bg-subtle" : ""
                    }`}
                  >
                    <Table.Cell className="font-mono text-xs font-bold">
                      {inv.invoice_number}
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">
                      {inv.order_display_id ? `#${inv.order_display_id}` : inv.order_id}
                    </Table.Cell>
                    <Table.Cell>
                      <Badge
                        color={
                          inv.status === "paid"
                            ? "green"
                            : inv.status === "issued"
                              ? "blue"
                              : inv.status === "cancelled"
                                ? "red"
                                : "orange"
                        }
                        className="font-mono text-[10px]"
                      >
                        {inv.status}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs font-semibold">
                      {formatAud(inv.total_aud)}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          )}
        </div>

        <div className="lg:col-span-6 rounded-lg border border-ui-border-base p-5 space-y-4">
          {!activeInvoice ? (
            <Text size="small" className="text-ui-fg-subtle">
              Select an invoice to inspect line items and Australian GST breakdown.
            </Text>
          ) : (
            <>
              <div className="flex items-start justify-between gap-4 border-b border-ui-border-base pb-3">
                <div>
                  <Heading className="font-mono text-base font-bold">
                    {activeInvoice.invoice_number}
                  </Heading>
                  <Text size="xsmall" className="text-ui-fg-subtle">
                    Order #{activeInvoice.order_display_id ?? activeInvoice.order_id} ·{" "}
                    {activeInvoice.order_email || "—"}
                  </Text>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="small"
                    variant="secondary"
                    onClick={() =>
                      statusMutation.mutate({ id: activeInvoice.id, status: "paid" })
                    }
                  >
                    Mark Paid
                  </Button>
                  <Button
                    size="small"
                    variant="secondary"
                    onClick={() =>
                      statusMutation.mutate({ id: activeInvoice.id, status: "overdue" })
                    }
                  >
                    Overdue
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono bg-ui-bg-subtle p-3 rounded border border-ui-border-base">
                <div>Taxable Base: {formatAud(activeInvoice.tax_breakdown?.taxable_subtotal_aud)}</div>
                <div>10% GST: {formatAud(activeInvoice.tax_breakdown?.gst_collected_aud)}</div>
                <div>GST-Exempt: {formatAud(activeInvoice.tax_breakdown?.gst_exempt_subtotal_aud)}</div>
                <div>Refunded: -{formatAud(activeInvoice.refunded_total_aud)}</div>
              </div>

              <div className="space-y-1.5">
                <Text size="xsmall" className="font-semibold uppercase tracking-wide">
                  Line Items
                </Text>
                {(activeInvoice.line_items ?? []).map((li, i) => (
                  <div
                    key={li.id || i}
                    className="flex items-center justify-between text-xs border-b border-ui-border-base py-1.5"
                  >
                    <div>
                      <span className="font-medium">{li.title}</span>{" "}
                      <span className="font-mono text-[11px] text-ui-fg-subtle">
                        × {li.quantity} ({li.sku || "SKU"})
                      </span>
                    </div>
                    <div className="font-mono font-semibold">
                      {formatAud(li.total_aud)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 font-mono font-bold text-sm">
                <span>Total AUD (Incl. GST)</span>
                <span>{formatAud(activeInvoice.total_aud)}</span>
              </div>
            </>
          )}
        </div>
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "Invoices",
  icon: DocumentText,
});

export default InvoicesAdminPage;
