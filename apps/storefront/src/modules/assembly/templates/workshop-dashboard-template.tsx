"use client"

import type { WorkshopStaffUser } from "@/lib/admin/auth"
import { CW_EASE_OUT, MotionScaleButton, PageTransition } from "@/lib/motion"
import { QcChecklist } from "@/modules/assembly/components/qc-checklist"
import {
  ASSEMBLY_STATUS_LABELS,
  AssemblyStatus,
  AssemblyWorkOrderDto,
  EMPTY_QC_CHECKLIST,
  QcChecklistState,
  SerialNumbersMap,
  WorkOrderItemManifest,
} from "@/modules/assembly/types"
import Spinner from "@/modules/common/icons/spinner"
import {
  ArrowPath,
  CheckCircleSolid,
  MagnifyingGlass,
  ShieldCheck,
  Tools,
} from "@medusajs/icons"
import { clx, toast } from "@medusajs/ui"
import { AnimatePresence, m } from "motion/react"
import { useRouter } from "next/navigation"
import React, { useMemo, useState } from "react"

const FILTER_TABS: Array<{ id: string; label: string }> = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "allocating_parts", label: "Allocating" },
  { id: "awaiting_qc", label: "Awaiting QC" },
  { id: "qc_approved", label: "QC Approved" },
  { id: "ready_for_dispatch", label: "Ready" },
]

function statusBadgeClasses(status: AssemblyStatus): string {
  switch (status) {
    case "pending":
      return "bg-slate-800 text-slate-200 border-slate-700"
    case "allocating_parts":
      return "bg-amber-500/15 text-amber-300 border-amber-500/30"
    case "in_assembly":
      return "bg-sky-500/15 text-sky-300 border-sky-500/30"
    case "testing":
      return "bg-violet-500/15 text-violet-300 border-violet-500/30"
    case "qc_approved":
    case "ready_for_dispatch":
      return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
    default:
      return "bg-slate-800 text-slate-200 border-slate-700"
  }
}

