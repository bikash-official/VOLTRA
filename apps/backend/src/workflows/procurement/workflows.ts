import crypto from "node:crypto";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { emitAuditableEvent, getAuditRequestContext } from "../../lib/audit-context";
import { ASSEMBLY_MODULE } from "../../modules/assembly";
import AssemblyModuleService from "../../modules/assembly/service";
import { AUDIT_MODULE } from "../../modules/audit";
import AuditModuleService from "../../modules/audit/service";
import { PROCUREMENT_MODULE } from "../../modules/procurement";
import { PurchaseOrderStatus } from "../../modules/procurement/models";
import ProcurementModuleService from "../../modules/procurement/service";
import { SUPPLIER_MODULE } from "../../modules/supplier";
import SupplierModuleService from "../../modules/supplier/service";
import { AssemblyStatus } from "../../types/assembly";

export interface CreatePurchaseOrderInput {
  supplier_id: string;
  stock_location_id: string;
  assembly_work_order_id?: string | null;
  expected_at?: string | Date | null;
  notes?: string | null;
  created_by?: string | null;
  lines: Array<{
    supplier_product_id?: string;
    product_variant_id: string;
    ordered_qty: number;
    unit_cost?: number;
  }>;
}

export interface TransitionPurchaseOrderInput {
  id: string;
  status: PurchaseOrderStatus;
  notes?: string | null;
}

export interface ReceivePurchaseOrderGoodsInput {
  po_id: string;
  received_by: string;
  notes?: string | null;
  items: Array<{
    po_line_id: string;
    qty_received: number;
  }>;
}

const VALID_PO_TRANSITIONS: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
  [PurchaseOrderStatus.DRAFT]: [
    PurchaseOrderStatus.SENT,
    PurchaseOrderStatus.SUPPLIER_CONFIRMED,
    PurchaseOrderStatus.CLOSED,
  ],
  [PurchaseOrderStatus.SENT]: [
    PurchaseOrderStatus.SUPPLIER_CONFIRMED,
    PurchaseOrderStatus.PARTIALLY_RECEIVED,
    PurchaseOrderStatus.RECEIVED,
    PurchaseOrderStatus.CLOSED,
  ],
  [PurchaseOrderStatus.SUPPLIER_CONFIRMED]: [
    PurchaseOrderStatus.PARTIALLY_RECEIVED,
    PurchaseOrderStatus.RECEIVED,
    PurchaseOrderStatus.CLOSED,
  ],
  [PurchaseOrderStatus.PARTIALLY_RECEIVED]: [
    PurchaseOrderStatus.PARTIALLY_RECEIVED,
    PurchaseOrderStatus.RECEIVED,
    PurchaseOrderStatus.CLOSED,
  ],
  [PurchaseOrderStatus.RECEIVED]: [PurchaseOrderStatus.CLOSED],
  [PurchaseOrderStatus.CLOSED]: [],
};

