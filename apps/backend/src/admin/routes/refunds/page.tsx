import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ArrowUturnLeft } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Input,
  Table,
  Text,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface RefundRecordRow {
  id: string;
  refund_number: string;
  order_id: string;
  order_display_id: number | null;
  order_email: string | null;
  payment_id: string;
  rma_id: string | null;
  reason_code: string;
  reason_label: string;
  amount_aud: number;
  status: string;
  provider_id: string;
  notes: string | null;
  initiated_by: string | null;
  captured_at: string | null;
  created_at: string;
}

interface RefundReasonRow {
  id: string;
  code: string;
  label: string;
  description: string | null;
  requires_rma: boolean;
  is_active: boolean;
}

interface EligibleOrderRow {
  id: string;
  display_id: number;
  email: string | null;
  captured_total_aud: number;
  refunded_total_aud: number;
  remaining_refundable_aud: number;
  primary_payment_id: string | null;
}

const formatAud = (n: number) =>
  new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(
    Number(n || 0)
  );

const RefundsAdminPage = () => {
  const qc = useQueryClient();
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [reasonCode, setReasonCode] = useState("defective");
  const [notes, setNotes] = useState("");

  const [newReasonCode, setNewReasonCode] = useState("");
  const [newReasonLabel, setNewReasonLabel] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-refunds-page"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{
        refunds: RefundRecordRow[];
        reasons: RefundReasonRow[];
        eligible_orders: EligibleOrderRow[];
      }>("/admin/refunds", { method: "GET" }),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").toLowerCase().includes("forbidden");

  const refundMutation = useMutation({
    mutationFn: (payload: {
      order_id: string;
      amount_aud: number;
      reason_code: string;
      notes?: string;
    }) =>
      sdk.client.fetch("/admin/refunds", {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      setFeedback("Refund captured and deducted from Finance & GST Ledger.");
      setAmountInput("");
      setNotes("");
      qc.invalidateQueries({ queryKey: ["admin-refunds-page"] });
      qc.invalidateQueries({ queryKey: ["admin-finance-overview"] });
    },
    onError: (err: any) => {
      setFeedback(err?.message || "Failed to initiate refund.");
    },
  });

  const reasonMutation = useMutation({
    mutationFn: (payload: { code: string; label: string; is_active: boolean }) =>
      sdk.client.fetch("/admin/refunds/reasons", {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      setNewReasonCode("");
      setNewReasonLabel("");
      qc.invalidateQueries({ queryKey: ["admin-refunds-page"] });
    },
  });

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="refunds-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Refund management requires <code>finance_manager</code> or{" "}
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
            CoreWave Finance · Partial &amp; Full Refund Operations
          </p>
          <Heading className="font-sans font-bold text-white h1-core">
            Refunds &amp; Reason Codes
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            Issue partial or full refunds against captured AUD orders and sync directly to Finance &amp; GST ledgers.
          </Text>
        </div>
        <Badge color="blue" className="font-mono">
          {data ? `${data.refunds.length} Refund(s)` : "Loading..."}
        </Badge>
      </div>

      <div className="p-6 space-y-6">
        {feedback && (
          <div className="rounded-md border border-cyan-300 bg-cyan-50 px-3 py-2 text-xs text-cyan-950 font-medium">
            {feedback}
          </div>
        )}

        {/* Initiate Partial / Full Refund Form */}
        <div className="rounded-lg border border-ui-border-base p-4 space-y-3">
          <Heading className="text-sm font-semibold">Initiate Partial / Full Refund</Heading>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <div className="md:col-span-2">
              <Text size="xsmall" className="mb-1">
                Captured Order
              </Text>
              <select
                className="w-full rounded border border-ui-border-base bg-ui-bg-field px-2 py-1.5 text-xs"
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
              >
                <option value="">Select captured order...</option>
                {(data?.eligible_orders ?? []).map((ord) => (
                  <option key={ord.id} value={ord.id}>
                    #{ord.display_id} · {ord.email || ord.id} · Remaining{" "}
                    {formatAud(ord.remaining_refundable_aud)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Text size="xsmall" className="mb-1">
                Amount (AUD)
              </Text>
              <Input
                size="small"
                type="number"
                step="0.01"
                placeholder="50.00"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
              />
            </div>
            <div>
              <Text size="xsmall" className="mb-1">
                Reason
              </Text>
              <select
                className="w-full rounded border border-ui-border-base bg-ui-bg-field px-2 py-1.5 text-xs"
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
              >
                {(data?.reasons ?? []).map((r) => (
                  <option key={r.id} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <Button
              size="small"
              disabled={!selectedOrderId || !amountInput || refundMutation.isPending}
              onClick={() =>
                refundMutation.mutate({
                  order_id: selectedOrderId,
                  amount_aud: Number(amountInput),
                  reason_code: reasonCode,
                  notes: notes || undefined,
                })
              }
            >
              Issue Refund
            </Button>
          </div>
          <Input
            size="small"
            placeholder="Optional internal / customer refund note..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {/* Refund History Table */}
        <div className="rounded-lg border border-ui-border-base overflow-x-auto">
          {isLoading ? (
            <div className="p-6 text-xs text-ui-fg-subtle">Loading refunds...</div>
          ) : (data?.refunds ?? []).length === 0 ? (
            <div className="p-6 text-center text-xs text-ui-fg-subtle">
              No refunds recorded yet.
            </div>
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Refund #</Table.HeaderCell>
                  <Table.HeaderCell>Order</Table.HeaderCell>
                  <Table.HeaderCell>Amount (AUD)</Table.HeaderCell>
                  <Table.HeaderCell>Reason</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell>Provider</Table.HeaderCell>
                  <Table.HeaderCell>Captured At</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {(data?.refunds ?? []).map((rf) => (
                  <Table.Row key={rf.id}>
                    <Table.Cell className="font-mono text-xs font-semibold">
                      {rf.refund_number}
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">
                      {rf.order_display_id ? `#${rf.order_display_id}` : rf.order_id}
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs font-semibold text-red-600">
                      -{formatAud(rf.amount_aud)}
                    </Table.Cell>
                    <Table.Cell className="text-xs">{rf.reason_label}</Table.Cell>
                    <Table.Cell>
                      <Badge color="green" className="font-mono text-[10px]">
                        {rf.status}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="font-mono text-[11px]">{rf.provider_id}</Table.Cell>
                    <Table.Cell className="font-mono text-xs">
                      {rf.captured_at
                        ? new Date(rf.captured_at).toLocaleString("en-AU")
                        : "—"}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          )}
        </div>

        {/* Standard Refund Reasons Editor */}
        <div className="rounded-lg border border-ui-border-base p-4 space-y-3">
          <Heading className="text-sm font-semibold">Standard Refund Reasons</Heading>
          <div className="flex flex-wrap gap-2">
            {(data?.reasons ?? []).map((rs) => (
              <Badge key={rs.id} color={rs.is_active ? "blue" : "grey"} className="text-xs">
                {rs.code}: {rs.label}
              </Badge>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-wrap pt-2">
            <Input
              size="small"
              placeholder="code (e.g. price_match)"
              value={newReasonCode}
              onChange={(e) => setNewReasonCode(e.target.value)}
            />
            <Input
              size="small"
              placeholder="Label (e.g. Price Match Adjustment)"
              value={newReasonLabel}
              onChange={(e) => setNewReasonLabel(e.target.value)}
            />
            <Button
              size="small"
              variant="secondary"
              disabled={!newReasonCode.trim() || !newReasonLabel.trim()}
              onClick={() =>
                reasonMutation.mutate({
                  code: newReasonCode.trim(),
                  label: newReasonLabel.trim(),
                  is_active: true,
                })
              }
            >
              Add / Update Reason
            </Button>
          </div>
        </div>
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "Refunds",
  icon: ArrowUturnLeft,
});

export default RefundsAdminPage;