function formatAuDate(raw?: string | null): string {
  if (!raw) return "TBD"
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return "TBD"
  return d.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function WorkshopDashboardTemplate({
  staffUser,
  initialWorkOrders,
}: {
  staffUser: WorkshopStaffUser
  initialWorkOrders: AssemblyWorkOrderDto[]
}) {
  const router = useRouter()
  const [workOrders, setWorkOrders] =
    useState<AssemblyWorkOrderDto[]>(initialWorkOrders)
  const [selectedId, setSelectedId] = useState<string | null>(
    initialWorkOrders[0]?.id ?? null
  )
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Local editable drafts keyed by work order id cleanly
  const selectedOrder = useMemo(
    () => workOrders.find((wo) => wo.id === selectedId) ?? workOrders[0] ?? null,
    [workOrders, selectedId]
  )

  const [serialDrafts, setSerialDrafts] = useState<
    Record<string, SerialNumbersMap>
  >({})
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({})

  const filteredOrders = useMemo(() => {
    return workOrders.filter((wo) => {
      if (statusFilter === "awaiting_qc") {
        if (
          wo.assembly_status !== "in_assembly" &&
          wo.assembly_status !== "testing"
        ) {
          return false
        }
      } else if (statusFilter !== "all" && wo.assembly_status !== statusFilter) {
        return false
      }

      if (searchQuery.trim()) {
        const needle = searchQuery.trim().toLowerCase()
        const orderStr = wo.order_display_id ? `#${wo.order_display_id}` : ""
        const hay = [
          wo.id,
          wo.order_id,
          orderStr,
          wo.customer_name || "",
          wo.customer_email || "",
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(needle)) return false
      }

      return true
    })
  }, [workOrders, statusFilter, searchQuery])

  const refreshWorkOrders = async () => {
    setIsRefreshing(true)
    try {
      const res = await fetch("/api/admin/assembly", { cache: "no-store" })
      if (res.status === 401 || res.status === 403) {
        router.refresh()
        return
      }
      const data = await res.json()
      if (Array.isArray(data?.work_orders)) {
        setWorkOrders(data.work_orders)
        toast.success("Synced latest workshop queue from CoreWave backend.")
      }
    } catch {
      toast.error("Failed to refresh work orders.")
    } finally {
      setIsRefreshing(false)
    }
  }

  const updateWorkOrder = async (
    workOrderId: string,
    patch: Record<string, unknown>,
    successMessage?: string
  ) => {
    setIsSaving(true)
    try {
      const res = await fetch(
        `/api/admin/assembly/${encodeURIComponent(workOrderId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }
      )
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        toast.error(data?.message || "Could not update work order.")
        return false
      }

      if (data?.work_order) {
        setWorkOrders((prev) =>
          prev.map((wo) => (wo.id === workOrderId ? data.work_order : wo))
        )
      }
      if (successMessage) {
        toast.success(successMessage)
      }
      return true
    } catch {
      toast.error("Network error saving work order update.")
      return false
    } finally {
      setIsSaving(false)
    }
  }

  const handleSignOut = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" })
    router.refresh()
  }

  const currentSerials: SerialNumbersMap = selectedOrder
    ? serialDrafts[selectedOrder.id] ?? selectedOrder.serial_numbers ?? {}
    : {}

  const currentNotes: string = selectedOrder
    ? notesDrafts[selectedOrder.id] ?? selectedOrder.technician_notes ?? ""
    : ""

  const currentManifest: WorkOrderItemManifest[] = selectedOrder
    ? selectedOrder.manifest ?? []
    : []

  const currentChecklist: QcChecklistState = selectedOrder
    ? { ...EMPTY_QC_CHECKLIST, ...(selectedOrder.qc_checklist ?? {}) }
    : EMPTY_QC_CHECKLIST

  const pickedCount = currentManifest.filter((item) => item.picked).length

  const handleToggleManifestItem = async (lineItemId: string, picked: boolean) => {
    if (!selectedOrder) return
    const nextManifest = currentManifest.map((item) =>
      item.line_item_id === lineItemId ? { ...item, picked } : item
    )
    await updateWorkOrder(selectedOrder.id, { manifest: nextManifest })
  }

  const handleToggleQcCheck = async (
    key: keyof QcChecklistState,
    nextValue: boolean
  ) => {
    if (!selectedOrder) return
    const nextChecklist: QcChecklistState = {
      ...currentChecklist,
      [key]: nextValue,
    }
    await updateWorkOrder(selectedOrder.id, { qc_checklist: nextChecklist })
  }

  const handleSaveSerialsAndNotes = async (
    e?: React.FormEvent<HTMLFormElement>
  ) => {
    e?.preventDefault()
    if (!selectedOrder) return
    await updateWorkOrder(
      selectedOrder.id,
      {
        serial_numbers: currentSerials,
        technician_notes: currentNotes,
      },
      "Saved serial numbers and technician notes."
    )
  }

  const handleApproveQc = async () => {
    if (!selectedOrder) return
    await updateWorkOrder(
      selectedOrder.id,
      {
        qc_checklist: currentChecklist,
        serial_numbers: currentSerials,
        technician_notes: currentNotes,
        approve_qc: true,
      },
      "QC Approved — Ready-for-Dispatch notification logged."
    )
  }

  return (
    <PageTransition className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Workshop Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 small:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-corewave-cyan/15 text-corewave-cyan border border-corewave-cyan/30">
              <Tools className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
                CoreWave Commerce · Workshop Bench
              </p>
              <h1 className="text-base small:text-lg font-bold text-white truncate">
                Assembly &amp; Quality Control Dashboard
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden tablet:flex items-center gap-2 rounded-control border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-mono text-slate-200">{staffUser.email}</span>
              <span className="rounded bg-corewave-cyan/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-corewave-cyan">
                {staffUser.role}
              </span>
            </div>

            <MotionScaleButton
              type="button"
              onClick={refreshWorkOrders}
              disabled={isRefreshing}
              className="h-9 px-3 rounded-control border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan"
            >
              <ArrowPath
                className={clx("w-3.5 h-3.5", isRefreshing && "animate-spin")}
              />
              <span>Refresh</span>
            </MotionScaleButton>

            <button
              type="button"
              onClick={handleSignOut}
              className="h-9 px-3 rounded-control border border-slate-700 bg-slate-900 hover:bg-red-950/60 hover:border-red-500/40 text-xs font-semibold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="max-w-[1440px] mx-auto px-4 small:px-6 py-5">
        <div className="grid grid-cols-1 large:grid-cols-[360px_1fr] gap-5 items-start">
          {/* LEFT PANE: Filterable Active Work Orders */}
          <aside
            aria-label="Assembly Work Order Queue"
            className="rounded-card border border-slate-800 bg-slate-900 p-4 flex flex-col gap-3 large:sticky large:top-20"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Work Orders ({filteredOrders.length})
              </h2>
            </div>

            {/* Search Input */}
            <div className="relative">
              <MagnifyingGlass className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by #Order, ID, or customer..."
                aria-label="Filter work orders"
                className="h-10 w-full rounded-control border border-slate-700 bg-slate-950 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-corewave-cyan focus-visible:ring-2 focus-visible:ring-corewave-cyan"
              />
            </div>

            {/* Status Filter Pills */}
            <div
              role="tablist"
              aria-label="Work order status filters"
              className="flex flex-wrap gap-1.5"
            >
              {FILTER_TABS.map((tab) => {
                const active = statusFilter === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.id)}
                    className={clx(
                      "rounded-control border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan",
                      active
                        ? "border-corewave-cyan bg-corewave-cyan text-slate-950"
                        : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500"
                    )}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            {/* Work Order List */}
            <div className="flex flex-col gap-2 max-h-[62vh] overflow-y-auto pr-0.5">
              {filteredOrders.length === 0 ? (
                <div className="rounded-control border border-dashed border-slate-700 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
                  No work orders match this filter. Place a custom PC order from{" "}
                  <code className="font-mono text-corewave-cyan">
                    /au/pc-builder
                  </code>{" "}
                  to generate a live queue entry.
                </div>
              ) : (
                filteredOrders.map((wo) => {
                  const isSelected = selectedOrder?.id === wo.id
                  const items = wo.manifest ?? []
                  const picked = items.filter((i) => i.picked).length
                  return (
                    <button
                      key={wo.id}
                      type="button"
                      onClick={() => setSelectedId(wo.id)}
                      data-testid={`work-order-item-${wo.id}`}
                      className={clx(
                        "w-full text-left rounded-control border p-3.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan",
                        isSelected
                          ? "border-corewave-cyan bg-slate-950 ring-1 ring-corewave-cyan"
                          : "border-slate-800 bg-slate-950/60 hover:border-slate-600"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-white tabular-nums">
                          Order #{wo.order_display_id ?? wo.order_id.slice(-6)}
                        </span>
                        <span
                          className={clx(
                            "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                            statusBadgeClasses(wo.assembly_status)
                          )}
                        >
                          {ASSEMBLY_STATUS_LABELS[wo.assembly_status] ||
                            wo.assembly_status}
                        </span>
                      </div>

                      <p className="text-xs font-medium text-slate-200 mt-1 truncate">
                        {wo.customer_name || wo.customer_email || "Customer"}
                      </p>

                      <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                        <span>
                          {picked}/{items.length} parts picked
                        </span>
                        <span>Dispatch: {formatAuDate(wo.expected_dispatch_at)}</span>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </aside>

          {/* RIGHT PANE: Detailed Assembly & QC Workspace */}
          <main className="min-w-0">
            <AnimatePresence mode="wait">
              {!selectedOrder ? (
                <m.div
                  key="empty-work-order"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, ease: CW_EASE_OUT }}
                  className="rounded-card border border-slate-800 bg-slate-900 p-10 text-center"
                >
                  <Tools className="w-10 h-10 text-corewave-cyan mx-auto mb-3" />
                  <h2 className="text-lg font-bold text-white">
                    No Assembly Work Order Selected
                  </h2>
                  <p className="text-sm text-slate-400 max-w-md mx-auto mt-1.5">
                    Select a work order from the left panel, or complete a
                    Custom PC Builder checkout to automatically generate a live
                    build manifest.
                  </p>
                </m.div>
              ) : (
                <m.div
                  key={selectedOrder.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: CW_EASE_OUT }}
                  className="flex flex-col gap-5"
                >
                  {/* Order Info Header */}
                  <section className="rounded-card border border-slate-800 bg-slate-900 p-5">
                    <div className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono text-xs text-corewave-cyan font-semibold">
                            {selectedOrder.id}
                          </span>
                          <span
                            className={clx(
                              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase",
                              statusBadgeClasses(selectedOrder.assembly_status)
                            )}
                          >
                            {ASSEMBLY_STATUS_LABELS[selectedOrder.assembly_status]}
                          </span>
                        </div>
                        <h2 className="text-xl font-bold text-white mt-1 tabular-nums">
                          Order #
                          {selectedOrder.order_display_id ??
                            selectedOrder.order_id}{" "}
                          — {selectedOrder.customer_name || "Customer"}
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {selectedOrder.customer_email || "No customer email"}{" "}
                          · Expected Dispatch:{" "}
                          <span className="font-mono text-slate-200">
                            {formatAuDate(selectedOrder.expected_dispatch_at)}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <label
                          htmlFor="assembly-status-select"
                          className="text-xs font-mono uppercase text-slate-400"
                        >
                          Stage:
                        </label>
                        <select
                          id="assembly-status-select"
                          value={selectedOrder.assembly_status}
                          disabled={isSaving}
                          onChange={(e) =>
                            updateWorkOrder(
                              selectedOrder.id,
                              {
                                assembly_status: e.target.value as AssemblyStatus,
                              },
                              `Updated stage to ${
                                ASSEMBLY_STATUS_LABELS[
                                  e.target.value as AssemblyStatus
                                ]
                              }`
                            )
                          }
                          className="h-10 rounded-control border border-slate-700 bg-slate-950 px-3 text-sm font-semibold text-white focus:outline-none focus:border-corewave-cyan focus-visible:ring-2 focus-visible:ring-corewave-cyan"
                        >
                          {(
                            Object.keys(ASSEMBLY_STATUS_LABELS) as AssemblyStatus[]
                          ).map((statusKey) => (
                            <option key={statusKey} value={statusKey}>
                              {ASSEMBLY_STATUS_LABELS[statusKey]}
                            </option>
                          ))}
                        </select>

                        {selectedOrder.assembly_status === "qc_approved" && (
                          <MotionScaleButton
                            type="button"
                            disabled={isSaving}
                            onClick={() =>
                              updateWorkOrder(
                                selectedOrder.id,
                                { assembly_status: "ready_for_dispatch" },
                                "Work order marked Ready for Dispatch."
                              )
                            }
                            className="h-10 px-4 rounded-control bg-corewave-cyan hover:bg-corewave-cyan-hover text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                          >
                            <CheckCircleSolid className="w-4 h-4" />
                            <span>Mark Ready for Dispatch</span>
                          </MotionScaleButton>
                        )}
                      </div>
                    </div>

                    {/* Build Manifest Checklist */}
                    <div className="pt-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                          Build Manifest — Part Picked from Shelf
                        </h3>
                        <span className="font-mono text-xs text-corewave-cyan tabular-nums">
                          {pickedCount} / {currentManifest.length} Picked
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2">
                        {currentManifest.map((item) => {
                          const checkboxId = `pick-${item.line_item_id}`
                          return (
                            <label
                              key={item.line_item_id}
                              htmlFor={checkboxId}
                              className={clx(
                                "min-h-[3rem] flex items-center justify-between gap-3 rounded-control border px-3.5 py-2.5 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-corewave-cyan",
                                item.picked
                                  ? "border-corewave-cyan/40 bg-corewave-cyan/10"
                                  : "border-slate-800 bg-slate-950/70 hover:border-slate-600"
                              )}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <input
                                  id={checkboxId}
                                  type="checkbox"
                                  checked={item.picked}
                                  disabled={isSaving}
                                  onChange={(e) =>
                                    handleToggleManifestItem(
                                      item.line_item_id,
                                      e.target.checked
                                    )
                                  }
                                  className="h-5 w-5 shrink-0 rounded border-slate-500 bg-slate-900 text-corewave-cyan focus:ring-corewave-cyan"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-corewave-cyan">
                                      {item.slot}
                                    </span>
                                    <span className="text-sm font-semibold text-white truncate">
                                      {item.title}
                                    </span>
                                  </div>
                                  <p className="font-mono text-xs text-slate-400 mt-0.5">
                                    SKU: {item.sku || "N/A"}
                                    {item.variant_title
                                      ? ` · ${item.variant_title}`
                                      : ""}
                                    {` · Qty ${item.quantity}`}
                                  </p>
                                </div>
                              </div>

                                <span
                                className={clx(
                                  "text-xs font-mono font-semibold shrink-0",
                                  item.picked
                                    ? "text-corewave-cyan"
                                    : "text-slate-300"
                                )}
                              >
                                {item.picked ? "Picked" : "Shelf Pending"}
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  </section>

                  {/* Serial Number Tracking & Technician Notes */}
                  <section className="rounded-card border border-slate-800 bg-slate-900 p-5">
                    <form
                      onSubmit={handleSaveSerialsAndNotes}
                      className="flex flex-col gap-4"
                    >
                      <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
                            Warranty &amp; Barcode Scanner Traceability
                          </p>
                          <h3 className="text-base font-bold text-white mt-0.5">
                            Component Serial Numbers &amp; Bench Notes
                          </h3>
                        </div>
                        <MotionScaleButton
                          type="submit"
                          disabled={isSaving}
                          className="h-9 px-4 rounded-control bg-corewave-blue hover:bg-corewave-blue-hover text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                          {isSaving ? (
                            <>
                              <Spinner />
                              <span>Saving...</span>
                            </>
                          ) : (
                            "Save Serials & Notes"
                          )}
                        </MotionScaleButton>
                      </div>

                      <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3">
                        {(
                          [
                            { key: "cpu", label: "CPU Serial Number" },
                            {
                              key: "motherboard",
                              label: "Motherboard Serial Number",
                            },
                            { key: "gpu", label: "GPU Serial Number" },
                            { key: "psu", label: "PSU Serial Number" },
                          ] as const
                        ).map((field) => (
                          <div key={field.key}>
                            <label
                              htmlFor={`serial-${field.key}`}
                              className="block text-xs font-mono uppercase tracking-wide text-slate-300 mb-1"
                            >
                              {field.label}
                            </label>
                            <input
                              id={`serial-${field.key}`}
                              type="text"
                              value={currentSerials[field.key] ?? ""}
                              onChange={(e) => {
                                const val = e.target.value
                                setSerialDrafts((prev) => ({
                                  ...prev,
                                  [selectedOrder.id]: {
                                    ...currentSerials,
                                    [field.key]: val,
                                  },
                                }))
                              }}
                              placeholder={`Scan or type ${field.key.toUpperCase()} S/N...`}
                              data-testid={`serial-input-${field.key}`}
                              className="h-11 w-full rounded-control border border-slate-700 bg-slate-950 px-3.5 font-mono text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-corewave-cyan focus-visible:ring-2 focus-visible:ring-corewave-cyan"
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <label
                          htmlFor="technician-notes"
                          className="block text-xs font-mono uppercase tracking-wide text-slate-300 mb-1"
                        >
                          Technician Bench Notes
                        </label>
                        <textarea
                          id="technician-notes"
                          rows={3}
                          value={currentNotes}
                          onChange={(e) => {
                            const val = e.target.value
                            setNotesDrafts((prev) => ({
                              ...prev,
                              [selectedOrder.id]: val,
                            }))
                          }}
                          placeholder="Record BIOS version, fan curve tuning, XMP/EXPO profile stability, or packaging notes..."
                          className="w-full rounded-control border border-slate-700 bg-slate-950 p-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-corewave-cyan focus-visible:ring-2 focus-visible:ring-corewave-cyan"
                        />
                      </div>
                    </form>
                  </section>

                  {/* Mandatory QC Checklist */}
                  <QcChecklist
                    checklist={currentChecklist}
                    onToggleCheck={handleToggleQcCheck}
                    onApproveQc={handleApproveQc}
                    isSaving={isSaving}
                    isApproved={
                      selectedOrder.assembly_status === "qc_approved" ||
                      selectedOrder.assembly_status === "ready_for_dispatch"
                    }
                    approvedBy={selectedOrder.qc_approved_by}
                    approvedAt={selectedOrder.qc_approved_at}
                    dispatchNotificationLog={
                      selectedOrder.dispatch_notification_log
                    }
                  />
                </m.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>
    </PageTransition>
  )
}
