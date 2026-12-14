import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ArrowDownTray, ChatBubbleLeftRight, Trash } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Input,
  Table,
  Text,
  toast,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface SubscriberRow {
  id: string;
  email: string;
  status: "pending" | "subscribed" | "unsubscribed";
  source: string;
  confirmed_at: string | null;
  created_at: string;
}

const AdminNewsletterPage = () => {
  const queryClient = useQueryClient();
  const [newEmail, setNewEmail] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-newsletter", statusFilter],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{ subscribers: SubscriberRow[]; count: number }>(
        statusFilter
          ? `/admin/newsletter?status=${encodeURIComponent(statusFilter)}`
          : "/admin/newsletter",
        { method: "GET" }
      ),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").includes("403");

  const addMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch("/admin/newsletter", {
        method: "POST",
        body: { email: newEmail, source: "admin" },
      }),
    onSuccess: () => {
      toast.success("Subscriber added.");
      setNewEmail("");
      queryClient.invalidateQueries({ queryKey: ["admin-newsletter"] });
    },
    onError: (err: any) => toast.error(err?.message || "Failed to add subscriber."),
  });

  const unsubMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/newsletter/${id}`, { method: "POST" }),
    onSuccess: () => {
      toast.success("Subscriber marked unsubscribed.");
      queryClient.invalidateQueries({ queryKey: ["admin-newsletter"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/newsletter/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Subscriber deleted.");
      queryClient.invalidateQueries({ queryKey: ["admin-newsletter"] });
    },
  });

  if (isForbidden) {
    return (
      <Container className="p-8" data-testid="newsletter-access-denied">
        <Heading level="h1" className="text-red-700">
          Access Blocked (403 Forbidden)
        </Heading>
        <Text size="small" className="mt-2 text-ui-fg-subtle">
          Newsletter subscriber management requires marketing_manager or super_admin privileges.
        </Text>
      </Container>
    );
  }

  return (
    <Container className="p-0 overflow-hidden" data-testid="admin-newsletter-page">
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
            CoreWave Marketing · Real Opt-In List
          </div>
          <Heading level="h1" className="text-white mt-1">
            Newsletter Subscribers
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            Footer &amp; Flash Deals subscriptions persisted with dedupe, unsubscribe, double-opt-in dev stub, and CSV export.
          </Text>
        </div>

        <a
          href="/admin/newsletter/export"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100"
        >
          <ArrowDownTray /> Export CSV
        </a>
      </div>

      <div className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {["", "subscribed", "pending", "unsubscribed"].map((st) => (
              <Button
                key={st || "all"}
                size="small"
                variant={statusFilter === st ? "primary" : "secondary"}
                onClick={() => setStatusFilter(st)}
              >
                {st || "All"}
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Input
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="subscriber@example.com.au"
            />
            <Button
              size="small"
              disabled={!newEmail.trim() || addMutation.isPending}
              onClick={() => addMutation.mutate()}
            >
              Add Subscriber
            </Button>
          </div>
        </div>

        <div className="rounded-lg border border-ui-border-base overflow-hidden">
          {isLoading ? (
            <div className="p-6 text-xs text-ui-fg-subtle">Loading subscribers...</div>
          ) : (data?.subscribers ?? []).length === 0 ? (
            <div className="p-6 text-center text-xs text-ui-fg-subtle">
              No newsletter subscribers recorded yet.
            </div>
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Email</Table.HeaderCell>
                  <Table.HeaderCell>Source</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell>Subscribed At</Table.HeaderCell>
                  <Table.HeaderCell className="text-right">Actions</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {(data?.subscribers ?? []).map((sub) => (
                  <Table.Row key={sub.id}>
                    <Table.Cell className="font-mono text-xs">{sub.email}</Table.Cell>
                    <Table.Cell className="text-xs">{sub.source}</Table.Cell>
                    <Table.Cell>
                      <Badge
                        color={
                          sub.status === "subscribed"
                            ? "green"
                            : sub.status === "pending"
                            ? "blue"
                            : "grey"
                        }
                      >
                        {sub.status}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">
                      {new Date(sub.created_at).toLocaleDateString("en-AU")}
                    </Table.Cell>
                    <Table.Cell className="text-right space-x-2">
                      {sub.status !== "unsubscribed" && (
                        <Button
                          size="small"
                          variant="secondary"
                          onClick={() => unsubMutation.mutate(sub.id)}
                        >
                          Unsubscribe
                        </Button>
                      )}
                      <Button
                        size="small"
                        variant="transparent"
                        onClick={() => deleteMutation.mutate(sub.id)}
                      >
                        <Trash />
                      </Button>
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
  label: "Newsletter",
  icon: ChatBubbleLeftRight,
});

export default AdminNewsletterPage;
