export type ContentPageTypeValue = "blog" | "guide" | "page_block";
export type ContentPageStatusValue = "draft" | "scheduled" | "published";

export interface ContentSeoMeta {
  title?: string | null;
  description?: string | null;
  og_image?: string | null;
}

export interface ContentHighlightItem {
  label: string;
  detail: string;
}

export interface ContentPageLike {
  id?: string;
  type?: string | null;
  title?: string | null;
  slug?: string | null;
  excerpt?: string | null;
  body?: string | null;
  hero_image_url?: string | null;
  author?: string | null;
  category_label?: string | null;
  read_time?: string | null;
  status?: string | null;
  published_at?: string | Date | null;
  seo?: ContentSeoMeta | null;
  tags?: string[] | null;
  highlights?: ContentHighlightItem[] | null;
  cta_href?: string | null;
  featured?: boolean;
}

export function slugifyContentTitle(input: string): string {
  const cleaned = String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "untitled-content";
}

export function isValidContentSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function resolveEffectiveContentStatus(
  page: Pick<ContentPageLike, "status" | "published_at">,
  now: Date = new Date()
): ContentPageStatusValue {
  const rawStatus = (page.status || "draft").toLowerCase();
  if (rawStatus === "draft") {
    return "draft";
  }

  const publishedAt = page.published_at ? new Date(page.published_at) : null;
  const hasValidDate =
    publishedAt !== null && !Number.isNaN(publishedAt.getTime());

  if (rawStatus === "scheduled") {
    if (hasValidDate && publishedAt.getTime() <= now.getTime()) {
      return "published";
    }
    return "scheduled";
  }

  if (rawStatus === "published") {
    if (hasValidDate && publishedAt.getTime() > now.getTime()) {
      return "scheduled";
    }
    return "published";
  }

  return "draft";
}

export function isContentVisibleToStore(
  page: Pick<ContentPageLike, "status" | "published_at">,
  now: Date = new Date()
): boolean {
  return resolveEffectiveContentStatus(page, now) === "published";
}

export function buildContentSeoMeta(page: ContentPageLike): {
  title: string;
  description: string;
  og_image: string | null;
} {
  const rawTitle = (page.seo?.title || page.title || "CoreWave Editorial").trim();
  const title = rawTitle.includes("CoreWave")
    ? rawTitle
    : `${rawTitle} | CoreWave Commerce Australia`;

  const fallbackDesc = (
    page.excerpt ||
    (page.body || "")
      .replace(/[#>*_`[\]()]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  ).slice(0, 158);
  const description = (page.seo?.description || fallbackDesc || "CoreWave Commerce Australia hardware insights and guides.").slice(0, 160);
  const og_image = page.seo?.og_image || page.hero_image_url || null;

  return { title, description, og_image };
}

export function estimateReadTimeLabel(body: string | null | undefined): string {
  const words = String(body || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}
