import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ArrowDownTray, Clock } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Input,
  Table,
  Text,
  toast,
  Toaster,
} from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import React, { useMemo, useState } from "react";
import { sdk } from "../../lib/client";

interface AuditEntryRow {
  id: string;
  actor_id: string;
  actor_email: string | null;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  ip: string | null;
  user_agent: string | null;
  request_id: string | null;
  created_at: string;
}

interface DiffLine {
  path: string;
  before: string;
  after: string;
  changed: boolean;
}

function flattenForDiff(
  obj: unknown,
  prefix = "",
  out: Record<string, unknown> = {}
): Record<string, unknown> {
  if (obj === null || obj === undefined) {
    if (prefix) out[prefix] = obj ?? null;
    return out;
  }
  if (Array.isArray(obj)) {
    if (obj.length === 0) {
      if (prefix) out[prefix] = [];
      return out;
    }
    obj.forEach((item, idx) => {
      const next = `${prefix}[${idx}]`;
      if (item !== null && typeof item === "object") {
        flattenForDiff(item, next, out);
      } else {
        out[next] = item;
      }
    });
    return out;
  }
  if (typeof obj === "object") {
    const entries = Object.entries(obj as Record<string, unknown>);
    if (entries.length === 0 && prefix) {
      out[prefix] = {};
      return out;
    }
    for (const [k, v] of entries) {
      const next = prefix ? `${prefix}.${k}` : k;
      if (v !== null && typeof v === "object") {
        flattenForDiff(v, next, out);
      } else {
        out[next] = v;
      }
    }
    return out;
  }
  if (prefix) out[prefix] = obj;
  return out;
}

function buildDiffLines(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null
): DiffLine[] {
  const fBefore = before ? flattenForDiff(before) : {};
  const fAfter = after ? flattenForDiff(after) : {};
  const keys = Array.from(
    new Set([...Object.keys(fBefore), ...Object.keys(fAfter)])
  );

  return keys.map((path) => {
    const b = path in fBefore ? fBefore[path] : undefined;
    const a = path in fAfter ? fAfter[path] : undefined;
    const bStr = b === undefined ? "—" : JSON.stringify(b);
    const aStr = a === undefined ? "—" : JSON.stringify(a);
    return {
      path,
      before: bStr,
      after: aStr,
      changed: bStr !== aStr,
    };
  });
}

