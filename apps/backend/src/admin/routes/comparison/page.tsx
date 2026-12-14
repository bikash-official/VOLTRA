import { defineRouteConfig } from "@medusajs/admin-sdk";
import { Plus, SquaresPlus, Trash } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Input,
  Label,
  Table,
  Text,
  toast,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface ComparisonAttributeDto {
  id: string;
  category_id: string | null;
  category_handle: string | null;
  label: string;
  source_field: string;
  unit: string | null;
  sort_order: number;
  enabled: boolean;
}

const AdminComparisonPage = () => {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryHandle, setCategoryHandle] = useState("");
  const [label, setLabel] = useState("");
  const [sourceField, setSourceField] = useState("metadata.socket");
  const [unit, setUnit] = useState("");
  const [sortOrder, setSortOrder] = useState("10");
  const [enabled, setEnabled] = useState(true);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-comparison-attributes"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{
        attributes: ComparisonAttributeDto[];
        categories: Array<{ id: string; name: string; handle: string }>;
      }>("/admin/comparison", { method: "GET" }),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").includes("403");

  const resetForm = () => {
    setEditingId(null);
    setCategoryHandle("");
    setLabel("");
    setSourceField("metadata.");
    setUnit("");
    setSortOrder("10");
    setEnabled(true);
  };

  const loadAttr = (a: ComparisonAttributeDto) => {
    setEditingId(a.id);
    setCategoryHandle(a.category_handle || "");
    setLabel(a.label);
    setSourceField(a.source_field);
    setUnit(a.unit || "");
    setSortOrder(String(a.sort_order ?? 10));
    setEnabled(Boolean(a.enabled));
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch<{ attribute: ComparisonAttributeDto }>(
        editingId ? `/admin/comparison/${editingId}` : "/admin/comparison",
        {
          method: "POST",
          body: {
            category_handle: categoryHandle.trim() || null,
            label: label.trim(),
            source_field: sourceField.trim(),
            unit: unit.trim() || null,
            sort_order: Number(sortOrder || 10),
            enabled,
          },
        }
      ),
    onSuccess: () => {
      toast.success("Comparison specification saved.");
      queryClient.invalidateQueries({ queryKey: ["admin-comparison-attributes"] });
      resetForm();
    },
    onError: (err: any) =>
      toast.error(err?.message || "Failed to save comparison attribute."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/comparison/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Comparison attribute deleted.");
      queryClient.invalidateQueries({ queryKey: ["admin-comparison-attributes"] });
      resetForm();
    },
  });

  if (isForbidden) {
    return (
      <Container className="p-8" data-testid="comparison-access-denied">
        <Heading level="h1" className="text-red-700">
          Access Blocked (403 Forbidden)
        </Heading>
        <Text size="small" className="mt-2 text-ui-fg-subtle">
          Comparison Manager requires marketing_manager, catalogue_manager, or super_admin privileges.
        </Text>
      </Container>
    );
  }

  return (
    <Container className="p-0 overflow-hidden" data-testid="admin-comparison-page">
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
            CoreWave Compare Engine · Spec Rows
          </div>
          <Heading level="h1" className="text-white mt-1">
            Comparison Attribute Manager
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            Configure which hardware specification fields appear per category in /au/compare.
          </Text>
        </div>
        <Button variant="secondary" size="small" onClick={resetForm}>
          <Plus /> New Spec Row
        </Button>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg border border-ui-border-base overflow-hidden">
          {isLoading ? (
            <div className="p-6 text-xs text-ui-fg-subtle">Loading attributes...</div>
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Category</Table.HeaderCell>
                  <Table.HeaderCell>Label</Table.HeaderCell>
                  <Table.HeaderCell>Source Field</Table.HeaderCell>
                  <Table.HeaderCell>Order</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell />
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {(data?.attributes ?? []).map((a) => (
                  <Table.Row
                    key={a.id}
                    onClick={() => loadAttr(a)}
                    className={`cursor-pointer ${
                      editingId === a.id ? "bg-ui-bg-subtle" : ""
                    }`}
                  >
                    <Table.Cell className="font-mono text-xs">
                      {a.category_handle || "All Categories"}
                    </Table.Cell>
                    <Table.Cell className="text-xs font-semibold">
                      {a.label} {a.unit ? `(${a.unit})` : ""}
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">
                      {a.source_field}
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">{a.sort_order}</Table.Cell>
                    <Table.Cell>
                      <Badge color={a.enabled ? "green" : "grey"}>
                        {a.enabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="text-right">
                      <Button
                        size="small"
                        variant="transparent"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          deleteMutation.mutate(a.id);
                        }}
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

        <div className="lg:col-span-5 rounded-lg border border-ui-border-base p-5 space-y-3">
          <Heading level="h2">
            {editingId ? `Edit Spec: ${label}` : "Add Comparison Spec"}
          </Heading>
          <div>
            <Label size="xsmall">Category Handle (blank = Global)</Label>
            <Input
              value={categoryHandle}
              onChange={(e) => setCategoryHandle(e.target.value)}
              placeholder="e.g. cpus, gpus, motherboards"
            />
          </div>
          <div>
            <Label size="xsmall">Display Label</Label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="CPU Socket"
            />
          </div>
          <div>
            <Label size="xsmall">Source Field Path</Label>
            <Input
              value={sourceField}
              onChange={(e) => setSourceField(e.target.value)}
              placeholder="metadata.socket"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label size="xsmall">Unit Suffix (optional)</Label>
              <Input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="W / mm / GB"
              />
            </div>
            <div>
              <Label size="xsmall">Sort Order</Label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            <span>Enabled in Storefront Compare Table</span>
          </label>
          <Button
            className="w-full"
            disabled={saveMutation.isPending || !label.trim() || !sourceField.trim()}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? "Saving..." : "Save Comparison Spec"}
          </Button>
        </div>
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "Compare Specs",
  icon: SquaresPlus,
});

export default AdminComparisonPage;
