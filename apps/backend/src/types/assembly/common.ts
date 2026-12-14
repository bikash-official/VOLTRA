export enum AssemblyStatus {
  PENDING = "pending",
  ALLOCATING_PARTS = "allocating_parts",
  IN_ASSEMBLY = "in_assembly",
  TESTING = "testing",
  QC_APPROVED = "qc_approved",
  READY_FOR_DISPATCH = "ready_for_dispatch",
}

export interface WorkOrderItemManifest {
  line_item_id: string;
  product_id: string | null;
  variant_id: string | null;
  sku: string | null;
  title: string;
  variant_title: string | null;
  slot: string;
  quantity: number;
  picked: boolean;
}

export interface SerialNumbersMap {
  cpu?: string;
  motherboard?: string;
  gpu?: string;
  psu?: string;
}

export interface QcChecklistState {
  post_successful: boolean;
  ram_detected: boolean;
  storage_detected: boolean;
  gpu_seated: boolean;
  stress_test_passed: boolean;
  cable_management_passed: boolean;
}

export const EMPTY_QC_CHECKLIST: QcChecklistState = {
  post_successful: false,
  ram_detected: false,
  storage_detected: false,
  gpu_seated: false,
  stress_test_passed: false,
  cable_management_passed: false,
};
