import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ShoppingCart } from "@medusajs/icons";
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
  Toaster,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface PurchaseOrderRow {
  id: string;
  po_number: string;
  supplier_id: string;
  supplier_name: string;
  stock_location_id: string;
  stock_location_name: string;
  assembly_work_order_id: string | null;
  status: string;
  currency_code: string;
  expected_at: string | null;
  notes: string | null;
  lines: Array<{
    id: string;
    product_variant_id: string;
    sku: string | null;
    title: string;
    ordered_qty: number;
    received_qty: number;
    unit_cost: number;
  }>;
  receipts: Array<{
    id: string;
    receipt_number: string;
    received_by: string;
    received_at: string;
  }>;
}

const STATUS_BADGE: Record<string, "grey" | "blue" | "orange" | "green" | "purple"> = {
  draft: "grey",
  sent: "blue",
  supplier_confirmed: "purple",
  partially_received: "orange",
  received: "green",
  closed: "grey",
};

const PurchaseOrdersAdminPage = () => {
  const queryClient = useQueryClient();
  const [newPo, setNewPo] = useState({
    supplier_id: "",
    stock_location_id: "",
    product_variant_id: "",
    ordered_qty: "5",
    unit_cost: "",
    assembly_work_order_id: "",
  });
  const [selectedPoId, setSelectedPoId] = useState<string>("");
  const [receiptQtyByLine, setReceiptQtyByLine] = useState<
    Record<string, string>
  >({});

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-purchase-orders"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{ purchase_orders: PurchaseOrderRow[] }>(
        "/admin/purchase-orders",
        { method: "GET" }
      ),
  });

  const { data: suppliersData } = useQuery({
    queryKey: ["admin-po-suppliers"],
    enabled: !error,
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{ suppliers: any[] }>("/admin/suppliers", {
        method: "GET",
      }),
  });

  const { data: locationsData } = useQuery({
    queryKey: ["admin-po-locations"],
    enabled: !error,
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{ stock_locations: any[] }>(
        "/admin/stock-locations?limit=50",
        { method: "GET" }
      ),
  });

  const { data: productsData } = useQuery({
    queryKey: ["admin-po-variants"],
    enabled: !error,
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{ products: any[] }>(
        "/admin/products?limit=100&fields=id,title,variants.id,variants.sku,variants.title",
        { method: "GET" }
      ),
  });

  const createPoMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch<{ purchase_order: PurchaseOrderRow }>(
        "/admin/purchase-orders",
        {
          method: "POST",
          body: {
            supplier_id: newPo.supplier_id,
            stock_location_id: newPo.stock_location_id,
            assembly_work_order_id:
              newPo.assembly_work_order_id.trim() || null,
            lines: [
              {
                product_variant_id: newPo.product_variant_id,
                ordered_qty: Number(newPo.ordered_qty) || 1,
                ...(newPo.unit_cost !== ""
                  ? { unit_cost: Number(newPo.unit_cost) }
                  : {}),
              },
            ],
          },
        }
      ),
    onSuccess: (res) => {
      toast.success(`Created PO ${res.purchase_order.po_number}.`);
      setSelectedPoId(res.purchase_order.id);
      queryClient.invalidateQueries({ queryKey: ["admin-purchase-orders"] });
    },
    onError: (err: any) =>
      toast.error(err?.message || "Failed creating purchase order."),
  });

  const transitionMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      sdk.client.fetch(`/admin/purchase-orders/${id}`, {
        method: "POST",
        body: { status },
      }),
    onSuccess: () => {
      toast.success("Purchase order status updated.");
      queryClient.invalidateQueries({ queryKey: ["admin-purchase-orders"] });
    },
    onError: (err: any) =>
      toast.error(err?.message || "Status transition failed."),
  });

  const receiveMutation = useMutation({
    mutationFn: ({
      poId,
      items,
    }: {
      poId: string;
      items: Array<{ po_line_id: string; qty_received: number }>;
    }) =>
      sdk.client.fetch<{ receipt: { receipt_number: string } }>(
        `/admin/purchase-orders/${poId}/receive`,
        {
          method: "POST",
          body: { items },
        }
      ),
    onSuccess: (res) => {
      toast.success(
        `Goods Receipt ${res.receipt.receipt_number} posted & inventory incremented.`
      );
      setReceiptQtyByLine({});
      queryClient.invalidateQueries({ queryKey: ["admin-purchase-orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin-inventory-ops"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-log"] });
    },
    onError: (err: any) =>
      toast.error(err?.message || "Goods receipt failed."),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "")
      .toLowerCase()
      .includes("forbidden");

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="po-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Purchase orders and goods receipts require{" "}
          <code>purchasing_manager</code>, <code>supplier_manager</code>, or{" "}
          <code>super_admin</code> privileges.
        </Text>
      </Container>
    );
  }

  const pos = data?.purchase_orders ?? [];
  const activePo =
    pos.find((p) => p.id === selectedPoId) ?? pos[0] ?? null;

  const variantChoices: Array<{ id: string; label: string }> = [];
  for (const prod of productsData?.products ?? []) {
    for (const v of prod.variants ?? []) {
      variantChoices.push({
        id: v.id,
        label: `${prod.title} — ${v.title} (${v.sku || v.id})`,
      });
    }
  }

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
              CoreWave Procurement &amp; Receiving
            </p>
            <Heading className="font-sans font-bold text-white h1-core">
              Purchase Orders &amp; Goods Receipts
            </Heading>
            <Text size="small" style={{ color: "#CBD5E1" }}>
              Manage replenishment lifecycle (<code>draft -&gt; sent -&gt; supplier_confirmed -&gt; received -&gt; closed</code>) and increment hub inventory with full audit traceability.
            </Text>
          </div>
          <Badge color="blue" className="font-mono">
            {pos.length} Purchase Orders
          </Badge>
        </div>

        <div className="p-6 space-y-8">
          {/* Create PO */}
          <section className="rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4 space-y-3">
            <Heading level="h3" className="font-sans font-semibold text-sm">
              Create Purchase Order
            </Heading>
            <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
              <div>
                <Label size="xsmall">Supplier</Label>
                <select
                  data-testid="po-create-supplier"
                  className="w-full rounded-md border border-ui-border-base bg-ui-bg-field px-2.5 py-1.5 text-xs"
                  value={newPo.supplier_id}
                  onChange={(e) =>
                    setNewPo((p) => ({ ...p, supplier_id: e.target.value }))
                  }
                >
                  <option value="">Select supplier...</option>
                  {(suppliersData?.suppliers ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label size="xsmall">Target Warehouse</Label>
                <select
                  data-testid="po-create-location"
                  className="w-full rounded-md border border-ui-border-base bg-ui-bg-field px-2.5 py-1.5 text-xs"
                  value={newPo.stock_location_id}
                  onChange={(e) =>
                    setNewPo((p) => ({ ...p, stock_location_id: e.target.value }))
                  }
                >
                  <option value="">Select warehouse...</option>
                  {(locationsData?.stock_locations ?? []).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <Label size="xsmall">Variant / SKU</Label>
                <select
                  data-testid="po-create-variant"
                  className="w-full rounded-md border border-ui-border-base bg-ui-bg-field px-2.5 py-1.5 text-xs"
                  value={newPo.product_variant_id}
                  onChange={(e) =>
                    setNewPo((p) => ({
                      ...p,
                      product_variant_id: e.target.value,
                    }))
                  }
                >
                  <option value="">Select SKU...</option>
                  {variantChoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label size="xsmall">Qty / Unit Cost</Label>
                <div className="flex gap-1.5">
                  <Input
                    type="number"
                    data-testid="po-create-qty"
                    value={newPo.ordered_qty}
                    onChange={(e) =>
                      setNewPo((p) => ({ ...p, ordered_qty: e.target.value }))
                    }
                  />
                  <Input
                    type="number"
                    placeholder="Cost"
                    value={newPo.unit_cost}
                    onChange={(e) =>
                      setNewPo((p) => ({ ...p, unit_cost: e.target.value }))
                    }
                  />
                </div>
              </div>
              <Button
                data-testid="po-create-submit"
                disabled={
                  !newPo.supplier_id ||
                  !newPo.stock_location_id ||
                  !newPo.product_variant_id ||
                  createPoMutation.isPending
                }
                onClick={() => createPoMutation.mutate()}
              >
                Create PO
              </Button>
            </div>
          </section>

          {/* PO Table */}
          <section>
            <Heading level="h2" className="font-sans font-semibold mb-3">
              Purchase Order Ledger
            </Heading>
            {isLoading ? (
              <Text size="small" className="text-ui-fg-subtle">
                Loading purchase orders...
              </Text>
            ) : (
              <div className="rounded-lg border border-ui-border-base overflow-x-auto">
                <Table>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell>PO #</Table.HeaderCell>
                      <Table.HeaderCell>Supplier</Table.HeaderCell>
                      <Table.HeaderCell>Destination Hub</Table.HeaderCell>
                      <Table.HeaderCell>Status</Table.HeaderCell>
                      <Table.HeaderCell>Assembly WO</Table.HeaderCell>
                      <Table.HeaderCell className="text-right">
                        Actions
                      </Table.HeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {pos.map((po) => (
                      <Table.Row
                        key={po.id}
                        className={
                          activePo?.id === po.id ? "bg-ui-bg-subtle/80" : undefined
                        }
                        data-testid={`po-row-${po.po_number}`}
                      >
                        <Table.Cell className="font-mono text-xs font-semibold">
                          {po.po_number}
                        </Table.Cell>
                        <Table.Cell className="text-xs">
                          {po.supplier_name}
                        </Table.Cell>
                        <Table.Cell className="text-xs">
                          {po.stock_location_name}
                        </Table.Cell>
                        <Table.Cell>
                          <Badge
                            color={STATUS_BADGE[po.status] || "grey"}
                            className="font-mono"
                          >
                            {po.status}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs text-ui-fg-subtle">
                          {po.assembly_work_order_id || "—"}
                        </Table.Cell>
                        <Table.Cell className="text-right space-x-2">
                          <Button
                            size="small"
                            variant="secondary"
                            onClick={() => setSelectedPoId(po.id)}
                          >
                            Inspect / Receive
                          </Button>
                          {po.status === "draft" && (
                            <Button
                              size="small"
                              variant="transparent"
                              onClick={() =>
                                transitionMutation.mutate({
                                  id: po.id,
                                  status: "sent",
                                })
                              }
                            >
                              Mark Sent
                            </Button>
                          )}
                          {po.status === "sent" && (
                            <Button
                              size="small"
                              variant="transparent"
                              onClick={() =>
                                transitionMutation.mutate({
                                  id: po.id,
                                  status: "supplier_confirmed",
                                })
                              }
                            >
                              Confirm Supplier
                            </Button>
                          )}
                          {po.status === "received" && (
                            <Button
                              size="small"
                              variant="transparent"
                              onClick={() =>
                                transitionMutation.mutate({
                                  id: po.id,
                                  status: "closed",
                                })
                              }
                            >
                              Close PO
                            </Button>
                          )}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table>
              </div>
            )}
          </section>

          {/* Active PO Line Items & Goods Receipt */}
          {activePo && (
            <section className="rounded-lg border border-ui-border-base p-5 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <Heading level="h2" className="font-sans font-semibold">
                    {activePo.po_number} — Lines &amp; Goods Receipt
                  </Heading>
                  <Text size="small" className="text-ui-fg-subtle">
                    Destination: <strong>{activePo.stock_location_name}</strong>{" "}
                    · Receipts posted: {activePo.receipts?.length ?? 0}
                  </Text>
                </div>
                <Badge
                  color={STATUS_BADGE[activePo.status] || "grey"}
                  className="font-mono"
                >
                  {activePo.status}
                </Badge>
              </div>

              <div className="rounded-lg border border-ui-border-base overflow-x-auto">
                <Table>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell>SKU / Item</Table.HeaderCell>
                      <Table.HeaderCell>Ordered</Table.HeaderCell>
                      <Table.HeaderCell>Received</Table.HeaderCell>
                      <Table.HeaderCell>Remaining</Table.HeaderCell>
                      <Table.HeaderCell>Unit Cost</Table.HeaderCell>
                      <Table.HeaderCell>Receive Now</Table.HeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {(activePo.lines ?? []).map((line) => {
                      const remaining = Math.max(
                        0,
                        line.ordered_qty - line.received_qty
                      );
                      const val =
                        receiptQtyByLine[line.id] ?? String(remaining);
                      return (
                        <Table.Row key={line.id}>
                          <Table.Cell className="text-xs">
                            <div className="font-medium">{line.title}</div>
                            <div className="font-mono text-[11px] text-ui-fg-subtle">
                              {line.sku || line.product_variant_id}
                            </div>
                          </Table.Cell>
                          <Table.Cell className="font-mono text-xs tabular-nums">
                            {line.ordered_qty}
                          </Table.Cell>
                          <Table.Cell className="font-mono text-xs tabular-nums">
                            {line.received_qty}
                          </Table.Cell>
                          <Table.Cell className="font-mono text-xs tabular-nums">
                            {remaining}
                          </Table.Cell>
                          <Table.Cell className="font-mono text-xs tabular-nums">
                            ${line.unit_cost.toLocaleString("en-AU")} AUD
                          </Table.Cell>
                          <Table.Cell className="w-28">
                            <Input
                              type="number"
                              disabled={remaining === 0}
                              min={0}
                              max={remaining}
                              value={val}
                              onChange={(e) =>
                                setReceiptQtyByLine((prev) => ({
                                  ...prev,
                                  [line.id]: e.target.value,
                                }))
                              }
                            />
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table.Body>
                </Table>
              </div>

              {["sent", "supplier_confirmed", "partially_received"].includes(
                activePo.status
              ) && (
                <div className="flex justify-end">
                  <Button
                    data-testid="po-post-goods-receipt"
                    disabled={receiveMutation.isPending}
                    onClick={() => {
                      const items = (activePo.lines ?? [])
                        .map((line) => {
                          const remaining = Math.max(
                            0,
                            line.ordered_qty - line.received_qty
                          );
                          const raw = receiptQtyByLine[line.id] ?? String(remaining);
                          const qty = Math.min(remaining, Math.max(0, Number(raw) || 0));
                          return { po_line_id: line.id, qty_received: qty };
                        })
                        .filter((it) => it.qty_received > 0);
                      if (!items.length) {
                        toast.error("Enter a positive quantity to receive.");
                        return;
                      }
                      receiveMutation.mutate({ poId: activePo.id, items });
                    }}
                  >
                    Post Goods Receipt &amp; Increment Inventory
                  </Button>
                </div>
              )}
            </section>
          )}
        </div>
      </Container>
      <Toaster />
    </>
  );
};

export const config = defineRouteConfig({
  label: "Purchase Orders",
  icon: ShoppingCart,
});

export default PurchaseOrdersAdminPage;
