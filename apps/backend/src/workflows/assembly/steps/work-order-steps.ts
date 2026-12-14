import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { ASSEMBLY_MODULE } from "../../../modules/assembly";
import AssemblyModuleService from "../../../modules/assembly/service";
import { PREBUILT_MODULE } from "../../../modules/prebuilt";
import PrebuiltModuleService from "../../../modules/prebuilt/service";
import { emitAuditableEvent } from "../../../lib/audit-context";
import {
  AssemblyStatus,
  EMPTY_QC_CHECKLIST,
  QcChecklistState,
  SerialNumbersMap,
  WorkOrderItemManifest,
} from "../../../types/assembly";

const PC_COMPONENT_CATEGORY_HANDLES = new Set([
  "cpus",
  "motherboards",
  "ram",
  "gpus",
  "ssds",
  "hdds",
  "cases",
  "cooling",
  "power-supplies",
]);

const PC_COMPONENT_SLOTS = new Set([
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "storage",
  "case",
  "cooler",
  "psu",
  "os",
]);

function deriveSlotFromItem(item: any): string | null {
  const productMeta = item?.variant?.product?.metadata as
    | Record<string, unknown>
    | undefined;
  if (
    typeof productMeta?.pc_slot === "string" &&
    PC_COMPONENT_SLOTS.has(productMeta.pc_slot)
  ) {
    return productMeta.pc_slot;
  }

  const categories = (item?.variant?.product?.categories ?? []) as Array<{
    handle?: string;
  }>;
  for (const cat of categories) {
    switch (cat.handle) {
      case "cpus":
        return "cpu";
      case "motherboards":
        return "motherboard";
      case "ram":
        return "ram";
      case "gpus":
        return "gpu";
      case "ssds":
      case "hdds":
        return "storage";
      case "cases":
        return "case";
      case "cooling":
        return "cooler";
      case "power-supplies":
        return "psu";
      default:
        break;
    }
  }

  return null;
}

export function isCustomPcBuildOrder(order: any): boolean {
  if (!order) return false;
  if (
    order.metadata?.is_custom_pc_build === true ||
    typeof order.metadata?.prebuilt_recipe_id === "string"
  ) {
    return true;
  }

  const items = Array.isArray(order.items) ? order.items : [];
  let componentCount = 0;
  for (const item of items) {
    if (
      typeof item?.metadata?.prebuilt_recipe_id === "string" ||
      item?.metadata?.is_prebuilt === true ||
      typeof item?.variant?.metadata?.prebuilt_recipe_id === "string" ||
      item?.variant?.product?.metadata?.is_prebuilt === true
    ) {
      return true;
    }
    const slot = deriveSlotFromItem(item);
    const categories = (item?.variant?.product?.categories ?? []) as Array<{
      handle?: string;
    }>;
    const inPcCategory = categories.some(
      (c) => c.handle && PC_COMPONENT_CATEGORY_HANDLES.has(c.handle)
    );
    if (slot || inPcCategory) {
      componentCount += 1;
    }
  }

  return componentCount >= 2;
}

function addBusinessDays(date: Date, businessDays: number): Date {
  const result = new Date(date);
  let added = 0;
  while (added < businessDays) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) {
      added += 1;
    }
  }
  return result;
}

