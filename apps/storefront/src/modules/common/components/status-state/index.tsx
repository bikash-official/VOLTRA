"use client"

import { MotionScaleButton, PageTransition } from "@/lib/motion"
import { ArrowPath, ArrowUpRightMini, ExclamationCircle } from "@medusajs/icons"
import Link from "next/link"
import { useParams } from "next/navigation"

export interface CoreWaveStatusStateProps {
  codeLabel: string
  title: string
  description: string
  digest?: string
  onRetry?: () => void
  primaryHref?: string
  primaryLabel?: string
}

/**
 * Shared CoreWave-branded fallback card for global and route-level error and not-found boundaries.
 */
export default function CoreWaveStatusState({
  codeLabel,
  title,
  description,
  digest,
  onRetry,
  primaryHref,
  primaryLabel = "Back to store",
}: CoreWaveStatusStateProps) {
  const params = useParams<{ countryCode?: string }>()
  const storeHref =
    primaryHref ?? (params?.countryCode ? `/${params.countryCode}` : "/au")

  return (
    <PageTransition className="bg-surface-subtle min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-card border border-border-subtle bg-corewave-navy text-white shadow-card-rest overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-corewave-cyan via-sky-400 to-corewave-slate" />
        <div className="p-8 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-corewave-cyan/30 bg-corewave-cyan/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-corewave-cyan">
              <ExclamationCircle className="w-3.5 h-3.5" aria-hidden="true" />
              {codeLabel}
            </span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              CoreWave Commerce
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              {description}
            </p>
            {digest && (
              <p className="mt-1 font-mono text-[11px] text-slate-400">
                Reference: <span className="text-slate-200">{digest}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {onRetry && (
              <MotionScaleButton
                type="button"
                onClick={onRetry}
                className="inline-flex items-center justify-center gap-2 rounded-control bg-corewave-cyan px-4 py-2.5 text-sm font-semibold text-corewave-navy transition-colors hover:bg-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan"
              >
                <ArrowPath className="w-4 h-4" aria-hidden="true" />
                Try again
              </MotionScaleButton>
            )}
            <Link
              href={storeHref}
              className="inline-flex items-center justify-center gap-1.5 rounded-control border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan"
            >
              <span>{primaryLabel}</span>
              <ArrowUpRightMini className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  )
}
