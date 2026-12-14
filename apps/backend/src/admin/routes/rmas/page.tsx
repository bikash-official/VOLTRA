import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ArrowPath } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Input,
  Table,
  Text,
  Textarea,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface RmaTimelineEntry {
  status: string;
  at: string;
  actor: string;
  note?: string | null;
}

interface RmaRow {
  id: string;
  rma_number: string;
  order_id: string;
  order_display_id: number | null;
  order_total_aud: number | null;
  customer_id: string;
  customer_email: string | null;
  customer_name: string | null;
  type: "return" | "repair" | "warranty_claim";
  status: "requested" | "approved" | "in_progress" | "completed" | "rejected";
  reason: string;
  description: string | null;
  serial_number: string | null;
  refund_amount: number | null;
  refund_record_id: string | null;
  replacement_product_variant_id: string | null;
  technician_notes: string | null;
  timeline: RmaTimelineEntry[] | null;
  created_at: string;
  items?: Array<{
    id: string;
    product_variant_id: string;
    sku: string | null;
    title: string | null;
    quantity: number;
  }>;
}

interface RmaDetailResponse {
  rma: RmaRow;
  order: { id: string; display_id: number; total: number } | null;
  customer: { id: string; email: string; first_name?: string; last_name?: string } | null;
  serial_lookup: {
    work_order_number: string;
    component_slot: string;
    serial_number: string;
    qc_approved_at: string | null;
    technician_id: string | null;
  } | null;
  refunds: Array<{
    id: string;
    refund_number: string;
    amount_aud: number;
    status: string;
    reason_label: string;
  }>;
}

const formatAud = (amt: number | null | undefined) => {
  if (amt === null || amt === undefined || !Number.isFinite(amt)) return "—";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
  }).format(amt);
};

const statusColor = (status: string): "green" | "blue" | "orange" | "red" | "grey" => {
  if (status === "completed") return "green";
  if (status === "approved" || status === "in_progress") return "blue";
  if (status === "rejected") return "red";
  return "orange";
};

