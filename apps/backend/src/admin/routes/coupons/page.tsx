import { defineRouteConfig } from "@medusajs/admin-sdk";
import { Plus, Tag, Trash } from "@medusajs/icons";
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
  toast,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface CouponRuleDto {
  id: string;
  code: string;
  description: string | null;
  type: "percent" | "fixed" | "free_shipping" | "buy_n_get";
  value: number;
  scope: "all" | "collection" | "brand" | "product" | "order_min";
  scope_target_ids: string[] | null;
  min_order_aud: number;
  buy_qty: number | null;
  get_qty: number | null;
  usage_limit: number | null;
  per_customer_limit: number | null;
  used_count: number;
  starts_at: string | null;
  ends_at: string | null;
  status: "active" | "paused" | "draft";
  effective_status?: string;
}

const AdminCouponsPage = () => {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<CouponRuleDto["type"]>("percent");
  const [value, setValue] = useState("10");
  const [scope, setScope] = useState<CouponRuleDto["scope"]>("all");
  const [targetsInput, setTargetsInput] = useState("");
  const [minOrderAud, setMinOrderAud] = useState("0");
  const [usageLimit, setUsageLimit] = useState("");
  const [perCustomerLimit, setPerCustomerLimit] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [status, setStatus] = useState<CouponRuleDto["status"]>("active");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-coupons"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{
        coupons: CouponRuleDto[];
        count: number;
        collections: Array<{ id: string; title: string; handle: string }>;
      }>("/admin/coupons", { method: "GET" }),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").includes("403");

  const resetForm = () => {
    setEditingId(null);
    setCode("");
    setDescription("");
    setType("percent");
    setValue("10");
    setScope("all");
    setTargetsInput("");
    setMinOrderAud("0");
    setUsageLimit("");
    setPerCustomerLimit("");
    setStartsAt("");
    setEndsAt("");
    setStatus("active");
  };

  const loadCoupon = (c: CouponRuleDto) => {
    setEditingId(c.id);
    setCode(c.code);
    setDescription(c.description || "");
    setType(c.type);
    setValue(String(c.value ?? 10));
    setScope(c.scope);
    setTargetsInput(
      Array.isArray(c.scope_target_ids) ? c.scope_target_ids.join(", ") : ""
    );
    setMinOrderAud(String(c.min_order_aud ?? 0));
    setUsageLimit(c.usage_limit ? String(c.usage_limit) : "");
    setPerCustomerLimit(c.per_customer_limit ? String(c.per_customer_limit) : "");
    setStartsAt(c.starts_at ? c.starts_at.slice(0, 16) : "");
    setEndsAt(c.ends_at ? c.ends_at.slice(0, 16) : "");
    setStatus(c.status);
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch<{ coupon: CouponRuleDto }>(
        editingId ? `/admin/coupons/${editingId}` : "/admin/coupons",
        {
          method: "POST",
          body: {
            code: code.trim().toUpperCase(),
            description: description.trim() || null,
            type,
            value: Number(value || 0),
            scope,
            scope_target_ids: targetsInput
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            min_order_aud: Number(minOrderAud || 0),
            usage_limit: usageLimit ? Number(usageLimit) : null,
            per_customer_limit: perCustomerLimit ? Number(perCustomerLimit) : null,
            starts_at: startsAt ? new Date(startsAt).toISOString() : null,
            ends_at: endsAt ? new Date(endsAt).toISOString() : null,
            status,
          },
        }
      ),
    onSuccess: (res) => {
      toast.success(`Coupon ${res.coupon.code} saved & synced.`);
      queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
      resetForm();
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to save coupon.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/coupons/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Coupon deleted.");
      queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
      resetForm();
    },
  });

  if (isForbidden) {
    return (
      <Container className="p-8" data-testid="coupons-access-denied">
        <Heading level="h1" className="text-red-700">
          Access Blocked (403 Forbidden)
        </Heading>
        <Text size="small" className="mt-2 text-ui-fg-subtle">
          Coupon management requires marketing_manager, merchandiser, or super_admin privileges.
        </Text>
      </Container>
    );
  }

  return (
    <Container className="p-0 overflow-hidden" data-testid="admin-coupons-page">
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
            CoreWave Marketing · Server-Enforced Promos
          </div>
          <Heading level="h1" className="text-white mt-1">
            Coupon &amp; Promo Code Manager
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            Create scoped promo codes (e.g. COMBO, WELCOME10) with expiry windows, min spend, and global/per-customer caps.
          </Text>
        </div>
        <Button variant="secondary" size="small" onClick={resetForm}>
          <Plus /> New Coupon
        </Button>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg border border-ui-border-base overflow-hidden">
          {isLoading ? (
            <div className="p-6 text-xs text-ui-fg-subtle">Loading coupons...</div>
          ) : (data?.coupons ?? []).length === 0 ? (
            <div className="p-6 text-center text-xs text-ui-fg-subtle">
              No coupons configured yet.
            </div>
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Code</Table.HeaderCell>
                  <Table.HeaderCell>Discount</Table.HeaderCell>
                  <Table.HeaderCell>Scope / Min</Table.HeaderCell>
                  <Table.HeaderCell>Usage</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell />
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {(data?.coupons ?? []).map((c) => (
                  <Table.Row
                    key={c.id}
                    onClick={() => loadCoupon(c)}
                    className={`cursor-pointer ${
                      editingId === c.id ? "bg-ui-bg-subtle" : ""
                    }`}
                  >
                    <Table.Cell className="font-mono font-bold text-xs">
                      {c.code}
                    </Table.Cell>
                    <Table.Cell className="text-xs font-mono">
                      {c.type === "percent"
                        ? `${c.value}%`
                        : c.type === "fixed"
                        ? `$${Number(c.value).toFixed(2)} AUD`
                        : c.type}
                    </Table.Cell>
                    <Table.Cell className="text-xs">
                      {c.scope}
                      {c.min_order_aud > 0 ? ` (Min $${c.min_order_aud})` : ""}
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">
                      {c.used_count} / {c.usage_limit ?? "∞"}
                    </Table.Cell>
                    <Table.Cell>
                      <Badge
                        color={
                          (c.effective_status || c.status) === "active"
                            ? "green"
                            : c.effective_status === "expired" ||
                              c.effective_status === "exhausted"
                            ? "red"
                            : "orange"
                        }
                      >
                        {c.effective_status || c.status}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="text-right">
                      <Button
                        size="small"
                        variant="transparent"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          deleteMutation.mutate(c.id);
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
          <Heading level="h2">{editingId ? `Edit ${code}` : "Create Coupon"}</Heading>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label size="xsmall">Promo Code</Label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="WELCOME10"
                data-testid="coupon-code-input"
              />
            </div>
            <div>
              <Label size="xsmall">Status</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as CouponRuleDto["status"])}
              >
                <Select.Trigger>
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="active">Active</Select.Item>
                  <Select.Item value="paused">Paused</Select.Item>
                  <Select.Item value="draft">Draft</Select.Item>
                </Select.Content>
              </Select>
            </div>
            <div>
              <Label size="xsmall">Discount Type</Label>
              <Select
                value={type}
                onValueChange={(v) => setType(v as CouponRuleDto["type"])}
              >
                <Select.Trigger>
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="percent">Percent Off (%)</Select.Item>
                  <Select.Item value="fixed">Fixed AUD ($)</Select.Item>
                  <Select.Item value="free_shipping">Free Shipping</Select.Item>
                  <Select.Item value="buy_n_get">Buy N Get M</Select.Item>
                </Select.Content>
              </Select>
            </div>
            <div>
              <Label size="xsmall">Value</Label>
              <Input
                type="number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                data-testid="coupon-value-input"
              />
            </div>
            <div>
              <Label size="xsmall">Scope</Label>
              <Select
                value={scope}
                onValueChange={(v) => setScope(v as CouponRuleDto["scope"])}
              >
                <Select.Trigger>
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="all">All Store Products</Select.Item>
                  <Select.Item value="collection">Collection ID(s)</Select.Item>
                  <Select.Item value="brand">Brand Handle(s)</Select.Item>
                  <Select.Item value="product">Product ID(s)</Select.Item>
                  <Select.Item value="order_min">Min Order Total</Select.Item>
                </Select.Content>
              </Select>
            </div>
            <div>
              <Label size="xsmall">Min Order (AUD)</Label>
              <Input
                type="number"
                value={minOrderAud}
                onChange={(e) => setMinOrderAud(e.target.value)}
                data-testid="coupon-min-order-input"
              />
            </div>
            <div>
              <Label size="xsmall">Global Usage Limit</Label>
              <Input
                type="number"
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                placeholder="Unlimited"
                data-testid="coupon-usage-limit-input"
              />
            </div>
            <div>
              <Label size="xsmall">Per-Customer Limit</Label>
              <Input
                type="number"
                value={perCustomerLimit}
                onChange={(e) => setPerCustomerLimit(e.target.value)}
                placeholder="Unlimited"
                data-testid="coupon-customer-limit-input"
              />
            </div>
            <div>
              <Label size="xsmall">Starts At</Label>
              <Input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </div>
            <div>
              <Label size="xsmall">Ends At</Label>
              <Input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </div>
          </div>

          {scope !== "all" && scope !== "order_min" && (
            <div>
              <Label size="xsmall">Scope Target IDs / Handles (comma-separated)</Label>
              <Input
                value={targetsInput}
                onChange={(e) => setTargetsInput(e.target.value)}
                placeholder="pcol_... or corewave-graphics"
              />
              {scope === "collection" && (data?.collections?.length ?? 0) > 0 && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {data?.collections.slice(0, 6).map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => setTargetsInput(col.id)}
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-ui-bg-subtle border border-ui-border-base"
                    >
                      {col.handle}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <Label size="xsmall">Description</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Save 10% across CoreWave AU hardware"
            />
          </div>

          <Button
            className="w-full"
            disabled={saveMutation.isPending || !code.trim()}
            onClick={() => saveMutation.mutate()}
            data-testid="coupon-save-button"
          >
            {saveMutation.isPending ? "Saving..." : "Save & Sync Coupon"}
          </Button>
        </div>
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "Coupons",
  icon: Tag,
});

export default AdminCouponsPage;
