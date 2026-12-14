import { defineRouteConfig } from "@medusajs/admin-sdk";
import { Tools } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Table,
  Text,
  Toaster,
} from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { sdk } from "../../lib/client";

const STATUS_COLORS: Record<
  string,
  "grey" | "orange" | "blue" | "green" | "purple"
> = {
  pending: "grey",
  allocating_parts: "orange",
  in_assembly: "blue",
  testing: "purple",
  qc_approved: "green",
  ready_for_dispatch: "green",
};

const AssemblyAdminPage = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-assembly-work-orders"],
    queryFn: () =>
      sdk.client.fetch<{ work_orders: any[]; count: number }>(
        "/admin/assembly",
        {
          method: "GET",
        }
      ),
  });

  const storefrontUrl = "http://localhost:8000/admin/assembly";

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
              CoreWave Internal Operations
            </p>
            <Heading className="font-sans font-bold text-white h1-core">
              Workshop Assembly &amp; QC Work Orders
            </Heading>
            <Text size="small" style={{ color: "#CBD5E1" }}>
              Automatic Custom PC assembly queue triggered when PC Builder
              orders are placed.
            </Text>
          </div>
          <a href={storefrontUrl} target="_blank" rel="noreferrer">
            <Button variant="primary">Open Full Workshop Dashboard ↗</Button>
          </a>
        </div>

        <div className="p-6">
          {isLoading ? (
            <Text size="small" className="text-ui-fg-subtle">
              Loading work orders...
            </Text>
          ) : !data?.work_orders?.length ? (
            <Text size="small" className="text-ui-fg-subtle">
              No Custom PC assembly work orders recorded yet. Place an order from
              the CoreWave PC Builder storefront to generate a work order.
            </Text>
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Work Order</Table.HeaderCell>
                  <Table.HeaderCell>Order</Table.HeaderCell>
                  <Table.HeaderCell>Customer</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell>QC Approved By</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {data.work_orders.map((wo) => (
                  <Table.Row key={wo.id}>
                    <Table.Cell className="font-mono text-xs">
                      {wo.id}
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs tabular-nums">
                      #{wo.order_display_id ?? wo.order_id}
                    </Table.Cell>
                    <Table.Cell>
                      {wo.customer_name || wo.customer_email || "—"}
                    </Table.Cell>
                    <Table.Cell>
                      <Badge
                        color={STATUS_COLORS[wo.assembly_status] ?? "grey"}
                      >
                        {String(wo.assembly_status || "pending").replace(
                          /_/g,
                          " "
                        )}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="text-xs">
                      {wo.qc_approved_by || "Pending"}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          )}
        </div>
      </Container>
      <Toaster />
    </>
  );
};

export const config = defineRouteConfig({
  label: "Assembly & QC",
  icon: Tools,
});

export default AssemblyAdminPage;
