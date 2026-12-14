import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ChatBubbleLeftRight } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Table,
  Text,
  Textarea,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface TicketMessage {
  id: string;
  sender_type: "customer" | "staff";
  sender_id: string;
  sender_name: string | null;
  body: string;
  created_at: string;
}

interface SupportTicketRow {
  id: string;
  ticket_number: string;
  customer_id: string;
  customer_email: string | null;
  customer_name: string | null;
  order_id: string | null;
  subject: string;
  description: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  priority: "low" | "medium" | "high";
  assigned_to: string | null;
  assigned_staff_email: string | null;
  created_at: string;
  messages: TicketMessage[];
}

const SupportAdminPage = () => {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-support-tickets"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{
        tickets: SupportTicketRow[];
        staff_agents: Array<{ id: string; email: string; name: string; role: string }>;
      }>("/admin/support/tickets", { method: "GET" }),
  });

  const activeTicket =
    data?.tickets?.find((t) => t.id === selectedId) ?? data?.tickets?.[0] ?? null;

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").toLowerCase().includes("forbidden");

  const updateMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      status?: string;
      priority?: string;
      assigned_to?: string | null;
    }) =>
      sdk.client.fetch(`/admin/support/tickets/${payload.id}`, {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      setFeedback("Ticket updated and recorded to audit ledger.");
      qc.invalidateQueries({ queryKey: ["admin-support-tickets"] });
    },
  });

  const replyMutation = useMutation({
    mutationFn: (payload: { ticketId: string; body: string }) =>
      sdk.client.fetch(`/admin/support/tickets/${payload.ticketId}/messages`, {
        method: "POST",
        body: { body: payload.body },
      }),
    onSuccess: () => {
      setReplyBody("");
      setFeedback("Staff reply posted to ticket thread.");
      qc.invalidateQueries({ queryKey: ["admin-support-tickets"] });
    },
  });

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="support-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Support Ticket Desk requires <code>support_agent</code> or{" "}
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
            CoreWave Customer Care · Omnichannel Desk
          </p>
          <Heading className="font-sans font-bold text-white h1-core">
            Support Ticket Desk
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            Respond to customer enquiries, assign support agents, and track SLA status transitions.
          </Text>
        </div>
        <Badge color="blue" className="font-mono">
          {data ? `${data.tickets.length} Ticket(s)` : "Loading..."}
        </Badge>
      </div>

      <div className="p-6 space-y-5">
        {feedback && (
          <div className="rounded-md border border-cyan-300 bg-cyan-50 px-3 py-2 text-xs text-cyan-950 font-medium">
            {feedback}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-lg border border-ui-border-base overflow-hidden">
            {isLoading ? (
              <div className="p-6 text-xs text-ui-fg-subtle">Loading tickets...</div>
            ) : (data?.tickets ?? []).length === 0 ? (
              <div className="p-6 text-center text-xs text-ui-fg-subtle">
                No support tickets yet.
              </div>
            ) : (
              <Table>
                <Table.Header>
                  <Table.Row>
                    <Table.HeaderCell>Ticket #</Table.HeaderCell>
                    <Table.HeaderCell>Subject</Table.HeaderCell>
                    <Table.HeaderCell>Status</Table.HeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {(data?.tickets ?? []).map((t) => (
                    <Table.Row
                      key={t.id}
                      onClick={() => setSelectedId(t.id)}
                      className={`cursor-pointer ${
                        activeTicket?.id === t.id ? "bg-ui-bg-subtle" : ""
                      }`}
                    >
                      <Table.Cell className="font-mono text-xs font-semibold">
                        {t.ticket_number}
                      </Table.Cell>
                      <Table.Cell className="text-xs max-w-[180px] truncate">
                        {t.subject}
                      </Table.Cell>
                      <Table.Cell>
                        <Badge
                          color={
                            t.status === "resolved" || t.status === "closed"
                              ? "green"
                              : t.status === "in_progress"
                                ? "blue"
                                : "orange"
                          }
                          className="font-mono text-[10px]"
                        >
                          {t.status}
                        </Badge>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table>
            )}
          </div>

          <div className="lg:col-span-7 rounded-lg border border-ui-border-base p-5 space-y-4">
            {!activeTicket ? (
              <Text size="small" className="text-ui-fg-subtle">
                Select a ticket to inspect its conversation thread and assignment controls.
              </Text>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4 border-b border-ui-border-base pb-3 flex-wrap">
                  <div>
                    <Heading className="text-base font-bold">
                      {activeTicket.ticket_number} — {activeTicket.subject}
                    </Heading>
                    <Text size="xsmall" className="text-ui-fg-subtle mt-1">
                      Customer: {activeTicket.customer_name || activeTicket.customer_email || activeTicket.customer_id}
                      {activeTicket.order_id ? ` · Order ${activeTicket.order_id}` : ""}
                    </Text>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      aria-label="Ticket status"
                      className="rounded border border-ui-border-base bg-ui-bg-field px-2 py-1 text-xs"
                      value={activeTicket.status}
                      onChange={(e) =>
                        updateMutation.mutate({
                          id: activeTicket.id,
                          status: e.target.value,
                        })
                      }
                    >
                      <option value="open">open</option>
                      <option value="in_progress">in_progress</option>
                      <option value="resolved">resolved</option>
                      <option value="closed">closed</option>
                    </select>

                    <select
                      aria-label="Assign agent"
                      className="rounded border border-ui-border-base bg-ui-bg-field px-2 py-1 text-xs"
                      value={activeTicket.assigned_to || ""}
                      onChange={(e) =>
                        updateMutation.mutate({
                          id: activeTicket.id,
                          assigned_to: e.target.value || null,
                        })
                      }
                    >
                      <option value="">Unassigned</option>
                      {(data?.staff_agents ?? []).map((agent) => (
                        <option key={agent.id} value={agent.id}>
                          {agent.email} ({agent.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Conversation Thread */}
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {(activeTicket.messages ?? []).map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg p-3 text-xs border ${
                        m.sender_type === "staff"
                          ? "border-cyan-200 bg-cyan-50/60 ml-6"
                          : "border-ui-border-base bg-ui-bg-subtle mr-6"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-ui-fg-subtle mb-1">
                        <span>
                          {m.sender_type === "staff" ? "STAFF" : "CUSTOMER"} ·{" "}
                          {m.sender_name || m.sender_id}
                        </span>
                        <span>{new Date(m.created_at).toLocaleString("en-AU")}</span>
                      </div>
                      <p className="text-ui-fg-base whitespace-pre-wrap">{m.body}</p>
                    </div>
                  ))}
                </div>

                {/* Reply Box */}
                <div className="space-y-2 border-t border-ui-border-base pt-3">
                  <Textarea
                    rows={3}
                    placeholder="Write an official CoreWave support response..."
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                  />
                  <Button
                    size="small"
                    disabled={!replyBody.trim() || replyMutation.isPending}
                    onClick={() =>
                      replyMutation.mutate({
                        ticketId: activeTicket.id,
                        body: replyBody.trim(),
                      })
                    }
                  >
                    Send Staff Reply
                  </Button>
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
  label: "Support Desk",
  icon: ChatBubbleLeftRight,
});

export default SupportAdminPage;
