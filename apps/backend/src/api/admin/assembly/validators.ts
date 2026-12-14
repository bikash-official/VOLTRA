import { createFindParams } from "@medusajs/medusa/api/utils/validators";
import { z } from "@medusajs/framework/zod";
import { AssemblyStatus } from "../../../types/assembly";

export type AdminGetAssemblyWorkOrdersType = z.infer<
  typeof AdminGetAssemblyWorkOrders
>;
export const AdminGetAssemblyWorkOrders = createFindParams({
  limit: 50,
  offset: 0,
})
  .merge(
    z.object({
      status: z.string().optional(),
      q: z.string().optional(),
    })
  )
  .strict();

export const ManifestItemValidator = z.object({
  line_item_id: z.string(),
  product_id: z.string().nullable(),
  variant_id: z.string().nullable(),
  sku: z.string().nullable(),
  title: z.string(),
  variant_title: z.string().nullable(),
  slot: z.string(),
  quantity: z.number(),
  picked: z.boolean(),
});

export const SerialNumbersValidator = z.object({
  cpu: z.string().optional(),
  motherboard: z.string().optional(),
  gpu: z.string().optional(),
  psu: z.string().optional(),
});

export const QcChecklistValidator = z.object({
  post_successful: z.boolean(),
  ram_detected: z.boolean(),
  storage_detected: z.boolean(),
  gpu_seated: z.boolean(),
  stress_test_passed: z.boolean(),
  cable_management_passed: z.boolean(),
});

export type AdminUpdateAssemblyWorkOrderType = z.infer<
  typeof AdminUpdateAssemblyWorkOrder
>;
export const AdminUpdateAssemblyWorkOrder = z.object({
  assembly_status: z.nativeEnum(AssemblyStatus).optional(),
  manifest: z.array(ManifestItemValidator).optional(),
  serial_numbers: SerialNumbersValidator.optional(),
  qc_checklist: QcChecklistValidator.optional(),
  technician_notes: z.string().nullable().optional(),
  expected_dispatch_at: z.string().nullable().optional(),
  approve_qc: z.boolean().optional(),
});
