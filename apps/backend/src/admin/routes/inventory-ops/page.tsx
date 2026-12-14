import { defineRouteConfig } from "@medusajs/admin-sdk";
import { SquaresPlus } from "@medusajs/icons";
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
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface InventoryMatrixResponse {
  items: Array<{
    variant_id: string;
    inventory_item_id: string | null;
    product_title: string;
    variant_title: string;
    sku: string | null;
    availability: {
      state: string;
      tone: string;
      label: string;
      total_stocked: number;
      total_reserved: number;
      total_net_available: number;
      dispatch_business_days: number | null;
      pickup_eligible: boolean;
      condition: {
        condition_category: string;
        open_box_grade: string | null;
        refurb_grade: string | null;
        warranty_months: number;
      };
      locations: Array<{
        stock_location_id: string;
        location_name: string;
        location_kind: string;
        stocked_quantity: number;
        reserved_quantity: number;
        net_quantity: number;
        is_low_stock: boolean;
      }>;
    };
  }>;
  warehouses: Array<{
    id: string;
    stock_location_id: string;
    location_name: string;
    location_kind: string;
    low_stock_threshold: number;
  }>;
  low_stock_alerts: Array<{
    stock_location_id: string;
    location_name: string;
    net_quantity: number;
    threshold: number;
    sku: string | null;
    product_title: string;
  }>;
  active_reservations: Array<{
    id: string;
    cart_id: string;
    product_variant_id: string;
    stock_location_id: string;
    quantity: number;
    status: string;
    expires_at: string;
    bundle_id: string | null;
  }>;
  audit_history: Array<{
    id: string;
    actor_email: string | null;
    actor_role: string;
    action: string;
    resource_id: string | null;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    created_at: string;
  }>;
}

const STATE_BADGE_COLOR: Record<string, "green" | "blue" | "orange" | "red" | "grey" | "purple"> = {
  IN_STOCK_FAST: "green",
  IN_STOCK_AT_PARTNER: "blue",
  SUPPLIER_CONFIRMED: "orange",
  SUPPLIER_PENDING: "orange",
  PREORDER: "purple",
  BACKORDER: "orange",
  NOTIFY_ME: "red",
  DISCONTINUED: "grey",
};

