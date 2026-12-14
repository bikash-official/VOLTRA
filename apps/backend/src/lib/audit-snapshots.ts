import { MedusaContainer } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { ASSEMBLY_MODULE } from "../modules/assembly";
import AssemblyModuleService from "../modules/assembly/service";
import { FINANCE_OPS_MODULE } from "../modules/finance-ops";
import FinanceOpsModuleService from "../modules/finance-ops/service";
import { INVENTORY_OPS_MODULE } from "../modules/inventory-ops";
import InventoryOpsModuleService from "../modules/inventory-ops/service";
import { MERCHANDISING_MODULE } from "../modules/merchandising";
import MerchandisingModuleService from "../modules/merchandising/service";
import { PROCUREMENT_MODULE } from "../modules/procurement";
import ProcurementModuleService from "../modules/procurement/service";
import { REVIEW_MODULE } from "../modules/review";
import ReviewModuleService from "../modules/review/service";
import { RMA_MODULE } from "../modules/rma";
import RmaModuleService from "../modules/rma/service";
import { SUPPLIER_MODULE } from "../modules/supplier";
import SupplierModuleService from "../modules/supplier/service";
import { SUPPORT_MODULE } from "../modules/support";
import SupportModuleService from "../modules/support/service";
import { normalizeStaffRole } from "./rbac";

export interface ClassifiedAdminTarget {
  action: string;
  resourceType: string;
  resourceId: string | null;
}

