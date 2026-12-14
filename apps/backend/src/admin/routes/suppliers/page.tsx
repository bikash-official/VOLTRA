import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ArrowDownTray, Buildings } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Input,
  Label,
  Table,
  Text,
  Textarea,
  toast,
  Toaster,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface SupplierRow {
  id: string;
  name: string;
  code: string;
  lead_time_days: number;
  currency: string;
  status: "active" | "paused" | "archived";
  api_adapter: string;
  contacts: { email?: string; phone?: string; account_manager?: string } | null;
  product_count: number;
}

interface SuppliersResponse {
  suppliers: SupplierRow[];
  adapter_info: {
    id: string;
    is_live: boolean;
    disclaimer: string;
  };
}

interface SupplierDetailResponse {
  supplier: SupplierRow;
  products: Array<{
    id: string;
    supplier_sku: string;
    product_variant_id: string;
    supplier_cost: number;
    supplier_availability: "in_stock" | "limited" | "out_of_stock";
    supplier_eta_days: number | null;
    last_feed_sync_at: string | null;
    is_dev_stub: boolean;
    variant: {
      id: string;
      sku: string | null;
      title: string;
      product?: { id: string; title: string };
    } | null;
  }>;
}

const SuppliersAdminPage = () => {
  const queryClient = useQueryClient();
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>("");
  const [newSupplier, setNewSupplier] = useState({
    name: "",
    code: "",
    lead_time_days: "3",
    email: "",
  });
  const [skuForm, setSkuForm] = useState({
    product_variant_id: "",
    supplier_sku: "",
    supplier_cost: "0",
    supplier_availability: "in_stock",
    supplier_eta_days: "4",
  });
  const [csvImportText, setCsvImportText] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-suppliers"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<SuppliersResponse>("/admin/suppliers", {
        method: "GET",
      }),
  });

  const activeSupplierId =
    selectedSupplierId || data?.suppliers?.[0]?.id || "";

  const { data: detailData } = useQuery({
    queryKey: ["admin-supplier-detail", activeSupplierId],
    enabled: Boolean(activeSupplierId),
    retry: false,
    queryFn: () =>
      sdk.client.fetch<SupplierDetailResponse>(
        `/admin/suppliers/${activeSupplierId}`,
        { method: "GET" }
      ),
  });

  const { data: productsLookup } = useQuery({
    queryKey: ["admin-supplier-variants-lookup"],
    enabled: !error,
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{ products: any[] }>(
        "/admin/products?limit=100&fields=id,title,variants.id,variants.sku,variants.title",
        { method: "GET" }
      ),
  });

  const createSupplierMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch("/admin/suppliers", {
        method: "POST",
        body: {
          name: newSupplier.name,
          code: newSupplier.code,
          lead_time_days: Number(newSupplier.lead_time_days) || 3,
          contacts: newSupplier.email ? { email: newSupplier.email } : null,
          status: "active",
        },
      }),
    onSuccess: () => {
      toast.success("Supplier saved.");
      setNewSupplier({ name: "", code: "", lead_time_days: "3", email: "" });
      queryClient.invalidateQueries({ queryKey: ["admin-suppliers"] });
    },
    onError: (err: any) => toast.error(err?.message || "Failed saving supplier."),
  });

  const mapSkuMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch(`/admin/suppliers/${activeSupplierId}/products`, {
        method: "POST",
        body: {
          product_variant_id: skuForm.product_variant_id,
          supplier_sku: skuForm.supplier_sku,
          supplier_cost: Number(skuForm.supplier_cost) || 0,
          supplier_availability: skuForm.supplier_availability,
          supplier_eta_days:
            skuForm.supplier_eta_days === ""
              ? null
              : Number(skuForm.supplier_eta_days),
        },
      }),
    onSuccess: () => {
      toast.success("Supplier SKU mapping saved.");
      queryClient.invalidateQueries({ queryKey: ["admin-suppliers"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-supplier-detail", activeSupplierId],
      });
    },
    onError: (err: any) =>
      toast.error(err?.message || "Failed mapping supplier SKU."),
  });

  const syncStubMutation = useMutation({
    mutationFn: (supplierId: string) =>
      sdk.client.fetch<{ disclaimer: string; updated_count: number }>(
        `/admin/suppliers/${supplierId}/sync-stub`,
        { method: "POST" }
      ),
    onSuccess: (res) => {
      toast.success(
        `Dev Stub Sync updated ${res.updated_count} SKUs (non-live development feed).`
      );
      queryClient.invalidateQueries({
        queryKey: ["admin-supplier-detail", activeSupplierId],
      });
    },
    onError: (err: any) => toast.error(err?.message || "Stub sync failed."),
  });

  const importCsvMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch<{ count: number }>("/admin/suppliers/catalog/import", {
        method: "POST",
        body: { csv: csvImportText },
      }),
    onSuccess: (res) => {
      toast.success(`Imported ${res.count} supplier catalogue rows.`);
      setCsvImportText("");
      queryClient.invalidateQueries({ queryKey: ["admin-suppliers"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-supplier-detail", activeSupplierId],
      });
    },
    onError: (err: any) => toast.error(err?.message || "CSV import failed."),
  });

  const handleExportCsv = async () => {
    try {
      const res = await fetch("/admin/suppliers/catalog/export", {
        method: "GET",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Export failed (${res.status})`);
      const csv = await res.text();
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "corewave-supplier-catalog.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Downloaded supplier catalogue CSV.");
    } catch (err: any) {
      toast.error(err?.message || "CSV export failed.");
    }
  };

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "")
      .toLowerCase()
      .includes("forbidden");

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="suppliers-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Supplier management requires <code>supplier_manager</code>,{" "}
          <code>purchasing_manager</code>, or <code>super_admin</code> role.
        </Text>
      </Container>
    );
  }

  const allVariants: Array<{ id: string; label: string }> = [];
  for (const prod of productsLookup?.products ?? []) {
    for (const v of prod.variants ?? []) {
      allVariants.push({
        id: v.id,
        label: `${prod.title} — ${v.title} (${v.sku || v.id})`,
      });
    }
  }

  const suppliers = data?.suppliers ?? [];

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
              CoreWave Supplier &amp; Distributor Network
            </p>
            <Heading className="font-sans font-bold text-white h1-core">
              Suppliers &amp; SKU Feed Mapping
            </Heading>
            <Text size="small" style={{ color: "#CBD5E1" }}>
              {data?.adapter_info?.disclaimer ||
                "Development stub adapter & CSV import/export feeding supplier ETAs."}
            </Text>
          </div>
          <div className="flex items-center gap-2">
            <Badge color="orange" className="font-mono">
              Dev-Only Stub Feed
            </Badge>
            <Button size="small" variant="secondary" onClick={handleExportCsv}>
              <ArrowDownTray className="mr-1" />
              Export CSV
            </Button>
          </div>
        </div>

        <div className="p-6 space-y-8">
          {/* Add Supplier */}
          <section className="rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4 space-y-3">
            <Heading level="h3" className="font-sans font-semibold text-sm">
              Register / Update Supplier
            </Heading>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <div>
                <Label size="xsmall">Supplier Name</Label>
                <Input
                  placeholder="Synnex Australia"
                  value={newSupplier.name}
                  onChange={(e) =>
                    setNewSupplier((s) => ({ ...s, name: e.target.value }))
                  }
                />
              </div>
              <div>
                <Label size="xsmall">Code</Label>
                <Input
                  placeholder="CW-SUP-NEW"
                  value={newSupplier.code}
                  onChange={(e) =>
                    setNewSupplier((s) => ({ ...s, code: e.target.value }))
                  }
                />
              </div>
              <div>
                <Label size="xsmall">Lead Time (Days)</Label>
                <Input
                  type="number"
                  value={newSupplier.lead_time_days}
                  onChange={(e) =>
                    setNewSupplier((s) => ({
                      ...s,
                      lead_time_days: e.target.value,
                    }))
                  }
                />
              </div>
              <div>
                <Label size="xsmall">Contact Email</Label>
                <Input
                  placeholder="orders@supplier.example"
                  value={newSupplier.email}
                  onChange={(e) =>
                    setNewSupplier((s) => ({ ...s, email: e.target.value }))
                  }
                />
              </div>
              <Button
                disabled={
                  !newSupplier.name.trim() ||
                  !newSupplier.code.trim() ||
                  createSupplierMutation.isPending
                }
                onClick={() => createSupplierMutation.mutate()}
              >
                Save Supplier
              </Button>
            </div>
          </section>

          {/* Suppliers Table */}
          <section>
            <Heading level="h2" className="font-sans font-semibold mb-3">
              Active Suppliers
            </Heading>
            {isLoading ? (
              <Text size="small" className="text-ui-fg-subtle">
                Loading suppliers...
              </Text>
            ) : (
              <div className="rounded-lg border border-ui-border-base overflow-x-auto">
                <Table>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell>Code</Table.HeaderCell>
                      <Table.HeaderCell>Name</Table.HeaderCell>
                      <Table.HeaderCell>Lead Time</Table.HeaderCell>
                      <Table.HeaderCell>Mapped SKUs</Table.HeaderCell>
                      <Table.HeaderCell>Adapter</Table.HeaderCell>
                      <Table.HeaderCell className="text-right">
                        Actions
                      </Table.HeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {suppliers.map((sup) => (
                      <Table.Row
                        key={sup.id}
                        className={
                          sup.id === activeSupplierId
                            ? "bg-ui-bg-subtle/80"
                            : undefined
                        }
                      >
                        <Table.Cell className="font-mono text-xs font-semibold">
                          {sup.code}
                        </Table.Cell>
                        <Table.Cell>{sup.name}</Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {sup.lead_time_days}d
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {sup.product_count}
                        </Table.Cell>
                        <Table.Cell>
                          <Badge color="orange" className="font-mono">
                            {sup.api_adapter} (stub)
                          </Badge>
                        </Table.Cell>
                        <Table.Cell className="text-right space-x-2">
                          <Button
                            size="small"
                            variant="secondary"
                            onClick={() => setSelectedSupplierId(sup.id)}
                          >
                            Catalogue
                          </Button>
                          <Button
                            size="small"
                            variant="transparent"
                            disabled={syncStubMutation.isPending}
                            onClick={() => syncStubMutation.mutate(sup.id)}
                          >
                            Sync Stub
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table>
              </div>
            )}
          </section>

          {/* Selected Supplier SKUs */}
          {detailData?.supplier && (
            <section className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <Heading level="h2" className="font-sans font-semibold">
                  {detailData.supplier.name} — Mapped Variant Catalogue
                </Heading>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-6 gap-3 rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4 items-end">
                <div className="md:col-span-2">
                  <Label size="xsmall">Variant</Label>
                  <select
                    className="w-full rounded-md border border-ui-border-base bg-ui-bg-field px-2.5 py-1.5 text-xs"
                    value={skuForm.product_variant_id}
                    onChange={(e) =>
                      setSkuForm((f) => ({
                        ...f,
                        product_variant_id: e.target.value,
                      }))
                    }
                  >
                    <option value="">Select variant...</option>
                    {allVariants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label size="xsmall">Supplier SKU</Label>
                  <Input
                    placeholder="SYN-SKU-01"
                    value={skuForm.supplier_sku}
                    onChange={(e) =>
                      setSkuForm((f) => ({ ...f, supplier_sku: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <Label size="xsmall">Cost (AUD)</Label>
                  <Input
                    type="number"
                    value={skuForm.supplier_cost}
                    onChange={(e) =>
                      setSkuForm((f) => ({
                        ...f,
                        supplier_cost: e.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <Label size="xsmall">Avail / ETA Days</Label>
                  <div className="flex gap-1.5">
                    <select
                      className="rounded-md border border-ui-border-base bg-ui-bg-field px-2 py-1.5 text-xs"
                      value={skuForm.supplier_availability}
                      onChange={(e) =>
                        setSkuForm((f) => ({
                          ...f,
                          supplier_availability: e.target.value,
                        }))
                      }
                    >
                      <option value="in_stock">in_stock</option>
                      <option value="limited">limited</option>
                      <option value="out_of_stock">out_of_stock</option>
                    </select>
                    <Input
                      type="number"
                      className="w-16"
                      value={skuForm.supplier_eta_days}
                      onChange={(e) =>
                        setSkuForm((f) => ({
                          ...f,
                          supplier_eta_days: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
                <Button
                  disabled={
                    !skuForm.product_variant_id ||
                    !skuForm.supplier_sku.trim() ||
                    mapSkuMutation.isPending
                  }
                  onClick={() => mapSkuMutation.mutate()}
                >
                  Map SKU
                </Button>
              </div>

              <div className="rounded-lg border border-ui-border-base overflow-x-auto">
                <Table>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell>Supplier SKU</Table.HeaderCell>
                      <Table.HeaderCell>CoreWave Variant</Table.HeaderCell>
                      <Table.HeaderCell>Cost (AUD)</Table.HeaderCell>
                      <Table.HeaderCell>Availability</Table.HeaderCell>
                      <Table.HeaderCell>ETA (Days)</Table.HeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {detailData.products.map((sp) => (
                      <Table.Row key={sp.id}>
                        <Table.Cell className="font-mono text-xs">
                          {sp.supplier_sku}
                        </Table.Cell>
                        <Table.Cell className="text-xs">
                          <div className="font-medium">
                            {sp.variant?.product?.title || sp.product_variant_id}
                          </div>
                          <div className="font-mono text-[11px] text-ui-fg-subtle">
                            {sp.variant?.sku || sp.product_variant_id}
                          </div>
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs tabular-nums">
                          ${sp.supplier_cost.toLocaleString("en-AU")} AUD
                        </Table.Cell>
                        <Table.Cell>
                          <Badge
                            color={
                              sp.supplier_availability === "in_stock"
                                ? "green"
                                : sp.supplier_availability === "limited"
                                  ? "orange"
                                  : "red"
                            }
                            className="font-mono"
                          >
                            {sp.supplier_availability}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell className="font-mono text-xs">
                          {sp.supplier_eta_days !== null
                            ? `${sp.supplier_eta_days} days`
                            : "Unknown"}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table>
              </div>
            </section>
          )}

          {/* CSV Import */}
          <section className="rounded-lg border border-ui-border-base p-4 space-y-2">
            <Heading level="h3" className="font-sans font-semibold text-sm">
              Import Supplier Catalogue CSV
            </Heading>
            <Text size="xsmall" className="text-ui-fg-subtle">
              Required headers: <code>supplier_code,supplier_sku,product_variant_id,supplier_cost,supplier_availability,supplier_eta_days</code>
            </Text>
            <Textarea
              rows={3}
              placeholder="supplier_code,supplier_sku,product_variant_id,supplier_cost,supplier_availability,supplier_eta_days"
              value={csvImportText}
              onChange={(e) => setCsvImportText(e.target.value)}
            />
            <Button
              size="small"
              variant="secondary"
              disabled={!csvImportText.trim() || importCsvMutation.isPending}
              onClick={() => importCsvMutation.mutate()}
            >
              Import CSV Rows
            </Button>
          </section>
        </div>
      </Container>
      <Toaster />
    </>
  );
};

export const config = defineRouteConfig({
  label: "Suppliers",
  icon: Buildings,
});

export default SuppliersAdminPage;
