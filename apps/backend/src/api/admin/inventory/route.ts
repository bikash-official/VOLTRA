import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { resolveVariantsAvailabilityFromContainer } from "../../../lib/inventory-availability";
import { AUDIT_MODULE } from "../../../modules/audit";
import AuditModuleService from "../../../modules/audit/service";
import { INVENTORY_OPS_MODULE } from "../../../modules/inventory-ops";
import { ReservationStatus } from "../../../modules/inventory-ops/models";
import InventoryOpsModuleService from "../../../modules/inventory-ops/service";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const inventoryOps: InventoryOpsModuleService =
    req.scope.resolve(INVENTORY_OPS_MODULE);
  const auditService: AuditModuleService = req.scope.resolve(AUDIT_MODULE);

  const conditionFilter =
    typeof req.query.condition_category === "string"
      ? req.query.condition_category.trim().toLowerCase()
      : "";
  const locationFilter =
    typeof req.query.location_id === "string" ? req.query.location_id.trim() : "";

  const [{ data: variants }, warehouseRules, reservations, recentAudit] =
    await Promise.all([
      query.graph({
        entity: "product_variant",
        fields: [
          "id",
          "title",
          "sku",
          "manage_inventory",
          "allow_backorder",
          "product.id",
          "product.title",
          "product.handle",
          "inventory_items.inventory_item_id",
        ],
      }),
      inventoryOps.listWarehouseRules({}, { order: { location_name: "ASC" } }),
      inventoryOps.listStockReservations(
        {},
        { order: { created_at: "DESC" }, take: 200 }
      ),
      auditService.listAuditEntries(
        {},
        { order: { created_at: "DESC" }, take: 300 }
      ),
    ]);

  const variantIds = (variants as any[]).map((v) => v.id);
  const availMap = await resolveVariantsAvailabilityFromContainer(
    req.scope,
    variantIds
  );

  const items = (variants as any[])
    .map((v) => {
      const avail = availMap[v.id];
      if (!avail) return null;
      return {
        variant_id: v.id,
        inventory_item_id: v.inventory_items?.[0]?.inventory_item_id ?? null,
        product_id: v.product?.id ?? null,
        product_title: v.product?.title ?? v.title,
        product_handle: v.product?.handle ?? null,
        variant_title: v.title,
        sku: v.sku ?? null,
        manage_inventory: v.manage_inventory !== false,
        allow_backorder: v.allow_backorder === true,
        availability: avail,
      };
    })
    .filter((item): item is NonNullable<typeof item> => {
      if (!item) return false;
      if (
        conditionFilter &&
        ["new", "open_box", "refurbished"].includes(conditionFilter) &&
        item.availability.condition.condition_category !== conditionFilter
      ) {
        return false;
      }
      if (
        locationFilter &&
        !item.availability.locations.some(
          (l) => l.stock_location_id === locationFilter
        )
      ) {
        return false;
      }
      return true;
    });

  const lowStockAlerts = items.flatMap((it) =>
    it.availability.low_stock_alerts.map((alert) => ({
      ...alert,
      variant_id: it.variant_id,
      sku: it.sku,
      product_title: it.product_title,
    }))
  );

  const activeReservations = reservations.filter(
    (r) => r.status === ReservationStatus.ACTIVE
  );

  const inventoryAuditHistory = recentAudit
    .filter(
      (e: any) =>
        e.resource_type === "inventory_item" ||
        String(e.action || "").startsWith("inventory.") ||
        String(e.action || "").startsWith("purchase_order.")
    )
    .slice(0, 60);

  res.json({
    items,
    warehouses: warehouseRules,
    low_stock_alerts: lowStockAlerts,
    active_reservations: activeReservations,
    recent_reservations: reservations.slice(0, 50),
    audit_history: inventoryAuditHistory,
  });
};
