import { MedusaContainer } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { BRAND_MODULE } from "../modules/brand";
import BrandModuleService from "../modules/brand/service";
import { FINANCE_OPS_MODULE } from "../modules/finance-ops";
import { RefundRecordStatus } from "../modules/finance-ops/models";
import FinanceOpsModuleService from "../modules/finance-ops/service";
import { INVENTORY_OPS_MODULE } from "../modules/inventory-ops";
import InventoryOpsModuleService from "../modules/inventory-ops/service";
import { PROCUREMENT_MODULE } from "../modules/procurement";
import { PurchaseOrderStatus } from "../modules/procurement/models";
import ProcurementModuleService from "../modules/procurement/service";
import { RMA_MODULE } from "../modules/rma";
import { RmaStatus } from "../modules/rma/models";
import RmaModuleService from "../modules/rma/service";
import { SUPPLIER_MODULE } from "../modules/supplier";
import SupplierModuleService from "../modules/supplier/service";
import {
  BiLowStockInput,
  BiOrderLineInput,
  BiPeriodGranularity,
  BiSupplierPerfInput,
  buildBiReport,
  FullBiReport,
} from "../utils/bi-reports";

export async function generateLiveBiReport(
  container: MedusaContainer,
  options: {
    period: BiPeriodGranularity;
    from?: string | null;
    to?: string | null;
    role?: string | null;
  }
): Promise<FullBiReport> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const supplierService: SupplierModuleService =
    container.resolve(SUPPLIER_MODULE);
  const procurement: ProcurementModuleService =
    container.resolve(PROCUREMENT_MODULE);
  const inventoryOps: InventoryOpsModuleService =
    container.resolve(INVENTORY_OPS_MODULE);
  const rmaService: RmaModuleService = container.resolve(RMA_MODULE);
  const financeOps: FinanceOpsModuleService =
    container.resolve(FINANCE_OPS_MODULE);
  const brandService: BrandModuleService = container.resolve(BRAND_MODULE);

  const [
    { data: orders },
    { data: products },
    { data: variants },
    { data: locations },
    supplierProducts,
    suppliers,
    purchaseOrders,
    poLines,
    warehouseRules,
    rmas,
    refunds,
    brands,
  ] = await Promise.all([
    query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "status",
        "currency_code",
        "created_at",
        "total",
        "subtotal",
        "tax_total",
        "items.id",
        "items.title",
        "items.product_id",
        "items.variant_id",
        "items.variant_sku",
        "items.quantity",
        "items.subtotal",
        "items.tax_total",
        "items.total",
        "items.tax_lines.id",
        "items.tax_lines.rate",
        "items.tax_lines.total",
      ],
    }),
    query.graph({
      entity: "product",
      fields: ["id", "title", "metadata", "categories.id", "categories.handle", "categories.name"],
    }),
    query.graph({
      entity: "product_variant",
      fields: [
        "id",
        "sku",
        "title",
        "product.id",
        "product.title",
        "inventory_items.inventory_item_id",
        "inventory_items.inventory.location_levels.id",
        "inventory_items.inventory.location_levels.location_id",
        "inventory_items.inventory.location_levels.stocked_quantity",
      ],
    }),
    query.graph({
      entity: "stock_location",
      fields: ["id", "name"],
    }),
    supplierService.listSupplierProducts({}),
    supplierService.listSuppliers({}),
    procurement.listPurchaseOrders({}),
    procurement.listPurchaseOrderLines({}),
    inventoryOps.listWarehouseRules({}),
    rmaService.listRmas({}),
    financeOps.listCorewaveRefundRecords({ status: RefundRecordStatus.CAPTURED }),
    brandService.listBrands({}),
  ]);

  const brandNameByProductId = new Map<string, string>();
  if (brands.length > 0) {
    const { data: brandProducts } = await query
      .graph({
        entity: "corewave_brand",
        fields: ["id", "name", "products.id"],
      })
      .catch(() => ({ data: [] }));
    for (const b of (brandProducts ?? []) as any[]) {
      for (const p of b.products ?? []) {
        if (p?.id && b.name) brandNameByProductId.set(p.id, b.name);
      }
    }
  }

  const productById = new Map<string, any>(
    ((products ?? []) as any[]).map((p) => [p.id, p])
  );

  // Average or primary active supplier cost per variant (AUD)
  const costByVariant = new Map<string, number>();
  for (const sp of supplierProducts) {
    const cost = Number(sp.supplier_cost ?? 0);
    if (cost <= 0) continue;
    const prev = costByVariant.get(sp.product_variant_id);
    if (prev === undefined || cost < prev) {
      costByVariant.set(sp.product_variant_id, cost);
    }
  }

  const lines: BiOrderLineInput[] = [];
  let nonCanceledOrderCount = 0;
  let totalOrderRevenueAud = 0;

  for (const order of (orders ?? []) as any[]) {
    if (order.status === "canceled") continue;
    nonCanceledOrderCount += 1;
    totalOrderRevenueAud += Number(order.total ?? 0);

    for (const item of order.items ?? []) {
      const pid = item.product_id ?? null;
      const vid = item.variant_id ?? null;
      const prod = pid ? productById.get(pid) : null;
      const firstCat = prod?.categories?.[0] ?? null;
      const brandName =
        (pid ? brandNameByProductId.get(pid) : null) ||
        (typeof prod?.metadata?.brand === "string" ? prod.metadata.brand : null) ||
        "Unbranded";

      const taxLines = Array.isArray(item.tax_lines) ? item.tax_lines : [];
      const lineTotal = Number(item.total ?? Number(item.subtotal ?? 0) + Number(item.tax_total ?? 0));
      const lineTax = Number(item.tax_total ?? 0);
      const isExempt =
        prod?.metadata?.tax_classification === "GST_EXEMPT" ||
        (taxLines.length === 0 && lineTax === 0);

      lines.push({
        order_id: order.id,
        created_at: order.created_at,
        currency_code: order.currency_code || "aud",
        product_id: pid,
        variant_id: vid,
        sku: item.variant_sku ?? null,
        title: item.title ?? prod?.title ?? null,
        category_handle: firstCat?.handle ?? null,
        category_name: firstCat?.name ?? null,
        brand_name: brandName,
        quantity: Number(item.quantity ?? 1),
        line_total_aud: lineTotal,
        line_tax_aud: lineTax,
        is_gst_exempt: isExempt,
        unit_supplier_cost_aud:
          vid && costByVariant.has(vid) ? costByVariant.get(vid)! : null,
      });
    }
  }

  const locationNameById = new Map<string, string>(
    ((locations ?? []) as any[]).map((l) => [l.id, l.name])
  );
  const thresholdByLocationId = new Map<string, number>(
    warehouseRules.map((r) => [r.stock_location_id, Number(r.low_stock_threshold ?? 5)])
  );

  const lowStock: BiLowStockInput[] = [];
  for (const v of (variants ?? []) as any[]) {
    const invItem = v.inventory_items?.[0]?.inventory;
    for (const lvl of invItem?.location_levels ?? []) {
      const threshold = thresholdByLocationId.get(lvl.location_id) ?? 5;
      const stocked = Number(lvl.stocked_quantity ?? 0);
      if (stocked <= threshold) {
        lowStock.push({
          variant_id: v.id,
          sku: v.sku || "—",
          product_title: v.product?.title || v.title || "Hardware Variant",
          location_name: locationNameById.get(lvl.location_id) || lvl.location_id,
          stocked_quantity: stocked,
          low_stock_threshold: threshold,
        });
      }
    }
  }

  const supplierPerf: BiSupplierPerfInput[] = suppliers.map((sup) => {
    const supPos = purchaseOrders.filter((po) => po.supplier_id === sup.id);
    const poIds = new Set(supPos.map((po) => po.id));
    const linesForSup = poLines.filter((ln) => poIds.has(ln.purchase_order_id));
    const orderedUnits = linesForSup.reduce(
      (sum, l) => sum + Number(l.ordered_qty ?? 0),
      0
    );
    const receivedUnits = linesForSup.reduce(
      (sum, l) => sum + Number(l.received_qty ?? 0),
      0
    );
    const receivedPos = supPos.filter(
      (po) => po.status === PurchaseOrderStatus.RECEIVED
    );
    const leadDurations = receivedPos
      .map((po) => {
        if (!po.created_at || !po.updated_at) return null;
        const diff =
          (new Date(po.updated_at).getTime() - new Date(po.created_at).getTime()) /
          86400000;
        return Number.isFinite(diff) && diff >= 0 ? Math.round(diff * 10) / 10 : null;
      })
      .filter((d): d is number => d !== null);

    const avgActual =
      leadDurations.length > 0
        ? Math.round(
            (leadDurations.reduce((a, b) => a + b, 0) / leadDurations.length) * 10
          ) / 10
        : null;

    return {
      supplier_id: sup.id,
      supplier_name: sup.name,
      supplier_code: sup.code,
      lead_time_days: Number(sup.lead_time_days ?? 3),
      total_pos: supPos.length,
      received_pos: receivedPos.length,
      ordered_units: orderedUnits,
      received_units: receivedUnits,
      actual_avg_lead_days: avgActual,
    };
  });

  const refundedAmountAud = refunds.reduce(
    (sum, rf) => sum + Number(rf.amount_aud ?? 0),
    0
  );

  return buildBiReport({
    lines,
    lowStock,
    suppliers: supplierPerf,
    rmaRefund: {
      total_orders: nonCanceledOrderCount,
      total_revenue_aud: totalOrderRevenueAud,
      total_rmas: rmas.length,
      completed_rmas: rmas.filter((r) => r.status === RmaStatus.COMPLETED).length,
      total_refunds: refunds.length,
      refunded_amount_aud: refundedAmountAud,
    },
    period: options.period,
    from: options.from,
    to: options.to,
    role: options.role,
  });
}