const AuditAdminPage = () => {
  const [filters, setFilters] = useState({
    actor: "",
    action: "",
    resource_type: "",
    resource_id: "",
    date_from: "",
    date_to: "",
    q: "",
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("limit", "100");
    if (appliedFilters.actor) params.set("actor", appliedFilters.actor);
    if (appliedFilters.action) params.set("action", appliedFilters.action);
    if (appliedFilters.resource_type)
      params.set("resource_type", appliedFilters.resource_type);
    if (appliedFilters.resource_id)
      params.set("resource_id", appliedFilters.resource_id);
    if (appliedFilters.date_from)
      params.set("date_from", appliedFilters.date_from);
    if (appliedFilters.date_to) params.set("date_to", appliedFilters.date_to);
    if (appliedFilters.q) params.set("q", appliedFilters.q);
    return params.toString();
  }, [appliedFilters]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-audit-log", queryString],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{ entries: AuditEntryRow[]; count: number }>(
        `/admin/audit?${queryString}`,
        { method: "GET" }
      ),
  });

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const res = await fetch(`/admin/audit?${queryString}&format=csv`, {
        method: "GET",
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error(`Export failed (${res.status})`);
      }
      const csvText = await res.text();
      const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "corewave-audit-log.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Exported audit log CSV.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to export CSV.");
    } finally {
      setExporting(false);
    }
  };

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "")
      .toLowerCase()
      .includes("forbidden");

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="audit-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Audit trail inspection requires <code>super_admin</code> or{" "}
          <code>finance_manager</code> privileges.
        </Text>
      </Container>
    );
  }

  const entries = data?.entries ?? [];

  return (
    <>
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
              CoreWave Append-Only Audit Ledger
            </p>
            <Heading className="font-sans font-bold text-white h1-core">
              Immutable Audit Log
            </Heading>
            <Text size="small" style={{ color: "#CBD5E1" }}>
              Protected by a PostgreSQL <code>BEFORE UPDATE OR DELETE</code>{" "}
              trigger. Read-only view — edits and deletions are impossible at
              both service and database layers.
            </Text>
          </div>
          <div className="flex items-center gap-2">
            <Badge color="green" className="font-mono">
              Read-Only · Trigger Locked
            </Badge>
            <Button
              size="small"
              variant="secondary"
              disabled={exporting}
              onClick={handleExportCsv}
              data-testid="audit-export-csv"
            >
              <ArrowDownTray className="mr-1" />
              {exporting ? "Exporting..." : "Export CSV"}
            </Button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4">
            <Input
              placeholder="Actor email or ID"
              value={filters.actor}
              onChange={(e) =>
                setFilters((f) => ({ ...f, actor: e.target.value }))
              }
              data-testid="audit-filter-actor"
            />
            <Input
              placeholder="Action (e.g. product.price.update)"
              value={filters.action}
              onChange={(e) =>
                setFilters((f) => ({ ...f, action: e.target.value }))
              }
              data-testid="audit-filter-action"
            />
            <Input
              placeholder="Resource type (e.g. product, quote)"
              value={filters.resource_type}
              onChange={(e) =>
                setFilters((f) => ({ ...f, resource_type: e.target.value }))
              }
              data-testid="audit-filter-resource-type"
            />
            <Input
              placeholder="Resource ID"
              value={filters.resource_id}
              onChange={(e) =>
                setFilters((f) => ({ ...f, resource_id: e.target.value }))
              }
              data-testid="audit-filter-resource-id"
            />
            <Input
              type="date"
              aria-label="From Date"
              value={filters.date_from}
              onChange={(e) =>
                setFilters((f) => ({ ...f, date_from: e.target.value }))
              }
            />
            <Input
              type="date"
              aria-label="To Date"
              value={filters.date_to}
              onChange={(e) =>
                setFilters((f) => ({ ...f, date_to: e.target.value }))
              }
            />
            <Input
              placeholder="Full-text diff/payload search"
              value={filters.q}
              onChange={(e) =>
                setFilters((f) => ({ ...f, q: e.target.value }))
              }
            />
            <div className="flex items-center gap-2">
              <Button
                size="small"
                onClick={() => setAppliedFilters(filters)}
                data-testid="audit-apply-filters"
              >
                Apply Filters
              </Button>
              <Button
                size="small"
                variant="secondary"
                onClick={() => {
                  const empty = {
                    actor: "",
                    action: "",
                    resource_type: "",
                    resource_id: "",
                    date_from: "",
                    date_to: "",
                    q: "",
                  };
                  setFilters(empty);
                  setAppliedFilters(empty);
                }}
              >
                Reset
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-ui-fg-subtle">
            <span>Showing {entries.length} of {data?.count ?? entries.length} immutable audit records</span>
            <span className="font-mono">Click any row to inspect Before / After diff</span>
          </div>

          {isLoading ? (
            <div className="py-8 text-sm text-ui-fg-subtle">
              Loading immutable audit trail...
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-lg border border-dashed border-ui-border-base p-8 text-center text-sm text-ui-fg-subtle">
              No audit records match the active filter criteria.
            </div>
          ) : (
            <div className="rounded-lg border border-ui-border-base overflow-x-auto">
              <Table>
                <Table.Header>
                  <Table.Row>
                    <Table.HeaderCell>Timestamp</Table.HeaderCell>
                    <Table.HeaderCell>Actor</Table.HeaderCell>
                    <Table.HeaderCell>Role</Table.HeaderCell>
                    <Table.HeaderCell>Action</Table.HeaderCell>
                    <Table.HeaderCell>Resource</Table.HeaderCell>
                    <Table.HeaderCell>Request ID</Table.HeaderCell>
                    <Table.HeaderCell className="text-right">
                      Before / After Diff
                    </Table.HeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {entries.map((entry) => {
                    const isOpen = expandedId === entry.id;
                    const diffLines = isOpen
                      ? buildDiffLines(entry.before, entry.after)
                      : [];
                    return (
                      <React.Fragment key={entry.id}>
                        <Table.Row
                          className="cursor-pointer hover:bg-ui-bg-subtle/60"
                          onClick={() =>
                            setExpandedId(isOpen ? null : entry.id)
                          }
                          data-testid={`audit-row-${entry.action}`}
                        >
                          <Table.Cell className="font-mono text-xs whitespace-nowrap">
                            {new Date(entry.created_at).toLocaleString("en-AU")}
                          </Table.Cell>
                          <Table.Cell className="text-xs">
                            <div className="font-medium">
                              {entry.actor_email || entry.actor_id}
                            </div>
                            <div className="font-mono text-[11px] text-ui-fg-subtle">
                              {entry.actor_id}
                            </div>
                          </Table.Cell>
                          <Table.Cell>
                            <Badge color="blue" className="font-mono">
                              {entry.actor_role}
                            </Badge>
                          </Table.Cell>
                          <Table.Cell className="font-mono text-xs font-semibold">
                            {entry.action}
                          </Table.Cell>
                          <Table.Cell className="font-mono text-xs">
                            <span>{entry.resource_type}</span>
                            {entry.resource_id ? (
                              <span className="text-ui-fg-subtle">
                                {" "}
                                · {entry.resource_id}
                              </span>
                            ) : null}
                          </Table.Cell>
                          <Table.Cell className="font-mono text-[11px] text-ui-fg-subtle">
                            {entry.request_id || "—"}
                          </Table.Cell>
                          <Table.Cell className="text-right">
                            <Button
                              size="small"
                              variant="transparent"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedId(isOpen ? null : entry.id);
                              }}
                              data-testid={`audit-diff-toggle-${entry.id}`}
                            >
                              {isOpen ? "Hide Diff" : "Inspect Diff"}
                            </Button>
                          </Table.Cell>
                        </Table.Row>

                        {isOpen && (
                          <Table.Row data-testid="audit-diff-panel">
                            <td colSpan={7} className="bg-ui-bg-subtle p-4">
                              <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ui-fg-subtle font-mono">
                                  <span>
                                    IP: {entry.ip || "local"} · UA:{" "}
                                    {entry.user_agent || "—"}
                                  </span>
                                  <span>Entry ID: {entry.id}</span>
                                </div>

                                {diffLines.length === 0 ? (
                                  <div className="text-xs font-mono text-ui-fg-subtle">
                                    No structured field diff captured.
                                  </div>
                                ) : (
                                  <div className="rounded border border-ui-border-base overflow-hidden bg-ui-bg-base">
                                    <table className="w-full text-xs font-mono border-collapse">
                                      <thead>
                                        <tr className="bg-ui-bg-subtle border-b border-ui-border-base text-left">
                                          <th className="px-3 py-1.5 w-1/3">
                                            Field Path
                                          </th>
                                          <th className="px-3 py-1.5 w-1/3">
                                            Before
                                          </th>
                                          <th className="px-3 py-1.5 w-1/3">
                                            After
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {diffLines.map((line, idx) => (
                                          <tr
                                            key={line.path}
                                            className={
                                              idx % 2 === 0
                                                ? "bg-ui-bg-base"
                                                : "bg-ui-bg-subtle/40"
                                            }
                                          >
                                            <td className="px-3 py-1.5 font-semibold text-ui-fg-base break-all">
                                              {line.path}
                                            </td>
                                            <td
                                              className={`px-3 py-1.5 break-all ${
                                                line.changed
                                                  ? "bg-red-500/10 text-red-700"
                                                  : "text-ui-fg-subtle"
                                              }`}
                                            >
                                              {line.before}
                                            </td>
                                            <td
                                              className={`px-3 py-1.5 break-all ${
                                                line.changed
                                                  ? "bg-emerald-500/10 text-emerald-700 font-semibold"
                                                  : "text-ui-fg-subtle"
                                              }`}
                                            >
                                              {line.after}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            </td>
                          </Table.Row>
                        )}
                      </React.Fragment>
                    );
                  })}
                </Table.Body>
              </Table>
            </div>
          )}
        </div>
      </Container>
      <Toaster />
    </>
  );
};

export const config = defineRouteConfig({
  label: "Audit Log",
  icon: Clock,
});

export default AuditAdminPage;