export const createWorkOrderStep = createStep(
  "create-assembly-work-order-step",
  async ({ orderId }: { orderId: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
    const assemblyService: AssemblyModuleService =
      container.resolve(ASSEMBLY_MODULE);
    const orderModule = container.resolve(Modules.ORDER);

    const { data: orders } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "email",
        "created_at",
        "metadata",
        "shipping_address.first_name",
        "shipping_address.last_name",
        "customer.first_name",
        "customer.last_name",
        "customer.email",
        "items.id",
        "items.title",
        "items.quantity",
        "items.metadata",
        "items.product_id",
        "items.variant_id",
        "items.variant_sku",
        "items.variant_title",
        "items.variant.id",
        "items.variant.sku",
        "items.variant.title",
        "items.variant.metadata",
        "items.variant.product.id",
        "items.variant.product.title",
        "items.variant.product.metadata",
        "items.variant.product.categories.handle",
      ],
      filters: { id: orderId },
    });

    const order = orders[0] as any;
    if (!order) {
      return new StepResponse(null, null);
    }

    if (!isCustomPcBuildOrder(order)) {
      return new StepResponse(null, null);
    }

    const existing = await assemblyService.listAssemblyWorkOrders({
      order_id: order.id,
    });
    if (existing.length > 0) {
      return new StepResponse(existing[0], null);
    }

    const firstName =
      order.shipping_address?.first_name || order.customer?.first_name || "";
    const lastName =
      order.shipping_address?.last_name || order.customer?.last_name || "";
    const customerName =
      `${firstName} ${lastName}`.trim() ||
      order.customer?.email ||
      order.email ||
      "CoreWave Customer";

    const prebuiltService: PrebuiltModuleService =
      container.resolve(PREBUILT_MODULE);
    const manifest: WorkOrderItemManifest[] = [];
    for (const item of order.items ?? []) {
      const recipeId =
        item?.metadata?.prebuilt_recipe_id ||
        item?.variant?.metadata?.prebuilt_recipe_id ||
        item?.variant?.product?.metadata?.prebuilt_recipe_id;
      if (typeof recipeId === "string" && recipeId) {
        const bomItems = await prebuiltService
          .listPrebuiltItems({ recipe_id: recipeId })
          .catch(() => []);
        const bomVariantIds = bomItems.map((b) => b.product_variant_id).filter(Boolean);
        if (bomVariantIds.length > 0) {
          const { data: bomVariants } = await query
            .graph({
              entity: "product_variant",
              fields: ["id", "title", "sku", "product.id", "product.title"],
              filters: { id: bomVariantIds },
            })
            .catch(() => ({ data: [] }));
          const varMap = new Map<string, any>(
            ((bomVariants ?? []) as any[]).map((v) => [v.id, v])
          );
          for (const bom of bomItems) {
            const v = varMap.get(bom.product_variant_id);
            manifest.push({
              line_item_id: `${item.id}:${bom.id}`,
              product_id: v?.product?.id ?? null,
              variant_id: bom.product_variant_id,
              sku: v?.sku ?? null,
              title: v?.product?.title || `Prebuilt Part (${bom.slot})`,
              variant_title: v?.title ?? null,
              slot: bom.slot || "component",
              quantity: Math.max(1, Number(bom.qty ?? 1)) * Math.max(1, Number(item.quantity ?? 1)),
              picked: false,
            });
          }
          continue;
        }
      }

      manifest.push({
        line_item_id: item.id,
        product_id: item.product_id ?? item.variant?.product?.id ?? null,
        variant_id: item.variant_id ?? item.variant?.id ?? null,
        sku: item.variant_sku ?? item.variant?.sku ?? null,
        title:
          item.variant?.product?.title || item.title || "Hardware Component",
        variant_title: item.variant_title ?? item.variant?.title ?? null,
        slot: deriveSlotFromItem(item) || "accessory",
        quantity: Number(item.quantity ?? 1),
        picked: false,
      });
    }

    const expectedDispatch = addBusinessDays(
      new Date(order.created_at ?? Date.now()),
      3
    );

    const created = await assemblyService.createAssemblyWorkOrders({
      order_id: order.id,
      order_display_id:
        typeof order.display_id === "number" ? order.display_id : null,
      customer_name: customerName,
      customer_email: order.email || order.customer?.email || null,
      assembly_status: AssemblyStatus.PENDING,
      expected_dispatch_at: expectedDispatch,
      manifest: manifest as unknown as Record<string, unknown>,
      serial_numbers: {} as SerialNumbersMap as unknown as Record<
        string,
        unknown
      >,
      qc_checklist: {
        ...EMPTY_QC_CHECKLIST,
      } as QcChecklistState as unknown as Record<string, unknown>,
      technician_notes: null,
      qc_approved_by: null,
      qc_approved_at: null,
      dispatch_notified_at: null,
      dispatch_notification_log: null,
    });

    await link.create({
      [Modules.ORDER]: {
        order_id: order.id,
      },
      [ASSEMBLY_MODULE]: {
        assembly_work_order_id: created.id,
      },
    });

    await orderModule.updateOrders(order.id, {
      metadata: {
        ...(order.metadata ?? {}),
        assembly_work_order_id: created.id,
        assembly_status: AssemblyStatus.PENDING,
      },
    });

    logger.info(
      `Created Assembly Work Order ${created.id} for Order #${order.display_id ?? order.id}`
    );

    return new StepResponse(created, {
      workOrderId: created.id,
      orderId: order.id,
    });
  },
  async (
    revert: { workOrderId: string; orderId: string } | null | undefined,
    { container }
  ) => {
    if (!revert) return;
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const assemblyService: AssemblyModuleService =
      container.resolve(ASSEMBLY_MODULE);

    await link
      .dismiss({
        [Modules.ORDER]: { order_id: revert.orderId },
        [ASSEMBLY_MODULE]: { assembly_work_order_id: revert.workOrderId },
      })
      .catch(() => undefined);

    await assemblyService.deleteAssemblyWorkOrders(revert.workOrderId);
  }
);

export const MANDATORY_QC_KEYS: Array<keyof QcChecklistState> = [
  "post_successful",
  "ram_detected",
  "storage_detected",
  "gpu_seated",
  "stress_test_passed",
  "cable_management_passed",
];

export function isQcChecklistComplete(checklist?: Partial<QcChecklistState> | null): boolean {
  if (!checklist) return false;
  return MANDATORY_QC_KEYS.every((key) => checklist[key] === true);
}

export type UpdateWorkOrderStepInput = {
  id: string;
  assembly_status?: AssemblyStatus;
  manifest?: WorkOrderItemManifest[];
  serial_numbers?: SerialNumbersMap;
  qc_checklist?: QcChecklistState;
  technician_notes?: string | null;
  expected_dispatch_at?: string | Date | null;
  approve_qc?: boolean;
  technician_id?: string;
  technician_email?: string;
};

