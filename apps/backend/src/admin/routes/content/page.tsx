import { defineRouteConfig } from "@medusajs/admin-sdk";
import { DocumentText, Plus, Trash } from "@medusajs/icons";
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
import { ChangeEvent, useMemo, useState } from "react";
import { sdk } from "../../lib/client";

interface ContentPageRow {
  id: string;
  type: "blog" | "guide" | "page_block";
  title: string;
  slug: string;
  excerpt: string | null;
  body: string;
  hero_image_url: string | null;
  author: string;
  category_label: string | null;
  read_time: string | null;
  status: "draft" | "scheduled" | "published";
  effective_status?: string;
  published_at: string | null;
  seo?: {
    title?: string | null;
    description?: string | null;
    og_image?: string | null;
  } | null;
  tags?: string[] | null;
  featured: boolean;
  cta_href: string | null;
}

function toSlug(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const AdminContentPage = () => {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [type, setType] = useState<ContentPageRow["type"]>("blog");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [excerpt, setExcerpt] = useState("");
  const [body, setBody] = useState("");
  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [author, setAuthor] = useState("CoreWave Editorial Team");
  const [categoryLabel, setCategoryLabel] = useState("Hardware Engineering");
  const [status, setStatus] = useState<ContentPageRow["status"]>("published");
  const [publishedAt, setPublishedAt] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [featured, setFeatured] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [uploading, setUploading] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-content-pages"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{ pages: ContentPageRow[]; count: number }>(
        "/admin/content",
        { method: "GET" }
      ),
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "").includes("403") ||
    String((error as any)?.message || "").toLowerCase().includes("forbidden");

  const resetForm = () => {
    setSelectedId(null);
    setType("blog");
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setExcerpt("");
    setBody("");
    setHeroImageUrl("");
    setAuthor("CoreWave Editorial Team");
    setCategoryLabel("Hardware Engineering");
    setStatus("published");
    setPublishedAt("");
    setTagsInput("");
    setSeoTitle("");
    setSeoDescription("");
    setFeatured(false);
  };

  const loadIntoForm = (row: ContentPageRow) => {
    setSelectedId(row.id);
    setType(row.type);
    setTitle(row.title);
    setSlug(row.slug);
    setSlugTouched(true);
    setExcerpt(row.excerpt || "");
    setBody(row.body || "");
    setHeroImageUrl(row.hero_image_url || "");
    setAuthor(row.author || "CoreWave Editorial Team");
    setCategoryLabel(row.category_label || "");
    setStatus(row.status);
    setPublishedAt(row.published_at ? row.published_at.slice(0, 16) : "");
    setTagsInput(Array.isArray(row.tags) ? row.tags.join(", ") : "");
    setSeoTitle(row.seo?.title || "");
    setSeoDescription(row.seo?.description || "");
    setFeatured(Boolean(row.featured));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const targetUrl = selectedId
        ? `/admin/content/${selectedId}`
        : "/admin/content";
      return sdk.client.fetch<{ page: ContentPageRow }>(targetUrl, {
        method: "POST",
        body: {
          type,
          title,
          slug: slug || toSlug(title),
          excerpt: excerpt || null,
          body,
          hero_image_url: heroImageUrl || null,
          author,
          category_label: categoryLabel || null,
          status,
          published_at: publishedAt ? new Date(publishedAt).toISOString() : null,
          tags: tagsInput
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          seo: {
            title: seoTitle || null,
            description: seoDescription || null,
            og_image: heroImageUrl || null,
          },
          featured,
        },
      });
    },
    onSuccess: (res) => {
      toast.success(
        selectedId
          ? `Updated "${res.page.title}".`
          : `Saved "${res.page.title}" (${res.page.status}).`
      );
      queryClient.invalidateQueries({ queryKey: ["admin-content-pages"] });
      loadIntoForm(res.page);
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to save content page.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/content/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Content page deleted.");
      queryClient.invalidateQueries({ queryKey: ["admin-content-pages"] });
      resetForm();
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to delete content page.");
    },
  });

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { files } = await sdk.admin.upload.create({ files: [file] });
      if (files?.[0]?.url) {
        setHeroImageUrl(files[0].url);
        toast.success("Hero image uploaded.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const renderedPreviewBlocks = useMemo(() => {
    return (body || "")
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);
  }, [body]);

  if (isForbidden) {
    return (
      <Container className="p-8" data-testid="content-access-denied">
        <Heading level="h1" className="text-red-700">
          Access Blocked (403 Forbidden)
        </Heading>
        <Text size="small" className="mt-2 text-ui-fg-subtle">
          CMS Content Management requires marketing_manager or super_admin privileges.
        </Text>
      </Container>
    );
  }

  return (
    <Container className="p-0 overflow-hidden" data-testid="admin-content-page">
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
            CoreWave CMS · Blog &amp; Buying Guides
          </div>
          <Heading level="h1" className="text-white mt-1">
            Editorial Content Manager
          </Heading>
          <Text size="small" style={{ color: "#CBD5E1" }}>
            Author, schedule, and publish SEO articles &amp; hardware guides directly to /au/blog, /au/guides, and sitemap.xml.
          </Text>
        </div>
        <div className="flex items-center gap-2">
          <Badge color="blue" className="font-mono">
            {data ? `${data.pages.length} Page(s)` : "Loading..."}
          </Badge>
          <Button variant="secondary" size="small" onClick={resetForm}>
            <Plus /> New Article
          </Button>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-lg border border-ui-border-base overflow-hidden">
          {isLoading ? (
            <div className="p-6 text-xs text-ui-fg-subtle">Loading content...</div>
          ) : (data?.pages ?? []).length === 0 ? (
            <div className="p-6 text-center text-xs text-ui-fg-subtle">
              No CMS pages created yet. Create your first article on the right.
            </div>
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Title</Table.HeaderCell>
                  <Table.HeaderCell>Type</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell />
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {(data?.pages ?? []).map((p) => (
                  <Table.Row
                    key={p.id}
                    onClick={() => loadIntoForm(p)}
                    className={`cursor-pointer ${
                      selectedId === p.id ? "bg-ui-bg-subtle" : ""
                    }`}
                  >
                    <Table.Cell>
                      <div className="font-medium text-xs">{p.title}</div>
                      <div className="font-mono text-[10px] text-ui-fg-subtle">
                        /{p.slug}
                      </div>
                    </Table.Cell>
                    <Table.Cell className="font-mono text-xs">{p.type}</Table.Cell>
                    <Table.Cell>
                      <Badge
                        color={
                          (p.effective_status || p.status) === "published"
                            ? "green"
                            : p.status === "scheduled"
                            ? "blue"
                            : "orange"
                        }
                      >
                        {p.effective_status || p.status}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="text-right">
                      <Button
                        size="small"
                        variant="transparent"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          deleteMutation.mutate(p.id);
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
          <div className="flex items-center justify-between gap-2">
            <Heading level="h2">
              {selectedId ? "Edit Content Page" : "Create Content Page"}
            </Heading>
            <Button
              size="small"
              variant="secondary"
              onClick={() => setPreviewMode((v) => !v)}
            >
              {previewMode ? "Edit Markdown" : "Markdown Preview"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label size="xsmall">Type</Label>
              <Select
                value={type}
                onValueChange={(val) => setType(val as ContentPageRow["type"])}
              >
                <Select.Trigger data-testid="cms-type-select">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="blog">Blog Post (/au/blog)</Select.Item>
                  <Select.Item value="guide">Buying Guide (/au/guides)</Select.Item>
                  <Select.Item value="page_block">Page Block</Select.Item>
                </Select.Content>
              </Select>
            </div>

            <div>
              <Label size="xsmall">Status</Label>
              <Select
                value={status}
                onValueChange={(val) => setStatus(val as ContentPageRow["status"])}
              >
                <Select.Trigger data-testid="cms-status-select">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="draft">Draft</Select.Item>
                  <Select.Item value="scheduled">Scheduled</Select.Item>
                  <Select.Item value="published">Published</Select.Item>
                </Select.Content>
              </Select>
            </div>

            <div>
              <Label size="xsmall">Title</Label>
              <Input
                value={title}
                onChange={(e) => {
                  const val = e.target.value;
                  setTitle(val);
                  if (!slugTouched) setSlug(toSlug(val));
                }}
                placeholder="e.g. RTX 50-Series Thermal Guide for Australian Summers"
                data-testid="cms-title-input"
              />
            </div>

            <div>
              <Label size="xsmall">Slug</Label>
              <Input
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(toSlug(e.target.value));
                }}
                placeholder="auto-generated-from-title"
                data-testid="cms-slug-input"
              />
            </div>

            <div>
              <Label size="xsmall">Category Label</Label>
              <Input
                value={categoryLabel}
                onChange={(e) => setCategoryLabel(e.target.value)}
                placeholder="Hardware Engineering"
              />
            </div>

            <div>
              <Label size="xsmall">Author</Label>
              <Input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="CoreWave Editorial Team"
              />
            </div>

            <div>
              <Label size="xsmall">Publish Date/Time (Optional Schedule)</Label>
              <Input
                type="datetime-local"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
              />
            </div>

            <div>
              <Label size="xsmall">Tags (comma separated)</Label>
              <Input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="GPU, Cooling, PC Building"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
            <div>
              <Label size="xsmall">Hero Image URL</Label>
              <Input
                value={heroImageUrl}
                onChange={(e) => setHeroImageUrl(e.target.value)}
                placeholder="https://... or upload via dev storage"
              />
            </div>
            <div>
              <Label size="xsmall">Upload Image (Medusa File Storage)</Label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploading}
                className="block w-full text-xs text-ui-fg-subtle file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-ui-border-base file:text-xs file:font-semibold"
              />
            </div>
          </div>

          <div>
            <Label size="xsmall">Excerpt</Label>
            <Textarea
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Concise summary displayed in cards and default meta description."
              data-testid="cms-excerpt-input"
            />
          </div>

          <div>
            <Label size="xsmall">Body (Markdown)</Label>
            {previewMode ? (
              <div className="rounded-md border border-ui-border-base bg-ui-bg-subtle p-4 space-y-3 min-h-[160px] text-sm">
                {renderedPreviewBlocks.length === 0 ? (
                  <Text size="small" className="text-ui-fg-subtle">
                    Nothing to preview yet.
                  </Text>
                ) : (
                  renderedPreviewBlocks.map((block, idx) =>
                    block.startsWith("## ") ? (
                      <h3 key={idx} className="font-bold text-base">
                        {block.replace(/^##\s+/, "")}
                      </h3>
                    ) : (
                      <p key={idx} className="text-xs leading-relaxed">
                        {block}
                      </p>
                    )
                  )
                )}
              </div>
            ) : (
              <Textarea
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="## Section Heading&#10;&#10;Write full hardware analysis here..."
                data-testid="cms-body-input"
              />
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-ui-border-base">
            <div>
              <Label size="xsmall">SEO Meta Title</Label>
              <Input
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Optional custom title tag"
              />
            </div>
            <div>
              <Label size="xsmall">SEO Meta Description</Label>
              <Input
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Optional custom meta description (<=160 chars)"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
              />
              <span>Featured article / guide</span>
            </label>

            <Button
              disabled={saveMutation.isPending || !title.trim()}
              onClick={() => saveMutation.mutate()}
              data-testid="cms-save-button"
            >
              {saveMutation.isPending
                ? "Saving..."
                : status === "published"
                ? "Publish Content"
                : "Save Draft / Schedule"}
            </Button>
          </div>
        </div>
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "Content CMS",
  icon: DocumentText,
});

export default AdminContentPage;