const createPurchaseOrderStep = createStep(
  "create-purchase-order",
  async (input: CreatePurchaseOrderInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const procurement: ProcurementModuleService =
      container.resolve(PROCUREMENT_MODULE);
    const supplierSvc: SupplierModuleService =
      container.resolve(SUPPLIER_MODULE);

    const supplier = await supplierSvc
      .retrieveSupplier(input.supplier_id)
      .catch(() => null);
    if (!supplier) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Supplier not found.");
    }

    const {
      data: [location],
    } = await query.graph({
      entity: "stock_location",
      fields: ["id", "name"],
      filters: { id: input.stock_location_id },
    });
    if (!location) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Target stock location not found."
      );
    }

    if (!input.lines?.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Purchase order requires at least one line."
      );
    }

    const variantIds = input.lines.map((l) => l.product_variant_id);
    const [{ data: variants }, supplierProds] = await Promise.all([
      query.graph({
        entity: "product_variant",
        fields: ["id", "title", "sku", "product.title"],
        filters: { id: variantIds },
      }),
      supplierSvc.listSupplierProducts({
        supplier_id: input.supplier_id,
        product_variant_id: variantIds,
      }),
    ]);

    const variantById = new Map<string, any>(
      (variants as any[]).map((v) => [v.id, v])
    );
    const spByVariantId = new Map<string, any>(
      supplierProds.map((sp) => [sp.product_variant_id, sp])
    );

    const poNumber = `PO-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const expectedAt = input.expected_at
      ? new Date(input.expected_at)
      : new Date(
          Date.now() + Math.max(1, supplier.lead_time_days) * 24 * 60 * 60 * 1000
        );

    const po = await procurement.createPurchaseOrders({
      po_number: poNumber,
      supplier_id: supplier.id,
      stock_location_id: location.id,
      assembly_work_order_id: input.assembly_work_order_id || null,
      status: PurchaseOrderStatus.DRAFT,
      currency_code: supplier.currency || "aud",
      expected_at: Number.isNaN(expectedAt.getTime()) ? null : expectedAt,
      notes: input.notes ?? null,
      created_by: input.created_by ?? null,
    });

    const linePayloads = input.lines.map((line) => {
      const v = variantById.get(line.product_variant_id);
      const sp = spByVariantId.get(line.product_variant_id);
      if (!v) {
        throw new MedusaError(
          MedusaError.Types.NOT_FOUND,
          `Variant ${line.product_variant_id} not found.`
        );
      }
      const spId = line.supplier_product_id || sp?.id || `manual_${v.id}`;
      const unitCost =
        typeof line.unit_cost === "number"
          ? Math.max(0, Math.round(line.unit_cost))
          : Number(sp?.supplier_cost ?? 0);

      return {
        purchase_order_id: po.id,
        supplier_product_id: spId,
        product_variant_id: v.id,
        sku: v.sku ?? sp?.supplier_sku ?? null,
        title: v.product?.title
          ? `${v.product.title} (${v.title})`
          : v.title || v.sku || v.id,
        ordered_qty: Math.max(1, Math.round(Number(line.ordered_qty))),
        received_qty: 0,
        unit_cost: unitCost,
      };
    });

    const createdLines =
      await procurement.createPurchaseOrderLines(linePayloads);

    return new StepResponse({
      ...po,
      lines: Array.isArray(createdLines) ? createdLines : [createdLines],
    });
  }
);

const transitionPurchaseOrderStep = createStep(
  "transition-purchase-order",
  async (input: TransitionPurchaseOrderInput, { container }) => {
    const procurement: ProcurementModuleService =
      container.resolve(PROCUREMENT_MODULE);
    const po = await procurement
      .retrievePurchaseOrder(input.id, { relations: ["lines", "receipts"] })
      .catch(() => null);
    if (!po) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Purchase order ${input.id} not found.`
      );
    }

    const current = po.status as PurchaseOrderStatus;
    if (
      current !== input.status &&
      !VALID_PO_TRANSITIONS[current]?.includes(input.status)
    ) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Invalid purchase order transition: ${current} -> ${input.status}`
      );
    }

    const updated = await procurement.updatePurchaseOrders({
      id: po.id,
      status: input.status,
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    });

    return new StepResponse(updated);
  }
);

const receivePurchaseOrderGoodsStep = createStep(
  "receive-purchase-order-goods",
  async (input: ReceivePurchaseOrderGoodsInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const procurement: ProcurementModuleService =
      container.resolve(PROCUREMENT_MODULE);
    const inventoryService = container.resolve(Modules.INVENTORY) as any;
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);

    const po = await procurement
      .retrievePurchaseOrder(input.po_id, { relations: ["lines", "receipts"] })
      .catch(() => null);
    if (!po) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Purchase order ${input.po_id} not found.`
      );
    }

    const poStatus = po.status as PurchaseOrderStatus;
    if (
      ![
        PurchaseOrderStatus.SENT,
        PurchaseOrderStatus.SUPPLIER_CONFIRMED,
        PurchaseOrderStatus.PARTIALLY_RECEIVED,
      ].includes(poStatus)
    ) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Cannot receive goods for purchase order in status '${poStatus}'.`
      );
    }

    const linesById = new Map<string, any>(
      ((po.lines ?? []) as any[]).map((l) => [l.id, l])
    );

    if (!input.items?.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "At least one receipt line item is required."
      );
    }

    const variantIds = Array.from(
      new Set(
        input.items
          .map((it) => linesById.get(it.po_line_id)?.product_variant_id)
          .filter(Boolean)
      )
    );

    const { data: variants } = await query.graph({
      entity: "product_variant",
      fields: ["id", "sku", "title", "inventory_items.inventory_item_id"],
      filters: { id: variantIds },
    });
    const invItemByVariant = new Map<string, string>();
    for (const v of variants as any[]) {
      const iid = v?.inventory_items?.[0]?.inventory_item_id;
      if (iid) invItemByVariant.set(v.id, iid);
    }

    const receiptNumber = `GRN-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const receiptItemsSnapshot: Array<{
      po_line_id: string;
      product_variant_id: string;
      inventory_item_id: string | null;
      qty_received: number;
      before_qty: number;
      after_qty: number;
    }> = [];

    const httpCtx = getAuditRequestContext();

    for (const item of input.items) {
      const line = linesById.get(item.po_line_id);
      if (!line) {
        throw new MedusaError(
          MedusaError.Types.NOT_FOUND,
          `PO line ${item.po_line_id} not found on PO ${po.po_number}.`
        );
      }

      const qtyRecv = Math.round(Number(item.qty_received));
      if (!Number.isFinite(qtyRecv) || qtyRecv <= 0) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          `qty_received must be > 0 for line ${line.id}.`
        );
      }

      const remaining = Math.max(0, Number(line.ordered_qty) - Number(line.received_qty));
      if (qtyRecv > remaining) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          `Cannot receive ${qtyRecv} for '${line.title}'; only ${remaining} remaining.`
        );
      }

      const invItemId = invItemByVariant.get(line.product_variant_id) ?? null;
      let beforeQty = 0;
      let afterQty = qtyRecv;

      if (invItemId) {
        const levels = await inventoryService.listInventoryLevels({
          inventory_item_id: invItemId,
          location_id: po.stock_location_id,
        });
        const existingLevel = levels?.[0];
        if (existingLevel) {
          beforeQty = Number(existingLevel.stocked_quantity ?? 0);
          await inventoryService.adjustInventory(
            invItemId,
            po.stock_location_id,
            qtyRecv
          );
          afterQty = beforeQty + qtyRecv;
        } else {
          await inventoryService.createInventoryLevels({
            inventory_item_id: invItemId,
            location_id: po.stock_location_id,
            stocked_quantity: qtyRecv,
          });
          beforeQty = 0;
          afterQty = qtyRecv;
        }

        // Write immutable audit row for inventory increment (idempotent per PO+receipt+item)
        await auditService.record({
          actor_id: httpCtx?.actorId || input.received_by || "system",
          actor_email: httpCtx?.actorEmail || null,
          actor_role: httpCtx?.actorRole || "purchasing_manager",
          action: "inventory.goods_receipt.increment",
          resource_type: "inventory_item",
          resource_id: invItemId,
          before: {
            inventory_item_id: invItemId,
            stock_location_id: po.stock_location_id,
            product_variant_id: line.product_variant_id,
            stocked_quantity: beforeQty,
            po_number: po.po_number,
          },
          after: {
            inventory_item_id: invItemId,
            stock_location_id: po.stock_location_id,
            product_variant_id: line.product_variant_id,
            stocked_quantity: afterQty,
            qty_received: qtyRecv,
            po_number: po.po_number,
            receipt_number: receiptNumber,
          },
          ip: httpCtx?.ip || null,
          user_agent: httpCtx?.userAgent || "procurement-goods-receipt",
          request_id: `grn:${receiptNumber}:${invItemId}`,
        });
      }

      await procurement.updatePurchaseOrderLines({
        id: line.id,
        received_qty: Number(line.received_qty) + qtyRecv,
      });
      line.received_qty = Number(line.received_qty) + qtyRecv;

      receiptItemsSnapshot.push({
        po_line_id: line.id,
        product_variant_id: line.product_variant_id,
        inventory_item_id: invItemId,
        qty_received: qtyRecv,
        before_qty: beforeQty,
        after_qty: afterQty,
      });
    }

    const receipt = await procurement.createGoodsReceipts({
      receipt_number: receiptNumber,
      purchase_order_id: po.id,
      stock_location_id: po.stock_location_id,
      received_by: input.received_by,
      notes: input.notes ?? null,
      items: receiptItemsSnapshot as unknown as Record<string, unknown>,
      received_at: new Date(),
    });

    const allReceived = Array.from(linesById.values()).every(
      (l) => Number(l.received_qty) >= Number(l.ordered_qty)
    );
    const nextStatus = allReceived
      ? PurchaseOrderStatus.RECEIVED
      : PurchaseOrderStatus.PARTIALLY_RECEIVED;

    const updatedPo = await procurement.updatePurchaseOrders({
      id: po.id,
      status: nextStatus,
    });

    // If PO is linked to a custom PC assembly work order & all lines received, advance work order
    if (allReceived && po.assembly_work_order_id) {
      try {
        const asmSvc: AssemblyModuleService =
          container.resolve(ASSEMBLY_MODULE);
        const [wo] = await asmSvc.listAssemblyWorkOrders({
          id: po.assembly_work_order_id,
        });
        if (wo) {
          const noteSuffix = `[PO ${po.po_number} / ${receiptNumber}] Parts received into warehouse.`;
          const mergedNote = wo.technician_notes
            ? `${wo.technician_notes}\n${noteSuffix}`
            : noteSuffix;
          await asmSvc.updateAssemblyWorkOrders({
            id: wo.id,
            assembly_status:
              wo.assembly_status === AssemblyStatus.PENDING
                ? AssemblyStatus.ALLOCATING_PARTS
                : wo.assembly_status,
            technician_notes: mergedNote,
          });
        }
      } catch {
        // Non-fatal if assembly order lookup fails
      }
    }

    await emitAuditableEvent(container, "inventory.updated", {
      id: receiptItemsSnapshot[0]?.inventory_item_id || po.id,
      po_id: po.id,
      receipt_number: receiptNumber,
      items: receiptItemsSnapshot,
      request_id: httpCtx?.requestId ?? `grn:${receiptNumber}:po`,
    });

    return new StepResponse({
      purchase_order: updatedPo,
      receipt,
      items: receiptItemsSnapshot,
    });
  }
);

export const createPurchaseOrderWorkflow = createWorkflow(
  "create-purchase-order",
  (input: CreatePurchaseOrderInput) =>
    new WorkflowResponse(createPurchaseOrderStep(input))
);

export const transitionPurchaseOrderWorkflow = createWorkflow(
  "transition-purchase-order",
  (input: TransitionPurchaseOrderInput) =>
    new WorkflowResponse(transitionPurchaseOrderStep(input))
);

export const receivePurchaseOrderGoodsWorkflow = createWorkflow(
  "receive-purchase-order-goods",
  (input: ReceivePurchaseOrderGoodsInput) =>
    new WorkflowResponse(receivePurchaseOrderGoodsStep(input))
);
