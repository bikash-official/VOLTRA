export type AssemblyStatus =
  | "pending"
  | "allocating_parts"
  | "in_assembly"
  | "testing"
  | "qc_approved"
  | "ready_for_dispatch"

export interface WorkOrderItemManifest {
  line_item_id: string
  product_id: string | null
  variant_id: string | null
  sku: string | null
  title: string
  variant_title: string | null
  slot: string
  quantity: number
  picked: boolean
}

export interface SerialNumbersMap {
  cpu?: string
  motherboard?: string
  gpu?: string
  psu?: string
}

export interface QcChecklistState {
  post_successful: boolean
  ram_detected: boolean
  storage_detected: boolean
  gpu_seated: boolean
  stress_test_passed: boolean
  cable_management_passed: boolean
}

export interface AssemblyWorkOrderDto {
  id: string
  order_id: string
  order_display_id: number | null
  customer_name: string | null
  customer_email: string | null
  assembly_status: AssemblyStatus
  expected_dispatch_at: string | null
  manifest: WorkOrderItemManifest[] | null
  serial_numbers: SerialNumbersMap | null
  qc_checklist: QcChecklistState | null
  technician_notes: string | null
  qc_approved_by: string | null
  qc_approved_at: string | null
  dispatch_notified_at: string | null
  dispatch_notification_log: string | null
  created_at?: string
  updated_at?: string
}

export const ASSEMBLY_STATUS_LABELS: Record<AssemblyStatus, string> = {
  pending: "Pending",
  allocating_parts: "Allocating Parts",
  in_assembly: "In Assembly",
  testing: "Testing",
  qc_approved: "QC Approved",
  ready_for_dispatch: "Ready for Dispatch",
}

export const QC_CHECKLIST_ITEMS: Array<{
  key: keyof QcChecklistState
  title: string
  detail: string
}> = [
  {
    key: "post_successful",
    title: "POST Successful",
    detail: "Motherboard lights up and BIOS/UEFI is accessible without fault LEDs.",
  },
  {
    key: "ram_detected",
    title: "RAM Detected",
    detail: "Total installed memory capacity matches order and XMP/EXPO profile enabled.",
  },
  {
    key: "storage_detected",
    title: "Storage Detected",
    detail: "NVMe SSD / SATA drives recognized cleanly in BIOS and OS installer.",
  },
  {
    key: "gpu_seated",
    title: "GPU Seated Correctly",
    detail: "PCIe latch locked, power cables fully seated, display output verified.",
  },
  {
    key: "stress_test_passed",
    title: "Stress Test Passed",
    detail: "Mock 15-min CPU/GPU thermal load test logged within safe temperature bounds.",
  },
  {
    key: "cable_management_passed",
    title: "Cable Management Rated",
    detail: "Rear and front routing inspected for airflow clearance and tension relief (Pass).",
  },
]

export const EMPTY_QC_CHECKLIST: QcChecklistState = {
  post_successful: false,
  ram_detected: false,
  storage_detected: false,
  gpu_seated: false,
  stress_test_passed: false,
  cable_management_passed: false,
}

export function countCompletedQcChecks(
  checklist?: Partial<QcChecklistState> | null
): number {
  if (!checklist) return 0
  return QC_CHECKLIST_ITEMS.filter((item) => checklist[item.key] === true).length
}

export function isQcChecklistComplete(
  checklist?: Partial<QcChecklistState> | null
): boolean {
  return countCompletedQcChecks(checklist) === QC_CHECKLIST_ITEMS.length
}
