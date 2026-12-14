import { Plus, Trash } from "@medusajs/icons";
import {
  Badge,
  Button,
  Input,
  Label,
  Select,
  Switch,
  Table,
  Text,
  toast,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { sdk } from "../../../lib/client";
import type { AdminVariantOption, BundleDto } from "../types";

export function BundlesManager({
  variants,
}: {
  variants: AdminVariantOption[];
}) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [mode, setMode] = useState<"fixed" | "percent_off">("percent_off");
  const [bundlePrice, setBundlePrice] = useState("10");
  const [enabled, setEnabled] = useState(true);
  const [items, setItems] = useState<Array<{ product_variant_id: string; qty: number }>>(
    []
  );

  const { data, isLoading } = useQuery({
    queryKey: ["admin-merchandising-bundles"],
    queryFn: () =>
      sdk.client.fetch<{ bundles: BundleDto[]; count: number }>(
        "/admin/merchandising/bundles",
        { method: "GET" }
      ),
  });

  const variantById = useMemo(
    () => new Map(variants.map((v) => [v.id, v])),
    [variants]
  );

  const previewPricing = useMemo(() => {
    const retailTotal = items.reduce((sum, it) => {
      const unit = variantById.get(it.product_variant_id)?.unitPriceAud ?? 0;
      return sum + unit * it.qty;
    }, 0);
    const val = Number(bundlePrice) || 0;
    const finalTotal =
      mode === "fixed"
        ? Math.max(0, val)
        : Math.max(0, retailTotal * (1 - Math.min(95, val) / 100));
    return {
      retailTotal: retailTotal.toFixed(2),
      finalTotal: finalTotal.toFixed(2),
      savings: Math.max(0, retailTotal - finalTotal).toFixed(2),
    };
  }, [bundlePrice, items, mode, variantById]);

  const saveMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch("/admin/merchandising/bundles", {
        method: "POST",
        body: {
          name: name.trim(),
          description: description.trim() || null,
          bundle_price_mode: mode,
          bundle_price: Number(bundlePrice) || 0,
          enabled,
          items,
        },
      }),
    onSuccess: () => {
      toast.success("Bundle saved.");
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-bundles"],
      });
      setName("");
      setDescription("");
      setItems([]);
      setShowForm(false);
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to create bundle.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/merchandising/bundles/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      toast.success("Bundle deleted.");
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-bundles"],
      });
    },
  });

  const bundles = data?.bundles ?? [];

  return (
    <div className="flex flex-col gap-5" data-testid="bundles-manager">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <Text size="small" className="font-semibold text-ui-fg-base">
            Hardware Bundle Builder
          </Text>
          <Text size="xsmall" className="text-ui-fg-subtle">
            Combine N variants with fixed AUD or percentage savings; rendered on
            /au/deals and /au/collections/bundles.
          </Text>
        </div>
        <Button
          size="small"
          variant="primary"
          data-testid="add-bundle-button"
          onClick={() => {
            if (!showForm && items.length === 0 && variants.length >= 2) {
              setItems([
                { product_variant_id: variants[0].id, qty: 1 },
                { product_variant_id: variants[1].id, qty: 1 },
              ]);
            }
            setShowForm((p) => !p);
          }}
        >
          <Plus />
          {showForm ? "Close Builder" : "New Bundle"}
        </Button>
      </div>

      {showForm && (
        <div
          className="rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4 flex flex-col gap-4"
          data-testid="bundle-editor-form"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Bundle Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="AM5 Creator Power Bundle"
                data-testid="bundle-name-input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Pricing Mode</Label>
              <Select
                value={mode}
                onValueChange={(v) => setMode(v as any)}
              >
                <Select.Trigger data-testid="bundle-mode-select">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="percent_off">Percent Off (%)</Select.Item>
                  <Select.Item value="fixed">Fixed AUD Price ($)</Select.Item>
                </Select.Content>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">
                {mode === "fixed" ? "Bundle Price (AUD)" : "Discount (%)"}
              </Label>
              <Input
                type="number"
                value={bundlePrice}
                onChange={(e) => setBundlePrice(e.target.value)}
                data-testid="bundle-price-input"
              />
            </div>
            <div className="flex items-center gap-2 pt-5">
              <Switch
                checked={enabled}
                onCheckedChange={setEnabled}
                id="bundle-enabled-switch"
              />
              <Label htmlFor="bundle-enabled-switch" size="xsmall">
                Enabled
              </Label>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label size="xsmall">Bundle Component Variants</Label>
              <Button
                size="small"
                variant="secondary"
                disabled={variants.length === 0}
                onClick={() =>
                  variants[0] &&
                  setItems((prev) => [
                    ...prev,
                    { product_variant_id: variants[0].id, qty: 1 },
                  ])
                }
              >
                <Plus />
                Add Variant
              </Button>
            </div>

            {items.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 md:grid-cols-6 gap-2 items-center"
              >
                <div className="md:col-span-4">
                  <Select
                    value={item.product_variant_id}
                    onValueChange={(val) =>
                      setItems((prev) =>
                        prev.map((row, rIdx) =>
                          rIdx === idx
                            ? { ...row, product_variant_id: val }
                            : row
                        )
                      )
                    }
                  >
                    <Select.Trigger>
                      <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                      {variants.map((v) => (
                        <Select.Item key={v.id} value={v.id}>
                          {v.productTitle} — {v.title} ($
                          {v.unitPriceAud.toFixed(2)} AUD)
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select>
                </div>
                <Input
                  type="number"
                  min={1}
                  value={String(item.qty)}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row, rIdx) =>
                        rIdx === idx
                          ? { ...row, qty: Math.max(1, Number(e.target.value) || 1) }
                          : row
                      )
                    )
                  }
                />
                <Button
                  size="small"
                  variant="secondary"
                  onClick={() =>
                    setItems((prev) => prev.filter((_, rIdx) => rIdx !== idx))
                  }
                >
                  <Trash />
                </Button>
              </div>
            ))}
          </div>

          <div className="rounded border border-ui-border-base bg-ui-bg-base p-3 flex items-center justify-between flex-wrap gap-3">
            <Text size="xsmall" className="font-mono">
              Retail Sum: ${previewPricing.retailTotal} AUD · Bundle Price: $
              {previewPricing.finalTotal} AUD · Savings: $
              {previewPricing.savings} AUD
            </Text>
            <Button
              size="small"
              variant="primary"
              disabled={!name.trim() || items.length === 0}
              isLoading={saveMutation.isPending}
              data-testid="save-bundle-button"
              onClick={() => saveMutation.mutate()}
            >
              Save Bundle
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <Text size="small" className="text-ui-fg-subtle">
          Loading bundles...
        </Text>
      ) : (
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Bundle Name</Table.HeaderCell>
              <Table.HeaderCell>Mode</Table.HeaderCell>
              <Table.HeaderCell>Value</Table.HeaderCell>
              <Table.HeaderCell>Components</Table.HeaderCell>
              <Table.HeaderCell>Status</Table.HeaderCell>
              <Table.HeaderCell className="text-right">Actions</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {bundles.map((b) => (
              <Table.Row key={b.id}>
                <Table.Cell className="text-xs font-semibold">
                  {b.name}
                </Table.Cell>
                <Table.Cell>
                  <Badge size="2xsmall" color="blue">
                    {b.bundle_price_mode}
                  </Badge>
                </Table.Cell>
                <Table.Cell className="font-mono text-xs tabular-nums">
                  {b.bundle_price_mode === "fixed"
                    ? `$${Number(b.bundle_price).toFixed(2)} AUD`
                    : `${b.bundle_price}% OFF`}
                </Table.Cell>
                <Table.Cell className="font-mono text-xs tabular-nums">
                  {b.items?.length ?? 0} item(s)
                </Table.Cell>
                <Table.Cell>
                  <Badge size="2xsmall" color={b.enabled ? "green" : "grey"}>
                    {b.enabled ? "ENABLED" : "DISABLED"}
                  </Badge>
                </Table.Cell>
                <Table.Cell className="text-right">
                  <Button
                    size="small"
                    variant="secondary"
                    onClick={() => deleteMutation.mutate(b.id)}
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
  );
}
