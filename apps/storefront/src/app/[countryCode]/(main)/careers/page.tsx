import { PageTransition } from "@/lib/motion"
import { CAREER_OPENINGS } from "@/lib/util/editorial-content"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ArrowRight, MapPin } from "@medusajs/icons"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Careers at VOLTRA Australia",
  description:
    "Explore Sydney hardware assembly, Workshop QC, and B2B technology operations roles at VOLTRA Australia.",
}

export default function CareersPage() {
  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh] py-10 small:py-14">
      <div className="content-container flex flex-col gap-8 max-w-4xl">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-voltra-cyan-text">
            Careers · Local Dev Demo
          </span>
          <h1 className="mt-2 text-3xl font-bold text-voltra-dark">
            Join VOLTRA Australia
          </h1>
          <p className="mt-3 text-sm text-text-secondary leading-relaxed">
            Our Sydney engineering, Workshop QC, and B2B procurement teams build
            high-reliability computing systems for Australian creators, gamers,
            and businesses. Sample demo roles are listed below.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {CAREER_OPENINGS.map((role) => (
            <article
              key={role.id}
              className="rounded-card border border-border-subtle bg-surface-page p-6 flex flex-col small:flex-row small:items-center justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                  <span className="font-semibold text-voltra-cyan-text">
                    {role.team}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {role.location}
                  </span>
                  <span>·</span>
                  <span>{role.type}</span>
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-voltra-dark">
                  {role.title}
                </h2>
                <p className="mt-2 text-xs text-text-secondary max-w-2xl leading-relaxed">
                  {role.summary}
                </p>
              </div>
              <a
                href={`mailto:careers@voltra.com.au?subject=${encodeURIComponent(
                  `Application: ${role.title}`
                )}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-control border border-border-subtle bg-surface-subtle px-4 py-2 text-xs font-semibold text-voltra-dark hover:border-voltra-cyan hover:text-voltra-cyan-text transition-colors"
              >
                <span>Email careers@voltra.com.au</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </article>
          ))}
        </div>

        <div className="rounded-card border border-border-subtle bg-surface-page p-5 flex items-center justify-between gap-4">
          <p className="text-xs text-text-secondary">
            Prefer to learn more about VOLTRA&apos;s operations first?
          </p>
          <LocalizedClientLink
            href="/about"
            className="text-xs font-semibold text-voltra-cyan-text hover:text-voltra-cyan-hover"
          >
            Read About VOLTRA
          </LocalizedClientLink>
        </div>
      </div>
    </PageTransition>
  )
}
