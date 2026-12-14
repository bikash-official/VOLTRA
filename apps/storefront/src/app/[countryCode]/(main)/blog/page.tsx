import { listPublishedCmsPages } from "@/lib/data/phase-10-4e"
import { PageTransition } from "@/lib/motion"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SafeImage from "@/modules/common/components/safe-image"
import { ArrowRight } from "@medusajs/icons"
import { Metadata } from "next"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "CoreWave Tech Blog & Hardware Insights | Australia",
  description:
    "Engineering articles, hardware compatibility benchmarks, and PC building guides from CoreWave Commerce Australia.",
}

export default async function BlogIndexPage() {
  const posts = await listPublishedCmsPages("blog")

  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh] py-10 small:py-14">
      <div className="content-container flex flex-col gap-8 max-w-5xl">
        <div className="rounded-card border border-corewave-cyan/40 bg-corewave-navy p-6 small:p-8 text-white">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-corewave-cyan">
            CoreWave Editorial Hub · Australia
          </span>
          <h1 className="mt-2 text-2xl small:text-3xl font-bold">
            CoreWave Tech Blog
          </h1>
          <p className="mt-2 text-sm text-slate-300 max-w-2xl">
            Engineering benchmarks, thermal analysis, and component deep dives
            published by our Sydney Workshop and hardware specialists.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <LocalizedClientLink
              href="/guides"
              className="inline-flex items-center gap-1.5 rounded-control bg-corewave-cyan px-4 py-2 text-xs font-bold text-corewave-graphite hover:bg-cyan-300 transition-colors"
            >
              <span>Explore Buying Guides</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/store"
              className="inline-flex items-center gap-1.5 rounded-control border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
            >
              <span>Browse Store</span>
            </LocalizedClientLink>
          </div>
        </div>

        {posts.length === 0 ? (
          <div
            className="rounded-card border border-border-subtle bg-surface-page p-10 text-center"
            data-testid="blog-empty-state"
          >
            <h2 className="text-base font-bold text-corewave-graphite">
              No articles published yet
            </h2>
            <p className="mt-1.5 text-xs text-text-secondary max-w-md mx-auto">
              Our editorial team publishes engineering notes and hardware release
              analyses regularly. Explore our Buying Guides or Custom PC Builder
              in the meantime.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <LocalizedClientLink
                href="/guides"
                className="inline-flex items-center gap-1.5 rounded-control bg-corewave-blue px-4 py-2 text-xs font-semibold text-white hover:bg-corewave-blue-hover transition-colors"
              >
                <span>View Buying Guides</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </LocalizedClientLink>
            </div>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 small:grid-cols-2 gap-5"
            data-testid="blog-posts-grid"
          >
            {posts.map((post) => (
              <article
                key={post.id}
                data-testid={`blog-card-${post.slug}`}
                className="rounded-card border border-border-subtle bg-surface-page overflow-hidden flex flex-col justify-between hover:border-corewave-cyan transition-colors"
              >
                <div>
                  {post.hero_image_url && (
                    <div className="relative h-44 w-full bg-surface-subtle overflow-hidden">
                      <SafeImage
                        src={post.hero_image_url}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-corewave-blue font-semibold">
                      <span>{post.category_label || "Hardware"}</span>
                      <span className="text-text-muted">
                        {post.read_time || "3 min read"}
                      </span>
                    </div>
                    <h2 className="mt-2 text-lg font-bold text-corewave-graphite">
                      <LocalizedClientLink
                        href={`/blog/${post.slug}`}
                        className="hover:text-corewave-blue transition-colors"
                      >
                        {post.title}
                      </LocalizedClientLink>
                    </h2>
                    {post.excerpt && (
                      <p className="mt-2 text-xs text-text-secondary leading-relaxed">
                        {post.excerpt}
                      </p>
                    )}
                  </div>
                </div>
                <div className="px-6 pb-5">
                  <LocalizedClientLink
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-corewave-blue hover:text-corewave-blue-hover"
                  >
                    <span>Read article</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </LocalizedClientLink>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  )
}