const InventoryOpsAdminPage = () => {
  const queryClient = useQueryClient();
  const [conditionFilter, setConditionFilter] = useState<string>("all");
  const [adjustTarget, setAdjustTarget] = useState<{
    inventory_item_id: string;
    stock_location_id: string;
    sku: string;
    qty: string;
  } | null>(null);

  const queryPath =
    conditionFilter !== "all"
      ? `/admin/inventory?condition_category=${encodeURIComponent(conditionFilter)}`
      : "/admin/inventory";

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-inventory-ops", conditionFilter],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<InventoryMatrixResponse>(queryPath, {
        method: "GET",
      }),
  });

  const adjustMutation = useMutation({
    mutationFn: () => {
      if (!adjustTarget) throw new Error("No target selected");
      return sdk.client.fetch("/admin/inventory/adjust", {
        method: "POST",
        body: {
          inventory_item_id: adjustTarget.inventory_item_id,
          stock_location_id: adjustTarget.stock_location_id,
          stocked_quantity: Number(adjustTarget.qty),
        },
      });
    },
    onSuccess: () => {
      toast.success("Inventory updated & audited.");
      setAdjustTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-inventory-ops"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-log"] });
    },
    onError: (err: any) => toast.error(err?.message || "Failed adjusting stock."),
  });

  const sweepMutation = useMutation({
    mutationFn: (cartId?: string) =>
      sdk.client.fetch("/admin/inventory/reservations/sweep", {
        method: "POST",
        body: cartId ? { cart_id: cartId } : {},
      }),
    onSuccess: () => {
      toast.success("Reservations updated.");
      queryClient.invalidateQueries({ queryKey: ["admin-inventory-ops"] });
    },
    onError: (err: any) =>
      toast.error(err?.message || "Reservation sweep failed."),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "")
      .toLowerCase()
      .includes("forbidden");

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="inventory-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Multi-warehouse inventory &amp; reservations require{" "}
          <code>inventory_manager</code>, <code>fulfillment_technician</code>,{" "}
          <code>qc_manager</code>, <code>purchasing_manager</code>, or{" "}
          <code>super_admin</code> privileges.
        </Text>
      </Container>
    );
  }

  const items = data?.items ?? [];
  const warehouses = data?.warehouses ?? [];
  const alerts = data?.low_stock_alerts ?? [];
  const activeReservations = data?.active_reservations ?? [];
  const auditHistory = data?.audit_history ?? [];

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
              CoreWave Multi-Warehouse Inventory Engine
            </p>
            <Heading className="font-sans font-bold text-white h1-core">
              Sydney Hub, Partner Hub, Reservations &amp; State Machine
            </Heading>
            <Text size="small" style={{ color: "#CBD5E1" }}>
              Live stock breakdown across warehouses, active cart reservations,
              low-stock alerts, condition grades, and immutable audit trail.
            </Text>
          </div>
          <div className="flex items-center gap-2">
            <Badge color="orange" className="font-mono">
              {alerts.length} Low-Stock Alerts
            </Badge>
            <Badge color="blue" className="font-mono">
              {activeReservations.length} Active Reservations
            </Badge>
          </div>
        </div>

        <div className="p-6 space-y-8">
          {/* Condition Filter & Quick Adjust */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2">
              {(["all", "new", "open_box", "refurbished"] as const).map((cat) => (
                <Button
                  key={cat}
                  size="small"
                  variant={conditionFilter === cat ? "primary" : "secondary"}
                  onClick={() => setConditionFilter(cat)}
                >
                  {cat === "all"
                    ? "All Conditions"
                    : cat.replace("_", " ").toUpperCase()}
                </Button>
              ))}
            </div>
            <Button
              size="small"
              variant="secondary"
              disabled={sweepMutation.isPending}
              onClick={() => sweepMutation.mutate(undefined)}
            >
              Sweep Expired Reservations
            </Button>
          </div>

          {adjustTarget && (
            <div className="rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4 flex items-center gap-3 flex-wrap">
              <Text size="small" className="font-mono">
                Set stocked qty for <strong>{adjustTarget.sku}</strong>:
              </Text>
              <Input
                type="number"
                className="w-28"
                value={adjustTarget.qty}
                onChange={(e) =>
                  setAdjustTarget((t) => (t ? { ...t, qty: e.target.value } : null))
                }
              />
              <Button size="small" onClick={() => adjustMutation.mutate()}>
                Save Qty
              </Button>
              <Button
                size="small"
                variant="secondary"
                onClick={() => setAdjustTarget(null)}
              >
                Cancel
              </Button>
            </div>
          )}

          {/* Multi-warehouse Inventory Matrix */}
          <section>
            <Heading level="h2" className="font-sans font-semibold mb-3">
              Multi-Location Stock &amp; Availability State
            </Heading>
            {isLoading ? (
              <Text size="small" className="text-ui-fg-subtle">
                Loading multi-warehouse stock matrix...
              </Text>
            ) : (
              <div className="rounded-lg border border-ui-border-base overflow-x-auto">
                <Table>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell>SKU / Variant</Table.HeaderCell>
                      <Table.HeaderCell>State</Table.HeaderCell>
                      <Table.HeaderCell>Condition &amp; Warranty</Table.HeaderCell>
                      {warehouses.map((wh) => (
                        <Table.HeaderCell key={wh.stock_location_id}>
                          {wh.location_name.includes("Sydney")
                            ? "Sydney Hub"
                            : wh.location_name.includes("Melbourne")
                              ? "Melbourne Partner"
                              : wh.location_name}
                        </Table.HeaderCell>
                      ))}
                      <Table.HeaderCell>Net / Reserved</Table.HeaderCell>
                      <Table.HeaderCell>Server ETA</Table.HeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {items.map((item) => (
                      <Table.Row
                        key={item.variant_id}
                        data-testid={`inv-row-${item.sku || item.variant_id}`}
                      >
                        <Table.Cell className="text-xs">
                          <div className="font-medium">{item.product_title}</div>
                          <div className="font-mono text-[11px] text-ui-fg-subtle">
                            {item.sku || item.variant_id} · {item.variant_title}
                          </div>
                        </Table.Cell>
                        <Table.Cell>
                          <Badge
                            color={
                              STATE_BADGE_COLOR[item.availability.state] || "grey"
                            }
                            className="font-mono"
                          >
                            {item.availability.state}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          <span>
                            {item.availability.condition.condition_category}
                            {item.availability.condition.open_box_grade
                              ? ` (${item.availability.condition.open_box_grade})`
                              : item.availability.condition.refurb_grade
                                ? ` (${item.availability.condition.refurb_grade})`
                                : ""}
                          </span>
                          <span className="text-ui-fg-subtle">
                            {" "}
                            · {item.availability.condition.warranty_months}m
                          </span>
                        </Table.Cell>
                        {warehouses.map((wh) => {
                          const loc = item.availability.locations.find(
                            (l) => l.stock_location_id === wh.stock_location_id
                          );
                          return (
                            <Table.Cell
                              key={wh.stock_location_id}
                              className="font-mono text-xs tabular-nums"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className={
                                    loc?.is_low_stock
                                      ? "text-orange-600 font-semibold"
                                      : ""
                                  }
                                >
                                  {loc?.stocked_quantity ?? 0}
                                </span>
                                {item.inventory_item_id && (
                                  <button
                                    type="button"
                                    className="text-[11px] text-blue-600 hover:underline"
                                    onClick={() =>
                                      setAdjustTarget({
                                        inventory_item_id: item.inventory_item_id!,
                                        stock_location_id: wh.stock_location_id,
                                        sku: item.sku || item.variant_id,
                                        qty: String(loc?.stocked_quantity ?? 0),
                                      })
                                    }
                                  >
                                    Edit
                                  </button>
                                )}
                              </div>
                            </Table.Cell>
                          );
                        })}
                        <Table.Cell className="font-mono text-xs tabular-nums">
                          {item.availability.total_net_available} net /{" "}
                          {item.availability.total_reserved} resv
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {item.availability.dispatch_business_days !== null
                            ? `${item.availability.dispatch_business_days}d dispatch`
                            : "—"}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table>
              </div>
            )}
          </section>

          {/* Low-Stock Alerts */}
          {alerts.length > 0 && (
            <section>
              <Heading level="h2" className="font-sans font-semibold mb-3">
                Low-Stock Alerts
              </Heading>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {alerts.slice(0, 6).map((a, idx) => (
                  <div
                    key={`${a.stock_location_id}-${a.sku}-${idx}`}
                    className="rounded-lg border border-orange-300 bg-orange-50/40 p-3 text-xs"
                  >
                    <div className="font-semibold text-orange-800">
                      {a.product_title} ({a.sku})
                    </div>
                    <div className="font-mono text-orange-700 mt-1">
                      {a.location_name}: {a.net_quantity} left (threshold{" "}
                      {a.threshold})
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Active Reservations */}
          <section>
            <Heading level="h2" className="font-sans font-semibold mb-3">
              Active Cart / Checkout TTL Reservations
            </Heading>
            {activeReservations.length === 0 ? (
              <Text size="small" className="text-ui-fg-subtle">
                No active stock reservations right now.
              </Text>
            ) : (
              <div className="rounded-lg border border-ui-border-base overflow-x-auto">
                <Table>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell>Cart ID</Table.HeaderCell>
                      <Table.HeaderCell>Variant</Table.HeaderCell>
                      <Table.HeaderCell>Location</Table.HeaderCell>
                      <Table.HeaderCell>Qty</Table.HeaderCell>
                      <Table.HeaderCell>Expires</Table.HeaderCell>
                      <Table.HeaderCell className="text-right">
                        Release
                      </Table.HeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {activeReservations.map((r) => (
                      <Table.Row key={r.id}>
                        <Table.Cell className="font-mono text-xs">
                          {r.cart_id}
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {r.product_variant_id}
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {r.stock_location_id}
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {r.quantity}
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {new Date(r.expires_at).toLocaleString("en-AU")}
                        </Table.Cell>
                        <Table.Cell className="text-right">
                          <Button
                            size="small"
                            variant="secondary"
                            onClick={() => sweepMutation.mutate(r.cart_id)}
                          >
                            Release
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table>
              </div>
            )}
          </section>

          {/* Inventory Audit History */}
          <section>
            <Heading level="h2" className="font-sans font-semibold mb-3">
              Immutable Inventory Audit History
            </Heading>
            <div className="rounded-lg border border-ui-border-base overflow-x-auto">
              <Table>
                <Table.Header>
                  <Table.Row>
                    <Table.HeaderCell>Timestamp</Table.HeaderCell>
                    <Table.HeaderCell>Actor</Table.HeaderCell>
                    <Table.HeaderCell>Action</Table.HeaderCell>
                    <Table.HeaderCell>Resource</Table.HeaderCell>
                    <Table.HeaderCell>Before -&gt; After</Table.HeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {auditHistory.slice(0, 20).map((entry) => (
                    <Table.Row key={entry.id}>
                      <Table.Cell className="font-mono text-xs">
                        {new Date(entry.created_at).toLocaleString("en-AU")}
                      </Table.Cell>
                      <Table.Cell className="font-mono text-xs">
                        {entry.actor_email || entry.actor_role}
                      </Table.Cell>
                      <Table.Cell className="font-mono text-xs font-semibold">
                        {entry.action}
                      </Table.Cell>
                      <Table.Cell className="font-mono text-xs">
                        {entry.resource_id || "—"}
                      </Table.Cell>
                      <Table.Cell className="font-mono text-[11px] max-w-md truncate">
                        {JSON.stringify(entry.before)} -&gt;{" "}
                        {JSON.stringify(entry.after)}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table>
            </div>
          </section>
        </div>
      </Container>
      <Toaster />
    </>
  );
};

export const config = defineRouteConfig({
  label: "Inventory & Hubs",
  icon: SquaresPlus,
});

export default InventoryOpsAdminPage;