export const updateWorkOrderStep = createStep(
  "update-assembly-work-order-step",
  async (input: UpdateWorkOrderStepInput, { container }) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
    const assemblyService: AssemblyModuleService =
      container.resolve(ASSEMBLY_MODULE);
    const orderModule = container.resolve(Modules.ORDER);

    const existingList = await assemblyService.listAssemblyWorkOrders({
      id: input.id,
    });
    const existing = existingList[0];
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Assembly work order ${input.id} not found.`
      );
    }

    const mergedChecklist: QcChecklistState = {
      ...EMPTY_QC_CHECKLIST,
      ...((existing.qc_checklist as Partial<QcChecklistState> | null) ?? {}),
      ...(input.qc_checklist ?? {}),
    };

    const nextStatus = input.approve_qc
      ? AssemblyStatus.QC_APPROVED
      : input.assembly_status ?? (existing.assembly_status as AssemblyStatus);

    const requiresCompletedQc =
      input.approve_qc === true ||
      nextStatus === AssemblyStatus.QC_APPROVED ||
      nextStatus === AssemblyStatus.READY_FOR_DISPATCH;

    if (requiresCompletedQc && !isQcChecklistComplete(mergedChecklist)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Cannot mark as QC Approved until all 6 mandatory QC checklist checks are ticked."
      );
    }

    const mergedSerials: SerialNumbersMap = {
      ...((existing.serial_numbers as SerialNumbersMap | null) ?? {}),
      ...(input.serial_numbers ?? {}),
    };

    const now = new Date();
    const isApprovingNow =
      input.approve_qc === true ||
      (nextStatus === AssemblyStatus.QC_APPROVED && !existing.qc_approved_at);

    const approverLabel =
      input.technician_email || input.technician_id || "workshop-admin";

    const updatePayload: Record<string, unknown> = {
      assembly_status: nextStatus,
      qc_checklist: mergedChecklist,
      serial_numbers: mergedSerials,
      ...(input.manifest !== undefined ? { manifest: input.manifest } : {}),
      ...(input.technician_notes !== undefined
        ? { technician_notes: input.technician_notes }
        : {}),
      ...(input.expected_dispatch_at !== undefined
        ? {
            expected_dispatch_at: input.expected_dispatch_at
              ? new Date(input.expected_dispatch_at)
              : null,
          }
        : {}),
    };

    if (isApprovingNow) {
      const notificationMessage = `Mock Ready-for-Dispatch Notification: Order #${
        existing.order_display_id ?? existing.order_id
      } (${existing.customer_email || "customer"}) approved by ${approverLabel} at ${now.toISOString()}.`;

      updatePayload.qc_approved_by = approverLabel;
      updatePayload.qc_approved_at = now;
      updatePayload.dispatch_notified_at = now;
      updatePayload.dispatch_notification_log = notificationMessage;

      logger.info(notificationMessage);
    }

    const updated = await assemblyService.updateAssemblyWorkOrders({
      id: existing.id,
      ...updatePayload,
    });

    const [order] = await orderModule.listOrders({ id: existing.order_id });
    if (order) {
      await orderModule.updateOrders(order.id, {
        metadata: {
          ...(order.metadata ?? {}),
          assembly_work_order_id: existing.id,
          assembly_status: nextStatus,
          ...(input.technician_notes !== undefined
            ? { technician_notes: input.technician_notes }
            : {}),
        },
      });
    }

    if (isApprovingNow) {
      await emitAuditableEvent(container, "assembly.qc_approved", {
        id: updated.id,
        order_id: updated.order_id,
        before: {
          assembly_status: existing.assembly_status,
          qc_approved_at: existing.qc_approved_at,
        },
        after: {
          id: updated.id,
          assembly_status: updated.assembly_status,
          qc_approved_by: updated.qc_approved_by,
          qc_approved_at: updated.qc_approved_at,
        },
      });
    }

    if (
      nextStatus === AssemblyStatus.READY_FOR_DISPATCH &&
      existing.assembly_status !== AssemblyStatus.READY_FOR_DISPATCH
    ) {
      await emitAuditableEvent(container, "assembly.ready_for_dispatch", {
        id: updated.id,
        order_id: updated.order_id,
        before: { assembly_status: existing.assembly_status },
        after: {
          id: updated.id,
          assembly_status: updated.assembly_status,
        },
      });
    }

    return new StepResponse(updated, { previous: existing });
  },
  async (revert: { previous: any } | undefined, { container }) => {
    if (!revert?.previous) return;
    const assemblyService: AssemblyModuleService =
      container.resolve(ASSEMBLY_MODULE);
    await assemblyService.updateAssemblyWorkOrders({
      id: revert.previous.id,
      assembly_status: revert.previous.assembly_status,
      manifest: revert.previous.manifest,
      serial_numbers: revert.previous.serial_numbers,
      qc_checklist: revert.previous.qc_checklist,
      technician_notes: revert.previous.technician_notes,
      qc_approved_by: revert.previous.qc_approved_by,
      qc_approved_at: revert.previous.qc_approved_at,
      dispatch_notified_at: revert.previous.dispatch_notified_at,
      dispatch_notification_log: revert.previous.dispatch_notification_log,
    });
  }
);