export function classifyAdminAuditTarget(
  method: string,
  rawPath: string,
  body?: Record<string, unknown> | null
): ClassifiedAdminTarget {
  const cleanPath = rawPath.split("?")[0].replace(/\/+$/, "");
  const segments = cleanPath.split("/").filter(Boolean); // ["admin", ...]
  const m = method.toUpperCase();
  const group = segments[1] || "admin";
  const maybeId =
    segments[2] &&
    !["reorder", "assign", "batch"].includes(segments[2].toLowerCase())
      ? segments[2]
      : null;

  // Products / Variants / Prices
  if (group === "products") {
    const hasPricesPayload =
      Boolean(body?.prices) ||
      (Array.isArray(body?.variants) &&
        body.variants.some((v: any) => Array.isArray(v?.prices))) ||
      cleanPath.includes("/variants") ||
      cleanPath.includes("/prices");

    if (m === "DELETE") {
      return {
        action: "product.delete",
        resourceType: "product",
        resourceId: maybeId,
      };
    }
    if (maybeId && hasPricesPayload) {
      return {
        action: "product.price.update",
        resourceType: "product",
        resourceId: maybeId,
      };
    }
    return {
      action: maybeId ? "product.update" : "product.create",
      resourceType: "product",
      resourceId: maybeId,
    };
  }

  // Price lists
  if (group === "price-lists") {
    return {
      action: maybeId ? "product.price.update" : "price_list.create",
      resourceType: "price_list",
      resourceId: maybeId,
    };
  }

  // Inventory ops / adjustments
  if (group === "inventory" || group === "inventory-items" || group === "stock-locations") {
    if (cleanPath.endsWith("/adjust")) {
      return {
        action: "inventory.updated",
        resourceType: "inventory_item",
        resourceId:
          typeof body?.inventory_item_id === "string"
            ? body.inventory_item_id
            : maybeId,
      };
    }
    return {
      action:
        m === "DELETE"
          ? "inventory.delete"
          : cleanPath.endsWith("/sweep")
            ? "inventory.reservations.sweep"
            : "inventory.updated",
      resourceType: group === "stock-locations" ? "stock_location" : "inventory_item",
      resourceId:
        typeof body?.inventory_item_id === "string"
          ? body.inventory_item_id
          : maybeId,
    };
  }

  // Warehouses & Dispatch Rules
  if (group === "warehouses" || group === "dispatch-rules") {
    return {
      action: `${group.replace(/-/g, "_")}.upsert`,
      resourceType: "warehouse_rule",
      resourceId:
        typeof body?.stock_location_id === "string"
          ? body.stock_location_id
          : maybeId,
    };
  }

  // Suppliers
  if (group === "suppliers") {
    if (cleanPath.endsWith("/sync-stub")) {
      return {
        action: "supplier.stub_sync",
        resourceType: "supplier",
        resourceId: maybeId,
      };
    }
    if (cleanPath.endsWith("/catalog/import")) {
      return {
        action: "supplier.catalog.import",
        resourceType: "supplier",
        resourceId: null,
      };
    }
    if (cleanPath.endsWith("/products")) {
      return {
        action: "supplier_product.upsert",
        resourceType: "supplier",
        resourceId: maybeId,
      };
    }
    return {
      action:
        m === "DELETE"
          ? "supplier.archive"
          : maybeId
            ? "supplier.update"
            : "supplier.upsert",
      resourceType: "supplier",
      resourceId: maybeId,
    };
  }

  // Purchase Orders & Goods Receipts
  if (group === "purchase-orders") {
    if (cleanPath.endsWith("/receive")) {
      return {
        action: "purchase_order.receive",
        resourceType: "purchase_order",
        resourceId: maybeId,
      };
    }
    const status = String(body?.status || "").toLowerCase();
    return {
      action:
        maybeId && status
          ? `purchase_order.${status}`
          : maybeId
            ? "purchase_order.update"
            : "purchase_order.create",
      resourceType: "purchase_order",
      resourceId: maybeId,
    };
  }

  // B2B Quotes
  if (group === "quotes") {
    if (cleanPath.endsWith("/send")) {
      return {
        action: "quote.approved",
        resourceType: "quote",
        resourceId: maybeId,
      };
    }
    if (cleanPath.endsWith("/reject")) {
      return {
        action: "quote.rejected",
        resourceType: "quote",
        resourceId: maybeId,
      };
    }
    if (cleanPath.endsWith("/messages")) {
      return {
        action: "quote.message.create",
        resourceType: "quote",
        resourceId: maybeId,
      };
    }
    return {
      action: maybeId ? "quote.update" : "quote.create",
      resourceType: "quote",
      resourceId: maybeId,
    };
  }

  // B2B Approvals
  if (group === "approvals") {
    return {
      action: "approval.decided",
      resourceType: "approval",
      resourceId: maybeId,
    };
  }

  // Assembly & QC
  if (group === "assembly") {
    if (body?.approve_qc === true || body?.assembly_status === "qc_approved") {
      return {
        action: "assembly.qc_approved",
        resourceType: "assembly_work_order",
        resourceId: maybeId,
      };
    }
    if (body?.assembly_status === "ready_for_dispatch") {
      return {
        action: "assembly.ready_for_dispatch",
        resourceType: "assembly_work_order",
        resourceId: maybeId,
      };
    }
    return {
      action: maybeId ? "assembly.work_order.update" : "assembly.work_order.create",
      resourceType: "assembly_work_order",
      resourceId: maybeId,
    };
  }

  // Product Reviews
  if (group === "reviews") {
    const status = String(body?.status || "").toLowerCase();
    return {
      action:
        status === "approved"
          ? "review.approved"
          : status === "rejected"
            ? "review.rejected"
            : "review.moderated",
      resourceType: "product_review",
      resourceId: maybeId,
    };
  }

  // Merchandising
  if (group === "merchandising") {
    const sub = segments[2] || "merchandising";
    const subId =
      segments[3] && segments[3] !== "reorder" ? segments[3] : null;
    if (sub === "campaigns") {
      const action =
        m === "DELETE"
          ? "merchandising.campaign.delete"
          : String(body?.status || "").toLowerCase() === "active"
            ? "merchandising.campaign.published"
            : subId
              ? "merchandising.campaign.update"
              : "merchandising.campaign.create";
      return { action, resourceType: "merchandising_campaign", resourceId: subId };
    }
    if (sub === "sections") {
      return {
        action:
          m === "DELETE"
            ? "merchandising.section.delete"
            : segments[3] === "reorder"
              ? "merchandising.sections.reorder"
              : subId
                ? "merchandising.section.update"
                : "merchandising.section.create",
        resourceType: "merchandising_homepage_section",
        resourceId: subId,
      };
    }
    if (sub === "bundles") {
      return {
        action:
          m === "DELETE"
            ? "merchandising.bundle.delete"
            : subId
              ? "merchandising.bundle.update"
              : "merchandising.bundle.create",
        resourceType: "merchandising_bundle",
        resourceId: subId,
      };
    }
    if (sub === "announcements") {
      return {
        action:
          m === "DELETE"
            ? "merchandising.announcement.delete"
            : subId
              ? "merchandising.announcement.update"
              : "merchandising.announcement.create",
        resourceType: "merchandising_announcement_slide",
        resourceId: subId,
      };
    }
    if (sub === "conditions") {
      return {
        action: "merchandising.condition.upsert",
        resourceType: "merchandising_condition_grading",
        resourceId:
          typeof body?.product_variant_id === "string"
            ? body.product_variant_id
            : subId,
      };
    }
  }

  // Staff Roles
  if (group === "roles") {
    return {
      action: "staff.role.changed",
      resourceType: "user",
      resourceId:
        typeof body?.user_id === "string" ? body.user_id : maybeId,
    };
  }

  // Users
  if (group === "users") {
    if (body && typeof (body as any)?.metadata?.role === "string") {
      return {
        action: "staff.role.changed",
        resourceType: "user",
        resourceId: maybeId,
      };
    }
  }

  // Orders / Payments
  if (group === "orders") {
    if (cleanPath.endsWith("/cancel")) {
      return { action: "order.canceled", resourceType: "order", resourceId: maybeId };
    }
    return {
      action: maybeId ? "order.update" : "order.create",
      resourceType: "order",
      resourceId: maybeId,
    };
  }

  if (group === "payments") {
    if (cleanPath.endsWith("/capture")) {
      return { action: "payment.captured", resourceType: "payment", resourceId: maybeId };
    }
    if (cleanPath.endsWith("/refund")) {
      return { action: "payment.refunded", resourceType: "payment", resourceId: maybeId };
    }
  }

  if (group === "rmas") {
    const status = String(body?.status || "").toLowerCase();
    return {
      action: status ? `rma.${status}` : maybeId ? "rma.update" : "rma.create",
      resourceType: "rma",
      resourceId: maybeId,
    };
  }

  if (group === "support") {
    const ticketId =
      segments[2] === "tickets" && segments[3] ? segments[3] : null;
    return {
      action:
        cleanPath.includes("/messages")
          ? "support.message.create"
          : ticketId
            ? "support.ticket.updated"
            : "support.ticket.create",
      resourceType: "support_ticket",
      resourceId: ticketId,
    };
  }

  if (group === "refunds") {
    if (segments[2] === "reasons") {
      return {
        action: m === "DELETE" ? "refund_reason.delete" : "refund_reason.upsert",
        resourceType: "refund_reason",
        resourceId: segments[3] || null,
      };
    }
    return {
      action: maybeId ? "refund.update" : "refund.captured",
      resourceType: "refund",
      resourceId: maybeId,
    };
  }

  if (group === "invoices") {
    return {
      action: maybeId ? "invoice.update" : "invoice.generated",
      resourceType: "invoice",
      resourceId: maybeId,
    };
  }

  const verb =
    m === "DELETE" ? "delete" : maybeId ? "update" : "create";
  return {
    action: `${group.replace(/-/g, "_")}.${verb}`,
    resourceType: group.replace(/-/g, "_"),
    resourceId: maybeId,
  };
}