const RmasAdminPage = () => {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refundAmountInput, setRefundAmountInput] = useState("");
  const [techNotesInput, setTechNotesInput] = useState("");
  const [transitionNote, setTransitionNote] = useState("");
  const [serialProbeInput, setSerialProbeInput] = useState("");
  const [serialProbeResult, setSerialProbeResult] = useState<any>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-rmas-list"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{
        rmas: RmaRow[];
        variants: Array<{ id: string; sku: string | null; title: string }>;
      }>("/admin/rmas", { method: "GET" }),
  });

  const activeId = selectedId ?? data?.rmas?.[0]?.id ?? null;

  const { data: detail } = useQuery({
    queryKey: ["admin-rma-detail", activeId],
    enabled: Boolean(activeId),
    retry: false,
    queryFn: () =>
      sdk.client.fetch<RmaDetailResponse>(`/admin/rmas/${activeId}`, {
        method: "GET",
      }),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").toLowerCase().includes("forbidden");

  const transitionMutation = useMutation({
    mutationFn: async (payload: {
      id: string;
      status: string;
      issue_refund?: boolean;
      refund_amount?: number | null;
      note?: string;
      technician_notes?: string;
    }) =>
      sdk.client.fetch(`/admin/rmas/${payload.id}`, {
        method: "POST",
        body: payload,
      }),
    onSuccess: (_res, vars) => {
      setFeedback(`RMA transitioned to ${vars.status}. Audit row recorded.`);
      setTransitionNote("");
      qc.invalidateQueries({ queryKey: ["admin-rmas-list"] });
      qc.invalidateQueries({ queryKey: ["admin-rma-detail", vars.id] });
    },
    onError: (err: any) => {
      setFeedback(err?.message || "Failed to update RMA status.");
    },
  });

  const handleSerialProbe = async () => {
    const q = serialProbeInput.trim() || detail?.rma?.serial_number || "";
    if (!q) return;
    const res = await sdk.client.fetch<{ serial_lookup: any }>(
      `/admin/rmas?serial=${encodeURIComponent(q)}`,
      { method: "GET" }
    );
    setSerialProbeResult(res.serial_lookup || { not_found: true, query: q });
  };

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="rmas-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          RMA management requires <code>support_agent</code>, <code>qc_manager</code>, or{" "}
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
            CoreWave After-Sales · Returns, Repairs &amp; ACL Warranty
          </p>
          <Heading className="font-sans font-bold text-white h1-core">
            RMA &amp; Warranty Queue
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            Manage return authorizations, verify component serials against Workshop QC, and trigger audited refunds.
          </Text>
        </div>
        <Badge color="blue" className="font-mono">
          {data ? `${data.rmas.length} RMA(s)` : "Loading..."}
        </Badge>
      </div>

      <div className="p-6 space-y-6">
        {feedback && (
          <div className="rounded-md border border-cyan-300 bg-cyan-50 px-3 py-2 text-xs text-cyan-950 font-medium">
            {feedback}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-lg border border-ui-border-base overflow-hidden">
            {isLoading ? (
              <div className="p-6 text-xs text-ui-fg-subtle">Loading RMAs...</div>
            ) : (data?.rmas ?? []).length === 0 ? (
              <div className="p-6 text-center text-xs text-ui-fg-subtle">
                No RMA requests submitted yet.
              </div>
            ) : (
              <Table>
                <Table.Header>
                  <Table.Row>
                    <Table.HeaderCell>RMA #</Table.HeaderCell>
                    <Table.HeaderCell>Type</Table.HeaderCell>
                    <Table.HeaderCell>Status</Table.HeaderCell>
                    <Table.HeaderCell>Order</Table.HeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {(data?.rmas ?? []).map((r) => (
                    <Table.Row
                      key={r.id}
                      onClick={() => {
                        setSelectedId(r.id);
                        setRefundAmountInput(
                          r.refund_amount !== null ? String(r.refund_amount) : ""
                        );
                        setTechNotesInput(r.technician_notes || "");
                      }}
                      className={`cursor-pointer ${
                        activeId === r.id ? "bg-ui-bg-subtle" : ""
                      }`}
                    >
                      <Table.Cell className="font-mono text-xs font-semibold">
                        {r.rma_number}
                      </Table.Cell>
                      <Table.Cell className="text-xs capitalize">
                        {r.type.replace(/_/g, " ")}
                      </Table.Cell>
                      <Table.Cell>
                        <Badge color={statusColor(r.status)} className="font-mono text-[10px]">
                          {r.status}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell className="font-mono text-xs">
                        {r.order_display_id ? `#${r.order_display_id}` : r.order_id}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table>
            )}
          </div>

          <div className="lg:col-span-7 rounded-lg border border-ui-border-base p-5 space-y-5">
            {!detail?.rma ? (
              <Text size="small" className="text-ui-fg-subtle">
                Select an RMA from the queue to inspect status timeline, serial verification, and refund/replacement actions.
              </Text>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4 border-b border-ui-border-base pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Heading className="font-mono text-base font-bold">
                        {detail.rma.rma_number}
                      </Heading>
                      <Badge color={statusColor(detail.rma.status)}>
                        {detail.rma.status}
                      </Badge>
                      <Badge color="grey">{detail.rma.type}</Badge>
                    </div>
                    <Text size="xsmall" className="text-ui-fg-subtle mt-1">
                      Order #{detail.order?.display_id ?? detail.rma.order_id} · Customer:{" "}
                      {detail.customer?.email || detail.rma.customer_id}
                    </Text>
                  </div>
                  <div className="text-right font-mono text-xs">
                    <div>Order Total: {formatAud(detail.order?.total)}</div>
                    <div>RMA Refund: {formatAud(detail.rma.refund_amount)}</div>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <div>
                    <span className="font-semibold">Reason:</span> {detail.rma.reason}
                  </div>
                  {detail.rma.description && (
                    <div className="text-ui-fg-subtle">{detail.rma.description}</div>
                  )}
                </div>

                {/* Workshop QC Serial Lookup */}
                <div className="rounded-md bg-ui-bg-subtle p-3 space-y-2 border border-ui-border-base">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <Text size="xsmall" className="font-semibold uppercase tracking-wide">
                      Serial Lookup (Workshop QC Link)
                    </Text>
                    <div className="flex items-center gap-2">
                      <Input
                        size="small"
                        placeholder={detail.rma.serial_number || "Scan/type serial..."}
                        value={serialProbeInput}
                        onChange={(e) => setSerialProbeInput(e.target.value)}
                      />
                      <Button size="small" variant="secondary" onClick={handleSerialProbe}>
                        Lookup Serial
                      </Button>
                    </div>
                  </div>
                  {detail.serial_lookup ? (
                    <div className="text-xs font-mono text-emerald-700">
                      Matched QC WO {detail.serial_lookup.work_order_number} · Slot:{" "}
                      {detail.serial_lookup.component_slot} · Serial:{" "}
                      {detail.serial_lookup.serial_number}
                    </div>
                  ) : serialProbeResult?.work_order_number ? (
                    <div className="text-xs font-mono text-emerald-700">
                      Found QC WO {serialProbeResult.work_order_number} (
                      {serialProbeResult.component_slot})
                    </div>
                  ) : serialProbeResult?.not_found ? (
                    <div className="text-xs text-amber-700">
                      No Workshop QC work order record found for serial &ldquo;
                      {serialProbeResult.query}&rdquo;.
                    </div>
                  ) : (
                    <div className="text-xs text-ui-fg-subtle">
                      Recorded Serial: {detail.rma.serial_number || "None provided"}
                    </div>
                  )}
                </div>

                {/* Timeline */}
                <div className="space-y-2">
                  <Text size="xsmall" className="font-semibold uppercase tracking-wide">
                    Status Timeline
                  </Text>
                  <div className="space-y-1.5">
                    {(detail.rma.timeline ?? []).map((step, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-xs rounded border border-ui-border-base px-3 py-1.5"
                      >
                        <div>
                          <span className="font-mono font-semibold">{step.status}</span>
                          {step.note ? ` — ${step.note}` : ""}
                        </div>
                        <div className="font-mono text-[11px] text-ui-fg-subtle">
                          {step.actor} · {new Date(step.at).toLocaleString("en-AU")}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-3 border-t border-ui-border-base pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Text size="xsmall" className="mb-1">
                        Refund Amount (AUD)
                      </Text>
                      <Input
                        size="small"
                        type="number"
                        step="0.01"
                        placeholder="e.g. 120.00"
                        value={refundAmountInput}
                        onChange={(e) => setRefundAmountInput(e.target.value)}
                      />
                    </div>
                    <div>
                      <Text size="xsmall" className="mb-1">
                        Transition Note
                      </Text>
                      <Input
                        size="small"
                        placeholder="Reason / bench note"
                        value={transitionNote}
                        onChange={(e) => setTransitionNote(e.target.value)}
                      />
                    </div>
                  </div>
                  <Textarea
                    rows={2}
                    placeholder="Technician inspection notes..."
                    value={techNotesInput}
                    onChange={(e) => setTechNotesInput(e.target.value)}
                  />
                  <div className="flex flex-wrap gap-2">
                    {detail.rma.status === "requested" && (
                      <>
                        <Button
                          size="small"
                          onClick={() =>
                            transitionMutation.mutate({
                              id: detail.rma.id,
                              status: "approved",
                              note: transitionNote || "Approved by support",
                              technician_notes: techNotesInput,
                            })
                          }
                        >
                          Approve RMA
                        </Button>
                        <Button
                          size="small"
                          variant="danger"
                          onClick={() =>
                            transitionMutation.mutate({
                              id: detail.rma.id,
                              status: "rejected",
                              note: transitionNote || "Rejected",
                            })
                          }
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {(detail.rma.status === "approved" ||
                      detail.rma.status === "in_progress") && (
                      <>
                        {detail.rma.status === "approved" && (
                          <Button
                            size="small"
                            variant="secondary"
                            onClick={() =>
                              transitionMutation.mutate({
                                id: detail.rma.id,
                                status: "in_progress",
                                note: transitionNote || "Bench inspection started",
                                technician_notes: techNotesInput,
                              })
                            }
                          >
                            Start Inspection
                          </Button>
                        )}
                        <Button
                          size="small"
                          onClick={() =>
                            transitionMutation.mutate({
                              id: detail.rma.id,
                              status: "completed",
                              issue_refund: Number(refundAmountInput) > 0,
                              refund_amount: Number(refundAmountInput) > 0
                                ? Number(refundAmountInput)
                                : null,
                              note: transitionNote || "Completed with refund/resolution",
                              technician_notes: techNotesInput,
                            })
                          }
                        >
                          Complete &amp; Issue Refund
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "RMAs",
  icon: ArrowPath,
});

export default RmasAdminPage;
