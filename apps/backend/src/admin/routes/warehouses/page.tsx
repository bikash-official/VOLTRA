import { defineRouteConfig } from "@medusajs/admin-sdk";
import { MapPin } from "@medusajs/icons";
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

interface WarehouseRow {
  stock_location_id: string;
  location_name: string;
  location_kind: "corewave_hub" | "partner_hub";
  processing_days: number;
  low_stock_threshold: number;
  pickup_enabled: boolean;
}

const WarehousesAdminPage = () => {
  const queryClient = useQueryClient();
  const [edits, setEdits] = useState<
    Record<string, { processing_days: string; low_stock_threshold: string; pickup_enabled: boolean }>
  >({});

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-warehouses"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{ warehouses: WarehouseRow[] }>("/admin/warehouses", {
        method: "GET",
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: {
      stock_location_id: string;
      location_name: string;
      location_kind: string;
      processing_days: number;
      low_stock_threshold: number;
      pickup_enabled: boolean;
    }) =>
      sdk.client.fetch("/admin/warehouses", {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      toast.success("Warehouse settings saved.");
      queryClient.invalidateQueries({ queryKey: ["admin-warehouses"] });
      queryClient.invalidateQueries({ queryKey: ["admin-inventory-ops"] });
    },
    onError: (err: any) =>
      toast.error(err?.message || "Failed saving warehouse rule."),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "")
      .toLowerCase()
      .includes("forbidden");

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="warehouses-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Warehouse configuration requires <code>inventory_manager</code> or{" "}
          <code>super_admin</code> role.
        </Text>
      </Container>
    );
  }

  const warehouses = data?.warehouses ?? [];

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
              CoreWave Logistics Network
            </p>
            <Heading className="font-sans font-bold text-white h1-core">
              Warehouses &amp; Partner Hubs
            </Heading>
            <Text size="small" style={{ color: "#CBD5E1" }}>
              Configure CoreWave hubs vs Melbourne Partner Hub processing times,
              Click &amp; Collect pickup eligibility, and low-stock thresholds.
            </Text>
          </div>
          <Badge color="blue" className="font-mono">
            {warehouses.length} Stock Locations
          </Badge>
        </div>

        <div className="p-6">
          {isLoading ? (
            <Text size="small" className="text-ui-fg-subtle">
              Loading warehouses...
            </Text>
          ) : (
            <div className="rounded-lg border border-ui-border-base overflow-x-auto">
              <Table>
                <Table.Header>
                  <Table.Row>
                    <Table.HeaderCell>Location</Table.HeaderCell>
                    <Table.HeaderCell>Kind</Table.HeaderCell>
                    <Table.HeaderCell>Processing (Days)</Table.HeaderCell>
                    <Table.HeaderCell>Low-Stock Threshold</Table.HeaderCell>
                    <Table.HeaderCell>Click &amp; Collect</Table.HeaderCell>
                    <Table.HeaderCell className="text-right">
                      Save
                    </Table.HeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {warehouses.map((w) => {
                    const draft = edits[w.stock_location_id] ?? {
                      processing_days: String(w.processing_days),
                      low_stock_threshold: String(w.low_stock_threshold),
                      pickup_enabled: w.pickup_enabled,
                    };
                    return (
                      <Table.Row key={w.stock_location_id}>
                        <Table.Cell className="text-xs">
                          <div className="font-medium">{w.location_name}</div>
                          <div className="font-mono text-[11px] text-ui-fg-subtle">
                            {w.stock_location_id}
                          </div>
                        </Table.Cell>
                        <Table.Cell>
                          <Badge
                            color={
                              w.location_kind === "corewave_hub"
                                ? "green"
                                : "blue"
                            }
                            className="font-mono"
                          >
                            {w.location_kind}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell className="w-28">
                          <Input
                            type="number"
                            value={draft.processing_days}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [w.stock_location_id]: {
                                  ...draft,
                                  processing_days: e.target.value,
                                },
                              }))
                            }
                          />
                        </Table.Cell>
                        <Table.Cell className="w-28">
                          <Input
                            type="number"
                            value={draft.low_stock_threshold}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [w.stock_location_id]: {
                                  ...draft,
                                  low_stock_threshold: e.target.value,
                                },
                              }))
                            }
                          />
                        </Table.Cell>
                        <Table.Cell>
                          <input
                            type="checkbox"
                            checked={draft.pickup_enabled}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [w.stock_location_id]: {
                                  ...draft,
                                  pickup_enabled: e.target.checked,
                                },
                              }))
                            }
                          />
                        </Table.Cell>
                        <Table.Cell className="text-right">
                          <Button
                            size="small"
                            variant="secondary"
                            onClick={() =>
                              saveMutation.mutate({
                                stock_location_id: w.stock_location_id,
                                location_name: w.location_name,
                                location_kind: w.location_kind,
                                processing_days:
                                  Number(draft.processing_days) || 1,
                                low_stock_threshold:
                                  Number(draft.low_stock_threshold) || 5,
                                pickup_enabled: draft.pickup_enabled,
                              })
                            }
                          >
                            Save
                          </Button>
                        </Table.Cell>
                      </Table.Row>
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
  label: "Warehouses",
  icon: MapPin,
});

export default WarehousesAdminPage;
