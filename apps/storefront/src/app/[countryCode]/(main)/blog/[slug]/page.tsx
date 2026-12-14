import { getPublishedCmsPageBySlug } from "@/lib/data/phase-10-4e"
import { PageTransition } from "@/lib/motion"
import { getSiteOrigin } from "@/lib/util/site"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"
import { ArrowLeft, ArrowRight } from "@medusajs/icons"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const dynamic = "force-dynamic"

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string; slug: string }>
}): Promise<Metadata> {
  const { countryCode, slug } = await props.params
  const [post, origin] = await Promise.all([
    getPublishedCmsPageBySlug(slug),
    getSiteOrigin(),
  ])
  if (!post || post.type !== "blog") {
    return { title: "Article Not Found | CoreWave Commerce" }
  }
  const title = post.seo?.title || `${post.title} | CoreWave Tech Blog`
  const description = post.seo?.description || post.excerpt || post.title
  const ogImage = post.seo?.og_image || post.hero_image_url || undefined

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: `${origin}/${countryCode}/blog/${post.slug}`,
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
  }
}

function renderMarkdownBlocks(markdown: string) {
  return String(markdown || "")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
}

export default async function BlogArticlePage(props: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await props.params
  const post = await getPublishedCmsPageBySlug(slug)
  if (!post || post.type !== "blog") {
    notFound()
  }

  const blocks = renderMarkdownBlocks(post.body)
  const publishedDate = post.published_at
    ? new Date(post.published_at).toLocaleDateString("en-AU", {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "Australia/Sydney",
      })
    : null

  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh] py-10 small:py-14">
      <article
        className="content-container max-w-3xl flex flex-col gap-6"
        data-testid="blog-article-detail"
      >
        <LocalizedClientLink
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover w-fit"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to CoreWave Tech Blog</span>
        </LocalizedClientLink>

        <div className="rounded-card border border-border-subtle bg-surface-page p-7 small:p-10 flex flex-col gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-semibold text-corewave-blue">
              <span>{post.category_label || "Hardware"}</span>
              {publishedDate && (
                <>
                  <span className="text-text-muted">·</span>
                  <span className="text-text-muted">{publishedDate}</span>
                </>
              )}
              {post.read_time && (
                <>
                  <span className="text-text-muted">·</span>
                  <span className="text-text-muted">{post.read_time}</span>
                </>
              )}
              {post.author && (
                <>
                  <span className="text-text-muted">·</span>
                  <span className="text-text-muted">{post.author}</span>
                </>
              )}
            </div>
            <h1 className="mt-2 text-2xl small:text-3xl font-bold text-corewave-graphite">
              {post.title}
            </h1>
            {post.excerpt && (
              <p className="mt-3 text-sm text-text-secondary leading-relaxed">
                {post.excerpt}
              </p>
            )}
          </div>

          {post.hero_image_url && (
            <div className="relative h-64 w-full rounded-control overflow-hidden border border-border-subtle">
              <SafeImage
                src={post.hero_image_url}
                alt={post.title}
                fill
                sizes="(max-width: 768px) 100vw, 768px"
                className="object-cover"
              />
            </div>
          )}

          <div className="flex flex-col gap-4 border-t border-border-subtle pt-5">
            {blocks.map((block, index) => {
              if (block.startsWith("## ")) {
                return (
                  <h2
                    key={index}
                    className="text-base font-bold text-corewave-graphite pt-1"
                  >
                    {block.replace(/^##\s+/, "")}
                  </h2>
                )
              }
              if (block.startsWith("### ")) {
                return (
                  <h3
                    key={index}
                    className="text-sm font-bold text-corewave-graphite"
                  >
                    {block.replace(/^###\s+/, "")}
                  </h3>
                )
              }
              return (
                <p
                  key={index}
                  className="text-sm text-text-secondary leading-relaxed whitespace-pre-line"
                >
                  {block}
                </p>
              )
            })}
          </div>

          <div className="border-t border-border-subtle pt-5 flex flex-wrap items-center justify-between gap-3">
            <LocalizedClientLink
              href="/pc-builder"
              className="inline-flex items-center gap-1.5 rounded-control bg-corewave-blue px-4 py-2 text-xs font-semibold text-white hover:bg-corewave-blue-hover transition-colors"
            >
              <span>Open Custom PC Builder</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/guides"
              className="text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover"
            >
              View Buying Guides
            </LocalizedClientLink>
          </div>
        </div>
      </article>
    </PageTransition>
  )
}
