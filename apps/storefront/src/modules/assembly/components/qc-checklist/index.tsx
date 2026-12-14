"use client"

import { MotionScaleButton } from "@/lib/motion"
import {
  countCompletedQcChecks,
  isQcChecklistComplete,
  QC_CHECKLIST_ITEMS,
  QcChecklistState,
} from "@/modules/assembly/types"
import Spinner from "@/modules/common/icons/spinner"
import { CheckCircleSolid, ExclamationCircle, ShieldCheck } from "@medusajs/icons"
import { clx } from "@medusajs/ui"

interface QcChecklistProps {
  checklist: QcChecklistState
  onToggleCheck: (key: keyof QcChecklistState, nextValue: boolean) => void
  onApproveQc: () => void
  isSaving: boolean
  isApproved: boolean
  approvedBy: string | null
  approvedAt: string | null
  dispatchNotificationLog: string | null
  disabled?: boolean
}

export function QcChecklist({
  checklist,
  onToggleCheck,
  onApproveQc,
  isSaving,
  isApproved,
  approvedBy,
  approvedAt,
  dispatchNotificationLog,
  disabled = false,
}: QcChecklistProps) {
  const completedCount = countCompletedQcChecks(checklist)
  const allChecksComplete = isQcChecklistComplete(checklist)

  const formattedApprovedTime = approvedAt
    ? new Date(approvedAt).toLocaleString("en-AU", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null

  return (
    <section
      aria-labelledby="qc-checklist-heading"
      className="rounded-card border border-slate-700 bg-slate-900 p-5 flex flex-col gap-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
            Mandatory Workshop Verification
          </p>
          <h3
            id="qc-checklist-heading"
            className="text-base font-bold text-white mt-0.5"
          >
            Quality Control (QC) Checklist
          </h3>
        </div>

        <span
          data-testid="qc-progress-badge"
          className={clx(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold tabular-nums w-fit",
            allChecksComplete
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
              : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
          )}
        >
          {completedCount} / {QC_CHECKLIST_ITEMS.length} Mandatory Checks
        </span>
      </div>

      <div className="grid grid-cols-1 tablet:grid-cols-2 gap-2.5">
        {QC_CHECKLIST_ITEMS.map((item, idx) => {
          const checked = checklist[item.key] === true
          const inputId = `qc-check-${item.key}`

          return (
            <label
              key={item.key}
              htmlFor={inputId}
              className={clx(
                "min-h-[3.25rem] flex items-start gap-3 rounded-control border p-3.5 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-corewave-cyan",
                checked
                  ? "border-emerald-500/50 bg-emerald-950/35 text-white"
                  : "border-slate-700 bg-slate-950/70 text-slate-200 hover:border-slate-500"
              )}
            >
              <input
                id={inputId}
                type="checkbox"
                checked={checked}
                disabled={disabled || isSaving}
                onChange={(e) => onToggleCheck(item.key, e.target.checked)}
                data-testid={`qc-checkbox-${item.key}`}
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-500 bg-slate-900 text-corewave-cyan focus:ring-corewave-cyan"
              />
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold leading-tight">
                  <span className="font-mono text-xs text-slate-400 mr-1.5">
                    {idx + 1}.
                  </span>
                  {item.title}
                </span>
                <span className="text-xs text-slate-400 mt-1 leading-snug">
                  {item.detail}
                </span>
              </div>
            </label>
          )
        })}
      </div>

      {isApproved && (
        <div
          data-testid="qc-approved-banner"
          className="rounded-control border border-emerald-500/40 bg-emerald-950/40 p-4 flex flex-col gap-2"
        >
          <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
            <CheckCircleSolid className="w-5 h-5 shrink-0" />
            <span>QC Approved &amp; Logged</span>
          </div>
          <p className="text-xs text-slate-200 font-mono">
            Technician: {approvedBy || "Unknown"}
            {formattedApprovedTime ? ` · Approved at ${formattedApprovedTime}` : ""}
          </p>
          {dispatchNotificationLog && (
            <div className="rounded bg-slate-950/80 border border-slate-700 px-3 py-2 text-xs text-corewave-cyan font-mono">
              {dispatchNotificationLog}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800">
        {!allChecksComplete ? (
          <div className="flex items-center gap-2 text-xs text-amber-300">
            <ExclamationCircle className="w-4 h-4 shrink-0" />
            <span>
              Tick all {QC_CHECKLIST_ITEMS.length} mandatory checks above to
              unlock QC approval.
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              All QC checks verified. Ready to lock approval and notify
              dispatch.
            </span>
          </div>
        )}

        <MotionScaleButton
          type="button"
          onClick={onApproveQc}
          disabled={!allChecksComplete || isSaving || disabled}
          data-testid="mark-qc-approved-button"
          className={clx(
            "h-11 px-5 rounded-control font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white shrink-0",
            !allChecksComplete || disabled
              ? "bg-slate-800 text-slate-500 cursor-not-allowed"
              : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-sm"
          )}
        >
          {isSaving ? (
            <>
              <Spinner />
              <span>Saving QC...</span>
            </>
          ) : isApproved ? (
            "Re-Verify & Refresh QC Approval"
          ) : (
            "Mark as QC Approved"
          )}
        </MotionScaleButton>
      </div>
    </section>
  )
}
