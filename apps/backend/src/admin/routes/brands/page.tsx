import { defineRouteConfig } from "@medusajs/admin-sdk";
import { Buildings, Plus, Trash } from "@medusajs/icons";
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
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChangeEvent, useState } from "react";
import { sdk } from "../../lib/client";

interface BrandDto {
  id: string;
  name: string;
  handle: string;
  logo_url: string | null;
  description: string | null;
  featured: boolean;
  sort_order: number;
  product_count: number;
  product_ids: string[];
}

const AdminBrandsPage = () => {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [featured, setFeatured] = useState(true);
  const [sortOrder, setSortOrder] = useState("10");
  const [uploading, setUploading] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-brands"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{
        brands: BrandDto[];
        count: number;
      }>("/admin/brands", { method: "GET" }),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").includes("403");

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setHandle("");
    setLogoUrl("");
    setDescription("");
    setFeatured(true);
    setSortOrder("10");
  };

  const loadBrand = (b: BrandDto) => {
    setEditingId(b.id);
    setName(b.name);
    setHandle(b.handle);
    setLogoUrl(b.logo_url || "");
    setDescription(b.description || "");
    setFeatured(Boolean(b.featured));
    setSortOrder(String(b.sort_order ?? 100));
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch<{ brand: BrandDto }>(
        editingId ? `/admin/brands/${editingId}` : "/admin/brands",
        {
          method: "POST",
          body: {
            name: name.trim(),
            handle: handle.trim() || undefined,
            logo_url: logoUrl.trim() || null,
            description: description.trim() || null,
            featured,
            sort_order: Number(sortOrder || 100),
          },
        }
      ),
    onSuccess: (res) => {
      toast.success(`Brand "${res.brand.name}" saved.`);
      queryClient.invalidateQueries({ queryKey: ["admin-brands"] });
      resetForm();
    },
    onError: (err: any) => toast.error(err?.message || "Failed to save brand."),
  });

  const backfillMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch<{ brands_created: number; products_linked: number }>(
        "/admin/brands/backfill",
        { method: "POST" }
      ),
    onSuccess: (res) => {
      toast.success(
        `Backfill synced: ${res.brands_created} created, ${res.products_linked} product links added.`
      );
      queryClient.invalidateQueries({ queryKey: ["admin-brands"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/brands/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Brand deleted.");
      queryClient.invalidateQueries({ queryKey: ["admin-brands"] });
      resetForm();
    },
  });

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { files } = await sdk.admin.upload.create({ files: [file] });
      if (files?.[0]?.url) {
        setLogoUrl(files[0].url);
        toast.success("Brand logo uploaded.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Logo upload failed.");
    } finally {
      setUploading(false);
    }
  };

  if (isForbidden) {
    return (
      <Container className="p-8" data-testid="brands-access-denied">
        <Heading level="h1" className="text-red-700">
          Access Blocked (403 Forbidden)
        </Heading>
        <Text size="small" className="mt-2 text-ui-fg-subtle">
          Brand Manager requires marketing_manager, catalogue_manager, merchandiser, supplier_manager, or super_admin role.
        </Text>
      </Container>
    );
  }

  return (
    <Container className="p-0 overflow-hidden" data-testid="admin-brands-page">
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
            CoreWave Catalogue &amp; Brand Stores
          </div>
          <Heading level="h1" className="text-white mt-1">
            Brand Manager
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            Manage Brand entities, Featured Brand Store homepage strip logos, sort order, and product links.
          </Text>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="small"
            disabled={backfillMutation.isPending}
            onClick={() => backfillMutation.mutate()}
          >
            Sync from Product Metadata
          </Button>
          <Button variant="secondary" size="small" onClick={resetForm}>
            <Plus /> New Brand
          </Button>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg border border-ui-border-base overflow-hidden">
          {isLoading ? (
            <div className="p-6 text-xs text-ui-fg-subtle">Loading brands...</div>
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Logo</Table.HeaderCell>
                  <Table.HeaderCell>Brand</Table.HeaderCell>
                  <Table.HeaderCell>SKUs</Table.HeaderCell>
                  <Table.HeaderCell>Featured</Table.HeaderCell>
                  <Table.HeaderCell>Order</Table.HeaderCell>
                  <Table.HeaderCell />
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {(data?.brands ?? []).map((b) => (
                  <Table.Row
                    key={b.id}
                    onClick={() => loadBrand(b)}
                    className={`cursor-pointer ${
                      editingId === b.id ? "bg-ui-bg-subtle" : ""
                    }`}
                  >
                    <Table.Cell>
                      {b.logo_url ? (
                        <img
                          src={b.logo_url}
                          alt={b.name}
                          className="h-7 w-14 object-contain rounded border border-ui-border-base bg-white p-0.5"
                        />
                      ) : (
                        <span className="inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-ui-bg-subtle">
                          Text Tile
                        </span>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      <div className="font-semibold text-xs">{b.name}</div>
                      <div className="font-mono text-[10px] text-ui-fg-subtle">
                        /{b.handle}
                      </div>
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">
                      {b.product_count}
                    </Table.Cell>
                    <Table.Cell>
                      <Badge color={b.featured ? "green" : "grey"}>
                        {b.featured ? "Featured" : "Standard"}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">{b.sort_order}</Table.Cell>
                    <Table.Cell className="text-right">
                      <Button
                        size="small"
                        variant="transparent"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          deleteMutation.mutate(b.id);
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
            {editingId ? `Edit Brand: ${name}` : "Create Brand"}
          </Heading>
          <div>
            <Label size="xsmall">Brand Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="CoreWave Graphics"
              data-testid="brand-name-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label size="xsmall">Handle</Label>
              <Input
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="corewave-graphics"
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
          <div>
            <Label size="xsmall">Logo URL (optional — Text Tile fallback when empty)</Label>
            <Input
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://... or upload below"
              data-testid="brand-logo-url-input"
            />
          </div>
          <div>
            <Label size="xsmall">Upload Brand Logo (PNG / SVG / WebP)</Label>
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              disabled={uploading}
              data-testid="brand-logo-file-input"
              className="block w-full text-xs text-ui-fg-subtle file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-ui-border-base file:text-xs file:font-semibold"
            />
          </div>
          {logoUrl && (
            <div className="p-2 rounded border border-ui-border-base bg-white flex items-center justify-between">
              <img src={logoUrl} alt="Preview" className="h-9 object-contain" />
              <Button
                size="small"
                variant="secondary"
                onClick={() => setLogoUrl("")}
              >
                Clear Logo
              </Button>
            </div>
          )}
          <div>
            <Label size="xsmall">Description</Label>
            <Textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              data-testid="brand-featured-checkbox"
            />
            <span>Feature in Homepage Brand Store Strip</span>
          </label>
          <Button
            className="w-full"
            disabled={saveMutation.isPending || !name.trim()}
            onClick={() => saveMutation.mutate()}
            data-testid="brand-save-button"
          >
            {saveMutation.isPending ? "Saving..." : "Save Brand"}
          </Button>
        </div>
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "Brands",
  icon: Buildings,
});

export default AdminBrandsPage;
