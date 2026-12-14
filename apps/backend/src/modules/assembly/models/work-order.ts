import { model } from "@medusajs/framework/utils";
import { AssemblyStatus } from "../../../types/assembly";

export const AssemblyWorkOrder = model.define("assembly_work_order", {
  id: model
    .id({
      prefix: "wo",
    })
    .primaryKey(),
  order_id: model.text().unique(),
  order_display_id: model.number().nullable(),
  customer_name: model.text().nullable(),
  customer_email: model.text().nullable(),
  assembly_status: model
    .enum(AssemblyStatus)
    .default(AssemblyStatus.PENDING),
  expected_dispatch_at: model.dateTime().nullable(),
  manifest: model.json().nullable(),
  serial_numbers: model.json().nullable(),
  qc_checklist: model.json().nullable(),
  technician_notes: model.text().nullable(),
  qc_approved_by: model.text().nullable(),
  qc_approved_at: model.dateTime().nullable(),
  dispatch_notified_at: model.dateTime().nullable(),
  dispatch_notification_log: model.text().nullable(),
});
