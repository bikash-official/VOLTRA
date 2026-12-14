"use client"

import { Clock } from "@medusajs/icons"
import { useEffect, useMemo, useState } from "react"

function computeCountdownParts(
  endsAtMs: number,
  clockOffsetMs: number
): {
  expired: boolean
  days: number
  hours: string
  minutes: string
  seconds: string
} {
  const serverNowMs = Date.now() + clockOffsetMs
  const remainingMs = Math.max(0, endsAtMs - serverNowMs)
  if (remainingMs <= 0) {
    return {
      expired: true,
      days: 0,
      hours: "00",
      minutes: "00",
      seconds: "00",
    }
  }

  const totalSec = Math.floor(remainingMs / 1000)
  const days = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  const seconds = totalSec % 60

  return {
    expired: false,
    days,
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
  }
}

/**
 * Server-anchored campaign countdown timer (honest end date from Merchandising API).
 */
export default function DealCountdown({
  serverTimeIso,
  endsAtIso,
  label = "Offer ends in",
}: {
  serverTimeIso?: string | null
  endsAtIso?: string | null
  label?: string
}) {
  const endsAtMs = useMemo(() => {
    if (!endsAtIso) return null
    const parsed = new Date(endsAtIso).getTime()
    return Number.isNaN(parsed) ? null : parsed
  }, [endsAtIso])

  const [parts, setParts] = useState<ReturnType<
    typeof computeCountdownParts
  > | null>(null)

  useEffect(() => {
    if (!endsAtMs) {
      setParts(null)
      return
    }
    const serverMs = serverTimeIso ? new Date(serverTimeIso).getTime() : NaN
    const clockOffsetMs = Number.isNaN(serverMs) ? 0 : serverMs - Date.now()

    const update = () =>
      setParts(computeCountdownParts(endsAtMs, clockOffsetMs))
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [endsAtMs, serverTimeIso])

  if (!endsAtMs) {
    return (
      <div
        className="inline-flex items-center gap-2 rounded-control border border-voltra-cyan/30 bg-voltra-black px-4 py-2 text-xs text-slate-200"
        data-testid="deal-countdown-inactive"
      >
        <Clock className="w-4 h-4 text-voltra-cyan" aria-hidden="true" />
        <span>No timed flash campaign currently active</span>
      </div>
    )
  }

  return (
    <div
      className="inline-flex flex-wrap items-center gap-3 rounded-control border border-voltra-cyan/55 bg-voltra-black px-4 py-2.5 text-white shadow-cyan-glow"
      data-testid="deal-countdown-active"
      aria-live="off"
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-voltra-cyan">
        <Clock className="w-4 h-4" aria-hidden="true" />
        <span>{parts?.expired ? "Campaign ended" : label}</span>
      </span>

      <div className="flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums text-voltra-cyan">
        {parts && parts.days > 0 && (
          <>
            <span className="rounded border border-voltra-cyan/30 bg-voltra-elevated px-2 py-0.5 min-w-[2.2rem] text-center text-voltra-cyan">
              {parts.days}d
            </span>
            <span className="text-voltra-cyan/60">:</span>
          </>
        )}
        <span className="rounded border border-voltra-cyan/30 bg-voltra-elevated px-2 py-0.5 min-w-[2.2rem] text-center text-voltra-cyan">
          {parts?.hours ?? "--"}
        </span>
        <span className="text-voltra-cyan/60">:</span>
        <span className="rounded border border-voltra-cyan/30 bg-voltra-elevated px-2 py-0.5 min-w-[2.2rem] text-center text-voltra-cyan">
          {parts?.minutes ?? "--"}
        </span>
        <span className="text-voltra-cyan/60">:</span>
        <span className="rounded border border-voltra-cyan/30 bg-voltra-elevated px-2 py-0.5 min-w-[2.2rem] text-center text-voltra-cyan">
          {parts?.seconds ?? "--"}
        </span>
      </div>
    </div>
  )
}
