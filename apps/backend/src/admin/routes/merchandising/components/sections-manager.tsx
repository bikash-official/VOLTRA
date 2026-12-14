import { ArrowDownMini, ArrowUpMini, Plus, Trash } from "@medusajs/icons";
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
import { ChangeEvent, useState } from "react";
import { sdk } from "../../../lib/client";
import type { AdminCollectionOption, HomepageSectionDto } from "../types";

const SECTION_KINDS: Array<{
  value: HomepageSectionDto["kind"];
  label: string;
}> = [
  { value: "hero_spotlight", label: "Hero Spotlight" },
  { value: "hero_banner", label: "Hero Banner Slide" },
  { value: "promo_tile", label: "Promo Tile / Banner" },
  { value: "deals_tile", label: "Deals / Trending Tile" },
  { value: "product_rail", label: "Product / Category Rail" },
  { value: "brand_strip", label: "Featured Brand Strip" },
  { value: "about_blurb", label: "About Blurb Strip" },
  { value: "announcement", label: "Announcement" },
];

export function SectionsManager({
  collections,
}: {
  collections: AdminCollectionOption[];
}) {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [kind, setKind] =
    useState<HomepageSectionDto["kind"]>("hero_banner");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Explore Deals");
  const [ctaHref, setCtaHref] = useState("/deals");
  const [blockKey, setBlockKey] = useState("");
  const [linkedCollectionId, setLinkedCollectionId] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-merchandising-sections"],
    queryFn: () =>
      sdk.client.fetch<{ sections: HomepageSectionDto[]; count: number }>(
        "/admin/merchandising/sections",
        { method: "GET" }
      ),
  });

  const sections = [...(data?.sections ?? [])].sort(
    (a, b) => a.position - b.position
  );

  const resetForm = () => {
    setEditingId(null);
    setKind("hero_banner");
    setTitle("");
    setSubtitle("");
    setImageUrl("");
    setCtaLabel("Explore Deals");
    setCtaHref("/deals");
    setBlockKey("");
    setLinkedCollectionId("");
    setEnabled(true);
    setStartsAt("");
    setEndsAt("");
  };

  const openEdit = (sec: HomepageSectionDto) => {
    setEditingId(sec.id);
    setKind(sec.kind);
    setTitle(sec.title);
    setSubtitle(sec.subtitle || "");
    setImageUrl(sec.image_url || "");
    setCtaLabel(sec.cta_label || "");
    setCtaHref(sec.cta_href || "");
    setBlockKey(
      typeof sec.config?.block === "string" ? sec.config.block : ""
    );
    setLinkedCollectionId(sec.linked_collection_id || "");
    setEnabled(sec.enabled);
    setStartsAt(sec.starts_at ? sec.starts_at.slice(0, 16) : "");
    setEndsAt(sec.ends_at ? sec.ends_at.slice(0, 16) : "");
    setShowForm(true);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        kind,
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        image_url: imageUrl.trim() || null,
        cta_label: ctaLabel.trim() || null,
        cta_href: ctaHref.trim() || null,
        position: editingId ? undefined : sections.length,
        enabled,
        starts_at: startsAt ? new Date(startsAt).toISOString() : null,
        ends_at: endsAt ? new Date(endsAt).toISOString() : null,
        linked_collection_id: linkedCollectionId || null,
        config: blockKey.trim() ? { block: blockKey.trim() } : null,
      };
      if (editingId) {
        return sdk.client.fetch(`/admin/merchandising/sections/${editingId}`, {
          method: "POST",
          body: payload,
        });
      }
      return sdk.client.fetch("/admin/merchandising/sections", {
        method: "POST",
        body: payload,
      });
    },
    onSuccess: () => {
      toast.success(editingId ? "Section updated." : "Section created.");
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-sections"],
      });
      resetForm();
      setShowForm(false);
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to save homepage section.");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, nextEnabled }: { id: string; nextEnabled: boolean }) =>
      sdk.client.fetch(`/admin/merchandising/sections/${id}`, {
        method: "POST",
        body: { enabled: nextEnabled },
      }),
    onSuccess: () => {
      toast.success("Section visibility updated.");
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-sections"],
      });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (orderedIds: string[]) =>
      sdk.client.fetch("/admin/merchandising/sections/reorder", {
        method: "POST",
        body: { orderedIds },
      }),
    onSuccess: () => {
      toast.success("Section order saved.");
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-sections"],
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/merchandising/sections/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      toast.success("Section removed.");
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-sections"],
      });
    },
  });

  const moveRow = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const ids = sections.map((s) => s.id);
    const [item] = ids.splice(index, 1);
    ids.splice(target, 0, item);
    reorderMutation.mutate(ids);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { files } = await sdk.admin.upload.create({ files: [file] });
      if (files?.[0]?.url) {
        setImageUrl(files[0].url);
        toast.success("Image uploaded to local dev storage.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Upload failed; paste image URL instead.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5" data-testid="sections-manager">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <Text size="small" className="font-semibold text-ui-fg-base">
            Homepage Sections &amp; Banner Order
          </Text>
          <Text size="xsmall" className="text-ui-fg-subtle">
            Reorder blocks, toggle visibility, or add Hero Banner slides —
            changes go live on /au immediately.
          </Text>
        </div>
        <Button
          size="small"
          variant="primary"
          data-testid="add-section-button"
          onClick={() => {
            resetForm();
            setShowForm((prev) => !prev);
          }}
        >
          <Plus />
          {showForm ? "Close Form" : "Add Section / Slide"}
        </Button>
      </div>

      {showForm && (
        <div
          className="rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4 flex flex-col gap-4"
          data-testid="section-editor-form"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Section Kind</Label>
              <Select
                value={kind}
                onValueChange={(v) => setKind(v as HomepageSectionDto["kind"])}
              >
                <Select.Trigger>
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  {SECTION_KINDS.map((k) => (
                    <Select.Item key={k.value} value={k.value}>
                      {k.label}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Headline / Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="RTX & Ryzen Workstation Drop"
                data-testid="section-title-input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Block Slot Key (optional)</Label>
              <Input
                value={blockKey}
                onChange={(e) => setBlockKey(e.target.value)}
                placeholder="e.g. trending_now, new_arrivals"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <Label size="xsmall">Subtitle / Description</Label>
              <Input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="AUD Incl. 10% GST · Fast Sydney Dispatch"
                data-testid="section-subtitle-input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Linked Collection</Label>
              <Select
                value={linkedCollectionId || "__none__"}
                onValueChange={(v) =>
                  setLinkedCollectionId(v === "__none__" ? "" : v)
                }
              >
                <Select.Trigger>
                  <Select.Value placeholder="None" />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="__none__">None</Select.Item>
                  {collections.map((c) => (
                    <Select.Item key={c.id} value={c.id}>
                      {c.title}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">CTA Label</Label>
              <Input
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="Shop Now"
                data-testid="section-cta-label-input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">CTA Link Href</Label>
              <Input
                value={ctaHref}
                onChange={(e) => setCtaHref(e.target.value)}
                placeholder="/deals"
                data-testid="section-cta-href-input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Starts At (Optional)</Label>
              <Input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Ends At (Optional)</Label>
              <Input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div className="flex flex-col gap-1.5">
              <Label size="xsmall">Image URL (or upload below)</Label>
              <Input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                data-testid="section-image-url-input"
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1 flex flex-col gap-1">
                <Label size="xsmall">Upload Banner (Dev Storage)</Label>
                <Input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={handleImageUpload}
                />
              </div>
              <div className="flex items-center gap-2 pb-1">
                <Switch
                  checked={enabled}
                  onCheckedChange={setEnabled}
                  id="sec-enabled-switch"
                />
                <Label htmlFor="sec-enabled-switch" size="xsmall">
                  Enabled
                </Label>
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
              isLoading={saveMutation.isPending}
              disabled={!title.trim()}
              data-testid="save-section-button"
              onClick={() => saveMutation.mutate()}
            >
              {editingId ? "Update Section" : "Create Section"}
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <Text size="small" className="text-ui-fg-subtle">
          Loading homepage sections...
        </Text>
      ) : (
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Order</Table.HeaderCell>
              <Table.HeaderCell>Kind / Block</Table.HeaderCell>
              <Table.HeaderCell>Title</Table.HeaderCell>
              <Table.HeaderCell>Enabled</Table.HeaderCell>
              <Table.HeaderCell className="text-right">Actions</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {sections.map((sec, idx) => (
              <Table.Row key={sec.id} data-testid={`admin-section-row-${sec.id}`}>
                <Table.Cell className="font-mono text-xs tabular-nums">
                  <div className="inline-flex items-center gap-1">
                    <span>#{idx + 1}</span>
                    <Button
                      size="small"
                      variant="transparent"
                      disabled={idx === 0 || reorderMutation.isPending}
                      aria-label={`Move ${sec.title} up`}
                      data-testid={`move-up-section-${sec.id}`}
                      onClick={() => moveRow(idx, -1)}
                    >
                      <ArrowUpMini />
                    </Button>
                    <Button
                      size="small"
                      variant="transparent"
                      disabled={
                        idx === sections.length - 1 || reorderMutation.isPending
                      }
                      aria-label={`Move ${sec.title} down`}
                      data-testid={`move-down-section-${sec.id}`}
                      onClick={() => moveRow(idx, 1)}
                    >
                      <ArrowDownMini />
                    </Button>
                  </div>
                </Table.Cell>
                <Table.Cell>
                  <Badge size="2xsmall" color="blue">
                    {sec.kind}
                  </Badge>
                  {typeof sec.config?.block === "string" && (
                    <span className="ml-1.5 font-mono text-[11px] text-ui-fg-subtle">
                      {sec.config.block}
                    </span>
                  )}
                </Table.Cell>
                <Table.Cell className="text-xs font-medium max-w-[260px] truncate">
                  {sec.title}
                </Table.Cell>
                <Table.Cell>
                  <Switch
                    checked={sec.enabled}
                    aria-label={`Toggle section ${sec.title}`}
                    data-testid={`toggle-section-${sec.id}`}
                    onCheckedChange={(checked) =>
                      toggleMutation.mutate({
                        id: sec.id,
                        nextEnabled: checked,
                      })
                    }
                  />
                </Table.Cell>
                <Table.Cell className="text-right">
                  <div className="inline-flex items-center gap-2">
                    <Button
                      size="small"
                      variant="secondary"
                      onClick={() => openEdit(sec)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="small"
                      variant="secondary"
                      aria-label={`Delete section ${sec.title}`}
                      onClick={() => deleteMutation.mutate(sec.id)}
                    >
                      <Trash />
                    </Button>
                  </div>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      )}
    </div>
  );
}
