import { defineRouteConfig } from "@medusajs/admin-sdk";
import { Plus, Tools, Trash } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Input,
  Label,
  Select,
  Table,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface PrebuiltBomRow {
  product_variant_id: string;
  slot: string;
  qty: number;
  required?: boolean;
  sku?: string | null;
  product_title?: string;
}

interface PrebuiltRecipeDto {
  id: string;
  name: string;
  handle: string;
  category: "gaming" | "workstation" | "office";
  description: string | null;
  hero_image: string | null;
  base_price_aud: number;
  assembly_service_fee: number;
  total_price_aud?: number;
  warranty_months: number;
  status: "draft" | "published";
  product_id: string | null;
  variant_id: string | null;
  items: PrebuiltBomRow[];
}

interface VariantOptionDto {
  id: string;
  sku: string;
  label: string;
  category_handle: string | null;
}

const DEFAULT_SLOT_OPTIONS = [
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "storage",
  "case",
  "cooler",
  "psu",
  "component",
];

const AdminPrebuiltsPage = () => {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<PrebuiltRecipeDto["category"]>("gaming");
  const [description, setDescription] = useState("");
  const [heroImage, setHeroImage] = useState("");
  const [basePriceAud, setBasePriceAud] = useState("2199");
  const [assemblyFee, setAssemblyFee] = useState("149");
  const [warrantyMonths, setWarrantyMonths] = useState("36");
  const [bomItems, setBomItems] = useState<PrebuiltBomRow[]>([]);

  const [newVariantId, setNewVariantId] = useState("");
  const [newSlot, setNewSlot] = useState("cpu");
  const [newQty, setNewQty] = useState("1");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-prebuilts"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{
        recipes: PrebuiltRecipeDto[];
        count: number;
        variants: VariantOptionDto[];
      }>("/admin/prebuilts", { method: "GET" }),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").includes("403");

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCategory("gaming");
    setDescription("");
    setHeroImage("");
    setBasePriceAud("2199");
    setAssemblyFee("149");
    setWarrantyMonths("36");
    setBomItems([]);
  };

  const loadRecipe = (r: PrebuiltRecipeDto) => {
    setEditingId(r.id);
    setName(r.name);
    setCategory(r.category);
    setDescription(r.description || "");
    setHeroImage(r.hero_image || "");
    setBasePriceAud(String(r.base_price_aud ?? 0));
    setAssemblyFee(String(r.assembly_service_fee ?? 99));
    setWarrantyMonths(String(r.warranty_months ?? 24));
    setBomItems(r.items ?? []);
  };

  const addBomRow = () => {
    const vid = newVariantId || data?.variants?.[0]?.id;
    if (!vid) return;
    const found = data?.variants?.find((v) => v.id === vid);
    setBomItems((prev) => [
      ...prev,
      {
        product_variant_id: vid,
        slot: newSlot,
        qty: Math.max(1, Number(newQty || 1)),
        required: true,
        sku: found?.sku ?? null,
        product_title: found?.label ?? vid,
      },
    ]);
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch<{ recipe: PrebuiltRecipeDto }>(
        editingId ? `/admin/prebuilts/${editingId}` : "/admin/prebuilts",
        {
          method: "POST",
          body: {
            name: name.trim(),
            category,
            description: description.trim() || null,
            hero_image: heroImage.trim() || null,
            base_price_aud: Number(basePriceAud || 0),
            assembly_service_fee: Number(assemblyFee || 0),
            warranty_months: Number(warrantyMonths || 24),
            items: bomItems.map((i) => ({
              product_variant_id: i.product_variant_id,
              slot: i.slot,
              qty: i.qty,
              required: i.required !== false,
            })),
          },
        }
      ),
    onSuccess: (res) => {
      toast.success(`Recipe "${res.recipe.name}" saved.`);
      queryClient.invalidateQueries({ queryKey: ["admin-prebuilts"] });
      loadRecipe(res.recipe);
    },
    onError: (err: any) =>
      toast.error(err?.message || "Failed to save prebuilt recipe."),
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch<{ recipe: PrebuiltRecipeDto }>(
        `/admin/prebuilts/${id}/publish`,
        { method: "POST" }
      ),
    onSuccess: (res) => {
      toast.success(
        `Published "${res.recipe.name}" to storefront Gaming PCs collection!`
      );
      queryClient.invalidateQueries({ queryKey: ["admin-prebuilts"] });
      loadRecipe(res.recipe);
    },
    onError: (err: any) => toast.error(err?.message || "Publish failed."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/prebuilts/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Prebuilt recipe deleted.");
      queryClient.invalidateQueries({ queryKey: ["admin-prebuilts"] });
      resetForm();
    },
  });

  if (isForbidden) {
    return (
      <Container className="p-8" data-testid="prebuilts-access-denied">
        <Heading level="h1" className="text-red-700">
          Access Blocked (403 Forbidden)
        </Heading>
        <Text size="small" className="mt-2 text-ui-fg-subtle">
          Prebuilt Recipe Manager requires marketing_manager, catalogue_manager, or super_admin privileges.
        </Text>
      </Container>
    );
  }

  const totalPreviewAud =
    Number(basePriceAud || 0) + Number(assemblyFee || 0);

  return (
    <Container className="p-0 overflow-hidden" data-testid="admin-prebuilts-page">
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
            CoreWave BOM · Atomic Prebuilt Systems
          </div>
          <Heading level="h1" className="text-white mt-1">
            Prebuilt Recipe &amp; BOM Manager
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            Define workshop PC builds, publish virtual SKUs to /au/collections/gaming-pcs, and trigger atomic reservations &amp; Workshop QC work orders.
          </Text>
        </div>
        <Button variant="secondary" size="small" onClick={resetForm}>
          <Plus /> New Prebuilt Recipe
        </Button>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-lg border border-ui-border-base overflow-hidden">
          {isLoading ? (
            <div className="p-6 text-xs text-ui-fg-subtle">Loading recipes...</div>
          ) : (data?.recipes ?? []).length === 0 ? (
            <div className="p-6 text-center text-xs text-ui-fg-subtle">
              No prebuilt recipes defined yet.
            </div>
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Build</Table.HeaderCell>
                  <Table.HeaderCell>AUD Total</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell className="text-right">Action</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {(data?.recipes ?? []).map((r) => (
                  <Table.Row
                    key={r.id}
                    onClick={() => loadRecipe(r)}
                    className={`cursor-pointer ${
                      editingId === r.id ? "bg-ui-bg-subtle" : ""
                    }`}
                  >
                    <Table.Cell>
                      <div className="font-semibold text-xs">{r.name}</div>
                      <div className="font-mono text-[10px] text-ui-fg-subtle">
                        {r.category} · {r.items?.length ?? 0} components
                      </div>
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">
                      ${Number(r.total_price_aud ?? r.base_price_aud).toFixed(2)}
                    </Table.Cell>
                    <Table.Cell>
                      <Badge
                        color={r.status === "published" ? "green" : "orange"}
                      >
                        {r.status}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="text-right space-x-1">
                      <Button
                        size="small"
                        variant="secondary"
                        disabled={publishMutation.isPending}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          publishMutation.mutate(r.id);
                        }}
                        data-testid={`publish-prebuilt-${r.handle}`}
                      >
                        {r.status === "published" ? "Sync" : "Publish"}
                      </Button>
                      <Button
                        size="small"
                        variant="transparent"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          deleteMutation.mutate(r.id);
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

        <div className="lg:col-span-7 rounded-lg border border-ui-border-base p-5 space-y-4">
          <div className="flex items-center justify-between">
            <Heading level="h2">
              {editingId ? `Edit Recipe: ${name}` : "Create Prebuilt Recipe"}
            </Heading>
            <div className="font-mono text-xs font-bold text-cyan-800">
              Total Retail: ${totalPreviewAud.toFixed(2)} AUD (Incl. GST)
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label size="xsmall">Recipe Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="CoreWave Titan RTX Gaming PC"
                data-testid="prebuilt-name-input"
              />
            </div>
            <div>
              <Label size="xsmall">Category</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as PrebuiltRecipeDto["category"])}
              >
                <Select.Trigger>
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="gaming">Gaming</Select.Item>
                  <Select.Item value="workstation">Workstation</Select.Item>
                  <Select.Item value="office">Office</Select.Item>
                </Select.Content>
              </Select>
            </div>
            <div>
              <Label size="xsmall">Base Parts Price (AUD)</Label>
              <Input
                type="number"
                value={basePriceAud}
                onChange={(e) => setBasePriceAud(e.target.value)}
                data-testid="prebuilt-price-input"
              />
            </div>
            <div>
              <Label size="xsmall">Sydney Assembly Fee (AUD)</Label>
              <Input
                type="number"
                value={assemblyFee}
                onChange={(e) => setAssemblyFee(e.target.value)}
              />
            </div>
            <div>
              <Label size="xsmall">Warranty (Months)</Label>
              <Input
                type="number"
                value={warrantyMonths}
                onChange={(e) => setWarrantyMonths(e.target.value)}
              />
            </div>
            <div>
              <Label size="xsmall">Hero Image URL</Label>
              <Input
                value={heroImage}
                onChange={(e) => setHeroImage(e.target.value)}
                placeholder="https://images.unsplash.com/..."
              />
            </div>
          </div>

          <div>
            <Label size="xsmall">Build Description</Label>
            <Textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Turnkey desktop prebuilt assembled and burn-in tested at Sydney Hub."
            />
          </div>

          <div className="border-t border-ui-border-base pt-3 space-y-2">
            <Label size="xsmall">Bill of Materials (BOM Components)</Label>
            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={newSlot}
                onChange={(e) => setNewSlot(e.target.value)}
                className="h-8 rounded-md border border-ui-border-base bg-white px-2 text-xs font-mono"
              >
                {DEFAULT_SLOT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={newVariantId || data?.variants?.[0]?.id || ""}
                onChange={(e) => setNewVariantId(e.target.value)}
                className="h-8 flex-1 min-w-[200px] rounded-md border border-ui-border-base bg-white px-2 text-xs"
              >
                {(data?.variants ?? []).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} ({v.sku})
                  </option>
                ))}
              </select>
              <Input
                type="number"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                className="w-16"
              />
              <Button size="small" variant="secondary" onClick={addBomRow}>
                Add Part
              </Button>
            </div>

            {bomItems.length > 0 && (
              <div className="rounded border border-ui-border-base divide-y">
                {bomItems.map((item, idx) => (
                  <div
                    key={`${item.product_variant_id}-${idx}`}
                    className="flex items-center justify-between px-3 py-1.5 text-xs"
                  >
                    <div>
                      <span className="font-mono uppercase font-bold text-cyan-800 mr-2">
                        {item.slot}
                      </span>
                      <span>{item.product_title || item.product_variant_id}</span>
                      <span className="font-mono text-ui-fg-subtle ml-2">
                        × {item.qty}
                      </span>
                    </div>
                    <Button
                      size="small"
                      variant="transparent"
                      onClick={() =>
                        setBomItems((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              disabled={saveMutation.isPending || !name.trim() || bomItems.length === 0}
              onClick={() => saveMutation.mutate()}
              data-testid="prebuilt-save-button"
            >
              {saveMutation.isPending ? "Saving..." : "Save BOM Recipe"}
            </Button>
            {editingId && (
              <Button
                disabled={publishMutation.isPending}
                onClick={() => publishMutation.mutate(editingId)}
                data-testid="prebuilt-publish-button"
              >
                {publishMutation.isPending ? "Publishing..." : "Publish to Store"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "Prebuilts",
  icon: Tools,
});

export default AdminPrebuiltsPage;
