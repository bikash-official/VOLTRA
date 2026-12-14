import { defineRouteConfig } from "@medusajs/admin-sdk";
import { FlyingBox } from "@medusajs/icons";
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

interface DispatchRuleRow {
  id: string;
  stock_location_id: string;
  location_name: string;
  location_kind: string;
  processing_days: number;
  carrier_transit_days_metro: number;
  carrier_transit_days_regional: number;
  carrier_transit_days_remote: number;
  pickup_enabled: boolean;
}

const DispatchRulesAdminPage = () => {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        processing_days: string;
        metro: string;
        regional: string;
        remote: string;
      }
    >
  >({});

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-dispatch-rules"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{
        dispatch_rules: DispatchRuleRow[];
        ttl_minutes: number;
        carrier_disclaimer: string;
      }>("/admin/dispatch-rules", { method: "GET" }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: {
      stock_location_id: string;
      processing_days: number;
      carrier_transit_days_metro: number;
      carrier_transit_days_regional: number;
      carrier_transit_days_remote: number;
    }) =>
      sdk.client.fetch("/admin/dispatch-rules", {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      toast.success("Dispatch-ETA rule updated.");
      queryClient.invalidateQueries({ queryKey: ["admin-dispatch-rules"] });
    },
    onError: (err: any) =>
      toast.error(err?.message || "Failed saving dispatch rule."),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "")
      .toLowerCase()
      .includes("forbidden");

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="dispatch-rules-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Dispatch rules require <code>inventory_manager</code> or{" "}
          <code>super_admin</code> role.
        </Text>
      </Container>
    );
  }

  const rules = data?.dispatch_rules ?? [];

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
              Server-Computed Dispatch &amp; Delivery ETA Calculator
            </p>
            <Heading className="font-sans font-bold text-white h1-core">
              Dispatch Rules &amp; Reservation TTL
            </Heading>
            <Text size="small" style={{ color: "#CBD5E1" }}>
              {data?.carrier_disclaimer ||
                "Configures location processing + supplier inbound ETA + AU carrier transit windows."}
            </Text>
          </div>
          <Badge color="green" className="font-mono">
            Cart Reservation TTL: {data?.ttl_minutes ?? 15} mins
          </Badge>
        </div>

        <div className="p-6">
          {isLoading ? (
            <Text size="small" className="text-ui-fg-subtle">
              Loading dispatch rules...
            </Text>
          ) : (
            <div className="rounded-lg border border-ui-border-base overflow-x-auto">
              <Table>
                <Table.Header>
                  <Table.Row>
                    <Table.HeaderCell>Hub</Table.HeaderCell>
                    <Table.HeaderCell>Handling (Days)</Table.HeaderCell>
                    <Table.HeaderCell>Metro AU (Days)</Table.HeaderCell>
                    <Table.HeaderCell>Regional AU (Days)</Table.HeaderCell>
                    <Table.HeaderCell>Remote AU (Days)</Table.HeaderCell>
                    <Table.HeaderCell className="text-right">
                      Save
                    </Table.HeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {rules.map((r) => {
                    const draft = drafts[r.stock_location_id] ?? {
                      processing_days: String(r.processing_days),
                      metro: String(r.carrier_transit_days_metro),
                      regional: String(r.carrier_transit_days_regional),
                      remote: String(r.carrier_transit_days_remote),
                    };
                    return (
                      <Table.Row key={r.stock_location_id}>
                        <Table.Cell className="text-xs font-medium">
                          {r.location_name}
                        </Table.Cell>
                        <Table.Cell className="w-28">
                          <Input
                            type="number"
                            value={draft.processing_days}
                            onChange={(e) =>
                              setDrafts((p) => ({
                                ...p,
                                [r.stock_location_id]: {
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
                            value={draft.metro}
                            onChange={(e) =>
                              setDrafts((p) => ({
                                ...p,
                                [r.stock_location_id]: {
                                  ...draft,
                                  metro: e.target.value,
                                },
                              }))
                            }
                          />
                        </Table.Cell>
                        <Table.Cell className="w-28">
                          <Input
                            type="number"
                            value={draft.regional}
                            onChange={(e) =>
                              setDrafts((p) => ({
                                ...p,
                                [r.stock_location_id]: {
                                  ...draft,
                                  regional: e.target.value,
                                },
                              }))
                            }
                          />
                        </Table.Cell>
                        <Table.Cell className="w-28">
                          <Input
                            type="number"
                            value={draft.remote}
                            onChange={(e) =>
                              setDrafts((p) => ({
                                ...p,
                                [r.stock_location_id]: {
                                  ...draft,
                                  remote: e.target.value,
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
                                stock_location_id: r.stock_location_id,
                                processing_days:
                                  Number(draft.processing_days) || 1,
                                carrier_transit_days_metro:
                                  Number(draft.metro) || 2,
                                carrier_transit_days_regional:
                                  Number(draft.regional) || 5,
                                carrier_transit_days_remote:
                                  Number(draft.remote) || 7,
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
  label: "Dispatch Rules",
  icon: FlyingBox,
});

export default DispatchRulesAdminPage;