export async function captureResourceSnapshot(
  container: MedusaContainer,
  resourceType: string,
  resourceId: string | null | undefined
): Promise<Record<string, unknown> | null> {
  if (!resourceId) return null;

  try {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);

    if (resourceType === "product" || resourceType === "product_variant") {
      const entity = resourceType === "product_variant" ? "product_variant" : "product";
      const fields =
        entity === "product"
          ? [
              "id",
              "title",
              "handle",
              "status",
              "variants.id",
              "variants.sku",
              "variants.title",
              "variants.prices.id",
              "variants.prices.currency_code",
              "variants.prices.amount",
            ]
          : [
              "id",
              "sku",
              "title",
              "product_id",
              "prices.id",
              "prices.currency_code",
              "prices.amount",
            ];

      const {
        data: [record],
      } = await query.graph({
        entity,
        fields,
        filters: { id: resourceId },
      });

      if (!record) return null;
      if (entity === "product" && Array.isArray((record as any).variants)) {
        const prod = record as any;
        return {
          id: prod.id,
          title: prod.title,
          status: prod.status,
          variants: prod.variants.map((v: any) => ({
            id: v.id,
            sku: v.sku,
            title: v.title,
            prices: Array.isArray(v.prices)
              ? v.prices.map((p: any) => ({
                  currency_code: p.currency_code,
                  amount: p.amount,
                }))
              : [],
          })),
        };
      }
      return record as Record<string, unknown>;
    }

    if (resourceType === "quote") {
      const {
        data: [quote],
      } = await query.graph({
        entity: "quote",
        fields: ["id", "status", "draft_order_id", "customer_id", "updated_at"],
        filters: { id: resourceId },
      });
      return quote ? (quote as Record<string, unknown>) : null;
    }

    if (resourceType === "approval") {
      const {
        data: [approval],
      } = await query.graph({
        entity: "approval",
        fields: ["id", "status", "type", "cart_id", "handled_by", "updated_at"],
        filters: { id: resourceId },
      });
      return approval ? (approval as Record<string, unknown>) : null;
    }

    if (resourceType === "assembly_work_order") {
      const assemblyService: AssemblyModuleService =
        container.resolve(ASSEMBLY_MODULE);
      const [wo] = await assemblyService.listAssemblyWorkOrders({
        id: resourceId,
      });
      if (!wo) return null;
      return {
        id: wo.id,
        order_id: wo.order_id,
        assembly_status: wo.assembly_status,
        qc_approved_at: wo.qc_approved_at,
        qc_approved_by: wo.qc_approved_by,
        qc_checklist: wo.qc_checklist,
        serial_numbers: wo.serial_numbers,
        technician_notes: wo.technician_notes,
      };
    }

    if (resourceType === "product_review") {
      const reviewService: ReviewModuleService =
        container.resolve(REVIEW_MODULE);
      const [review] = await reviewService.listProductReviews({
        id: resourceId,
      });
      return review
        ? {
            id: review.id,
            product_id: review.product_id,
            rating: review.rating,
            status: review.status,
            title: review.title,
          }
        : null;
    }

    if (resourceType === "merchandising_campaign") {
      const svc: MerchandisingModuleService =
        container.resolve(MERCHANDISING_MODULE);
      const [item] = await svc.listCampaigns({ id: resourceId });
      return item ? (item as unknown as Record<string, unknown>) : null;
    }

    if (resourceType === "merchandising_homepage_section") {
      const svc: MerchandisingModuleService =
        container.resolve(MERCHANDISING_MODULE);
      const [item] = await svc.listHomepageSections({ id: resourceId });
      return item ? (item as unknown as Record<string, unknown>) : null;
    }

    if (resourceType === "merchandising_bundle") {
      const svc: MerchandisingModuleService =
        container.resolve(MERCHANDISING_MODULE);
      const [item] = await svc.listBundles({ id: resourceId });
      return item ? (item as unknown as Record<string, unknown>) : null;
    }

    if (resourceType === "merchandising_announcement_slide") {
      const svc: MerchandisingModuleService =
        container.resolve(MERCHANDISING_MODULE);
      const [item] = await svc.listAnnouncementSlides({ id: resourceId });
      return item ? (item as unknown as Record<string, unknown>) : null;
    }

    if (resourceType === "merchandising_condition_grading") {
      const svc: MerchandisingModuleService =
        container.resolve(MERCHANDISING_MODULE);
      const [item] = await svc.listConditionGradings({
        product_variant_id: resourceId,
      });
      return item ? (item as unknown as Record<string, unknown>) : null;
    }

    if (resourceType === "user") {
      const {
        data: [u],
      } = await query.graph({
        entity: "user",
        fields: ["id", "email", "first_name", "last_name", "metadata"],
        filters: { id: resourceId },
      });
      if (!u) return null;
      return {
        id: u.id,
        email: u.email,
        role: normalizeStaffRole(u.metadata?.role, {
          allowUnsetSuperAdmin: true,
        }),
        raw_role: u.metadata?.role ?? null,
      };
    }

    if (resourceType === "order") {
      const {
        data: [order],
      } = await query.graph({
        entity: "order",
        fields: ["id", "display_id", "status", "total", "currency_code"],
        filters: { id: resourceId },
      });
      return order ? (order as Record<string, unknown>) : null;
    }

    if (resourceType === "company") {
      const {
        data: [company],
      } = await query.graph({
        entity: "company",
        fields: ["id", "name", "email", "currency_code", "spending_limit_reset_frequency"],
        filters: { id: resourceId },
      });
      return company ? (company as Record<string, unknown>) : null;
    }

    if (resourceType === "inventory_item") {
      const {
        data: [inv],
      } = await query.graph({
        entity: "inventory_item",
        fields: ["id", "sku", "location_levels.id", "location_levels.location_id", "location_levels.stocked_quantity", "location_levels.reserved_quantity"],
        filters: { id: resourceId },
      });
      return inv ? (inv as Record<string, unknown>) : null;
    }

    if (resourceType === "supplier") {
      const svc: SupplierModuleService = container.resolve(SUPPLIER_MODULE);
      const sup = await svc.retrieveSupplier(resourceId).catch(() => null);
      return sup ? (sup as unknown as Record<string, unknown>) : null;
    }

    if (resourceType === "purchase_order") {
      const svc: ProcurementModuleService = container.resolve(PROCUREMENT_MODULE);
      const po = await svc
        .retrievePurchaseOrder(resourceId, { relations: ["lines", "receipts"] })
        .catch(() => null);
      return po
        ? {
            id: po.id,
            po_number: po.po_number,
            status: po.status,
            stock_location_id: po.stock_location_id,
            lines: (po.lines ?? []).map((l: any) => ({
              id: l.id,
              sku: l.sku,
              ordered_qty: l.ordered_qty,
              received_qty: l.received_qty,
            })),
          }
        : null;
    }

    if (resourceType === "warehouse_rule") {
      const svc: InventoryOpsModuleService = container.resolve(INVENTORY_OPS_MODULE);
      const [rule] = await svc.listWarehouseRules({ stock_location_id: resourceId });
      return rule ? (rule as unknown as Record<string, unknown>) : null;
    }

    if (resourceType === "rma") {
      const svc: RmaModuleService = container.resolve(RMA_MODULE);
      const rma = await svc.retrieveRma(resourceId, { relations: ["items"] }).catch(() => null);
      return rma ? (rma as unknown as Record<string, unknown>) : null;
    }

    if (resourceType === "support_ticket") {
      const svc: SupportModuleService = container.resolve(SUPPORT_MODULE);
      const tkt = await svc.retrieveSupportTicket(resourceId).catch(() => null);
      return tkt ? (tkt as unknown as Record<string, unknown>) : null;
    }

    if (resourceType === "refund") {
      const svc: FinanceOpsModuleService = container.resolve(FINANCE_OPS_MODULE);
      const rf = await svc.retrieveCorewaveRefundRecord(resourceId).catch(() => null);
      return rf ? (rf as unknown as Record<string, unknown>) : null;
    }

    if (resourceType === "invoice") {
      const svc: FinanceOpsModuleService = container.resolve(FINANCE_OPS_MODULE);
      const inv = await svc.retrieveInvoiceRecord(resourceId).catch(() => null);
      return inv ? (inv as unknown as Record<string, unknown>) : null;
    }
  } catch {
    return null;
  }

  return null;
}
