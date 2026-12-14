import { Plus, Trash } from "@medusajs/icons";
import {
  Badge,
  Button,
  Input,
  Label,
  Select,
  Table,
  Text,
  toast,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChangeEvent, useState } from "react";
import { sdk } from "../../../lib/client";
import type { AdminCollectionOption, CampaignDto } from "../types";

export function CampaignsManager({
  collections,
}: {
  collections: AdminCollectionOption[];
}) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<CampaignDto["type"]>("flash_deal");
  const [status, setStatus] = useState<CampaignDto["status"]>("active");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [priority, setPriority] = useState("10");
  const [badgeLabel, setBadgeLabel] = useState("FLASH DEAL");
  const [headline, setHeadline] = useState("");
  const [subcopy, setSubcopy] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Shop Flash Deals");
  const [ctaHref, setCtaHref] = useState("/collections/flash-deals");
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [ruleType, setRuleType] = useState<"percent" | "fixed" | "buy_n_get_m">(
    "percent"
  );
  const [ruleValue, setRuleValue] = useState("15");
  const [collectionId, setCollectionId] = useState("");
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-merchandising-campaigns"],
    queryFn: () =>
      sdk.client.fetch<{ campaigns: CampaignDto[]; count: number }>(
        "/admin/merchandising/campaigns",
        { method: "GET" }
      ),
  });

  const campaigns = data?.campaigns ?? [];

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setType("flash_deal");
    setStatus("active");
    setStartsAt("");
    setEndsAt("");
    setPriority("10");
    setBadgeLabel("FLASH DEAL");
    setHeadline("");
    setSubcopy("");
    setCtaLabel("Shop Flash Deals");
    setCtaHref("/collections/flash-deals");
    setBannerImageUrl("");
    setPromoCode("");
    setRuleType("percent");
    setRuleValue("15");
    setCollectionId("");
  };

  const openEdit = (c: CampaignDto) => {
    setEditingId(c.id);
    setName(c.name);
    setType(c.type);
    setStatus(c.status);
    setStartsAt(c.starts_at ? c.starts_at.slice(0, 16) : "");
    setEndsAt(c.ends_at ? c.ends_at.slice(0, 16) : "");
    setPriority(String(c.priority ?? 10));
    setBadgeLabel(c.badge_label || "");
    setHeadline(c.headline || "");
    setSubcopy(c.subcopy || "");
    setCtaLabel(c.cta_label || "");
    setCtaHref(c.cta_href || "");
    setBannerImageUrl(c.banner_image_url || "");
    setPromoCode(c.promo_code || "");
    setRuleType(c.discount_rule?.type ?? "percent");
    setRuleValue(String(c.discount_rule?.value ?? 0));
    setCollectionId(c.collection_id || "");
    setShowForm(true);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const numericVal = Number(ruleValue);
      const payload = {
        name: name.trim(),
        type,
        status,
        starts_at: startsAt ? new Date(startsAt).toISOString() : null,
        ends_at: endsAt ? new Date(endsAt).toISOString() : null,
        priority: Number(priority) || 10,
        badge_label: badgeLabel.trim() || null,
        headline: headline.trim() || null,
        subcopy: subcopy.trim() || null,
        cta_label: ctaLabel.trim() || null,
        cta_href: ctaHref.trim() || null,
        banner_image_url: bannerImageUrl.trim() || null,
        promo_code: promoCode.trim().toUpperCase() || null,
        discount_rule:
          numericVal > 0
            ? {
                type: ruleType,
                value: numericVal,
              }
            : null,
        collection_id: collectionId || null,
      };
      if (editingId) {
        return sdk.client.fetch(`/admin/merchandising/campaigns/${editingId}`, {
          method: "POST",
          body: payload,
        });
      }
      return sdk.client.fetch("/admin/merchandising/campaigns", {
        method: "POST",
        body: payload,
      });
    },
    onSuccess: () => {
      toast.success(
        editingId
          ? "Campaign & promotion rule updated."
          : "Campaign created & promotion synced."
      );
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-campaigns"],
      });
      resetForm();
      setShowForm(false);
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to save campaign.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/merchandising/campaigns/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      toast.success("Campaign deleted.");
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-campaigns"],
      });
    },
  });

  const handleBannerUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { files } = await sdk.admin.upload.create({ files: [file] });
      if (files?.[0]?.url) {
        setBannerImageUrl(files[0].url);
        toast.success("Banner uploaded.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Banner upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5" data-testid="campaigns-manager">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <Text size="small" className="font-semibold text-ui-fg-base">
            Promotional Campaigns &amp; Discount Rules
          </Text>
          <Text size="xsmall" className="text-ui-fg-subtle">
            Timed Flash Deals &amp; Combo campaigns automatically sync real
            Medusa promotions to linked collections and promo codes.
          </Text>
        </div>
        <Button
          size="small"
          variant="primary"
          data-testid="add-campaign-button"
          onClick={() => {
            resetForm();
            setShowForm((prev) => !prev);
          }}
        >
          <Plus />
          {showForm ? "Close Form" : "New Campaign"}
        </Button>
      </div>

      {showForm && (
        <div
          className="rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4 flex flex-col gap-4"
          data-testid="campaign-editor-form"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Campaign Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Weekend GPU Flash Sale"
                data-testid="campaign-name-input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Type</Label>
              <Select
                value={type}
                onValueChange={(v) => setType(v as CampaignDto["type"])}
              >
                <Select.Trigger data-testid="campaign-type-select">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="flash_deal">Flash Deal</Select.Item>
                  <Select.Item value="combo_deal">Combo Deal</Select.Item>
                  <Select.Item value="bundle">Bundle</Select.Item>
                  <Select.Item value="open_box">Open Box</Select.Item>
                  <Select.Item value="refurbished">Refurbished</Select.Item>
                  <Select.Item value="new_arrivals">New Arrivals</Select.Item>
                  <Select.Item value="seasonal">Seasonal</Select.Item>
                </Select.Content>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Status</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as CampaignDto["status"])}
              >
                <Select.Trigger>
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="active">Active</Select.Item>
                  <Select.Item value="scheduled">Scheduled</Select.Item>
                  <Select.Item value="draft">Draft</Select.Item>
                  <Select.Item value="expired">Expired</Select.Item>
                </Select.Content>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Priority</Label>
              <Input
                type="number"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Starts At</Label>
              <Input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                data-testid="campaign-starts-at-input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Ends At (Countdown Target)</Label>
              <Input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                data-testid="campaign-ends-at-input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Linked Collection</Label>
              <Select
                value={collectionId || "__none__"}
                onValueChange={(v) =>
                  setCollectionId(v === "__none__" ? "" : v)
                }
              >
                <Select.Trigger data-testid="campaign-collection-select">
                  <Select.Value placeholder="Select collection" />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="__none__">All Products / None</Select.Item>
                  {collections.map((c) => (
                    <Select.Item key={c.id} value={c.id}>
                      {c.title}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Promo Code (Blank = Auto-Apply)</Label>
              <Input
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Blank = automatic on collection"
                data-testid="campaign-promo-code-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Discount Rule Type</Label>
              <Select
                value={ruleType}
                onValueChange={(v) => setRuleType(v as any)}
              >
                <Select.Trigger>
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="percent">Percent Off (%)</Select.Item>
                  <Select.Item value="fixed">Fixed AUD Off ($)</Select.Item>
                  <Select.Item value="buy_n_get_m">Buy N Get M</Select.Item>
                </Select.Content>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Discount Value</Label>
              <Input
                type="number"
                value={ruleValue}
                onChange={(e) => setRuleValue(e.target.value)}
                data-testid="campaign-discount-value-input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Badge Label</Label>
              <Input
                value={badgeLabel}
                onChange={(e) => setBadgeLabel(e.target.value)}
                placeholder="FLASH DEAL"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">CTA Link</Label>
              <Input
                value={ctaHref}
                onChange={(e) => setCtaHref(e.target.value)}
                placeholder="/collections/flash-deals"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Storefront Headline</Label>
              <Input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Save 15% on Flash Deal GPUs"
                data-testid="campaign-headline-input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Subcopy</Label>
              <Input
                value={subcopy}
                onChange={(e) => setSubcopy(e.target.value)}
                placeholder="Limited time offer in AUD"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Banner Image URL / Upload</Label>
              <div className="flex gap-2">
                <Input
                  value={bannerImageUrl}
                  onChange={(e) => setBannerImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                />
                <Input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={handleBannerUpload}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              size="small"
              variant="secondary"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
            >
              Cancel
            </Button>
            <Button
              size="small"
              variant="primary"
              disabled={!name.trim()}
              isLoading={saveMutation.isPending}
              data-testid="save-campaign-button"
              onClick={() => saveMutation.mutate()}
            >
              {editingId ? "Update Campaign" : "Create Campaign"}
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <Text size="small" className="text-ui-fg-subtle">
          Loading campaigns...
        </Text>
      ) : (
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Campaign</Table.HeaderCell>
              <Table.HeaderCell>Type</Table.HeaderCell>
              <Table.HeaderCell>Status</Table.HeaderCell>
              <Table.HeaderCell>Rule / Promo</Table.HeaderCell>
              <Table.HeaderCell>Ends At</Table.HeaderCell>
              <Table.HeaderCell className="text-right">Actions</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {campaigns.map((c) => {
              const effective = c.effective_status ?? c.status;
              return (
                <Table.Row key={c.id}>
                  <Table.Cell className="text-xs font-medium">
                    <div>{c.name}</div>
                    {c.headline && (
                      <div className="text-ui-fg-subtle text-[11px] truncate max-w-[220px]">
                        {c.headline}
                      </div>
                    )}
                  </Table.Cell>
                  <Table.Cell>
                    <Badge size="2xsmall" color="purple">
                      {c.type}
                    </Badge>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge
                      size="2xsmall"
                      color={effective === "active" ? "green" : "grey"}
                    >
                      {effective.toUpperCase()}
                    </Badge>
                  </Table.Cell>
                  <Table.Cell className="font-mono text-xs">
                    {c.discount_rule
                      ? `${c.discount_rule.value}${
                          c.discount_rule.type === "percent" ? "%" : " AUD"
                        } off`
                      : "Display only"}
                    {c.promo_code ? ` · ${c.promo_code}` : " · Auto"}
                  </Table.Cell>
                  <Table.Cell className="font-mono text-xs">
                    {c.ends_at
                      ? new Date(c.ends_at).toLocaleString("en-AU")
                      : "Ongoing"}
                  </Table.Cell>
                  <Table.Cell className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        size="small"
                        variant="secondary"
                        onClick={() => openEdit(c)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="small"
                        variant="secondary"
                        onClick={() => deleteMutation.mutate(c.id)}
                      >
                        <Trash />
                      </Button>
                    </div>
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table>
      )}
    </div>
  );
}
